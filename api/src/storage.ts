import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { BlobServiceClient, RestError } from "@azure/storage-blob";
import type { ActiveOrdersDocument, StoredOrderRecord } from "./types";
import {
  getISTDateCompact,
  getISTNowIso,
  type ValidatedOrderDraft,
} from "./validation";

export interface AppendOrderResult {
  order: StoredOrderRecord;
  deduplicated: boolean;
}

export interface OrderStore {
  appendOrder(draft: ValidatedOrderDraft): Promise<AppendOrderResult>;
}

function createOrderId(existingOrders: StoredOrderRecord[]): string {
  const datePart = getISTDateCompact();
  const timePart = getISTNowIso().slice(11, 19).replace(/:/g, "");
  const seq = existingOrders.length + 1;
  const randomSuffix = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `VR-${datePart}-${String(seq).padStart(4, "0")}-${timePart.slice(0, 4)}${randomSuffix}`;
}

function buildOrderRecord(
  draft: ValidatedOrderDraft,
  existingOrders: StoredOrderRecord[]
): StoredOrderRecord {
  return {
    order_id: createOrderId(existingOrders),
    idempotency_key: draft.idempotency_key,
    created_at: getISTNowIso(),
    status: "Pending Confirmation",
    customer: draft.customer,
    items: draft.items,
    total_quantity_kg: draft.total_quantity_kg,
    total_other_units: draft.total_other_units,
    estimated_total: draft.estimated_total,
    currency: "INR",
    minimum_order_kg: draft.minimum_order_kg,
  };
}

function parseActiveOrdersJson(raw: string): ActiveOrdersDocument {
  const parsed = JSON.parse(raw) as Partial<ActiveOrdersDocument>;
  return {
    schemaVersion: typeof parsed.schemaVersion === "number" ? parsed.schemaVersion : 1,
    updated_at:
      typeof parsed.updated_at === "string" ? parsed.updated_at : getISTNowIso(),
    orders: Array.isArray(parsed.orders) ? parsed.orders : [],
  };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class BlobOrderStore implements OrderStore {
  private readonly blobServiceClient: BlobServiceClient;
  private readonly containerName: string;
  private readonly blobName: string;
  private readonly maxRetries = 8;

  constructor(
    connectionString: string,
    containerName = "vegrate-orders",
    blobName = "orders/active-orders.json"
  ) {
    this.blobServiceClient = BlobServiceClient.fromConnectionString(connectionString);
    this.containerName = containerName;
    this.blobName = blobName;
  }

  async appendOrder(draft: ValidatedOrderDraft): Promise<AppendOrderResult> {
    const containerClient = this.blobServiceClient.getContainerClient(
      this.containerName
    );
    // No access level specified -> strictly private container access.
    await containerClient.createIfNotExists();
    const blockBlobClient = containerClient.getBlockBlobClient(this.blobName);

    for (let attempt = 0; attempt < this.maxRetries; attempt++) {
      let currentDoc: ActiveOrdersDocument;
      let currentEtag: string | undefined;

      try {
        const download = await blockBlobClient.download(0);
        const bodyText = await streamToString(download.readableStreamBody);
        currentDoc = parseActiveOrdersJson(bodyText);
        currentEtag = download.etag;
      } catch (err) {
        if (err instanceof RestError && err.statusCode === 404) {
          currentDoc = {
            schemaVersion: 1,
            updated_at: getISTNowIso(),
            orders: [],
          };
          currentEtag = undefined;
        } else {
          throw err;
        }
      }

      const existing = currentDoc.orders.find(
        (order) => order.idempotency_key === draft.idempotency_key
      );
      if (existing) {
        return { order: existing, deduplicated: true };
      }

      const newOrder = buildOrderRecord(draft, currentDoc.orders);
      const updatedDoc: ActiveOrdersDocument = {
        schemaVersion: 1,
        updated_at: newOrder.created_at,
        orders: [...currentDoc.orders, newOrder],
      };

      const serialized = `${JSON.stringify(updatedDoc, null, 2)}\n`;
      const buffer = Buffer.from(serialized, "utf-8");

      try {
        await blockBlobClient.upload(buffer, buffer.byteLength, {
          blobHTTPHeaders: { blobContentType: "application/json; charset=utf-8" },
          conditions: currentEtag
            ? { ifMatch: currentEtag }
            : { ifNoneMatch: "*" },
        });
        return { order: newOrder, deduplicated: false };
      } catch (err) {
        if (
          err instanceof RestError &&
          (err.statusCode === 412 || err.statusCode === 409)
        ) {
          const backoffMs = 40 * Math.pow(2, attempt) + Math.floor(Math.random() * 40);
          await sleep(backoffMs);
          continue;
        }
        throw err;
      }
    }

    throw new Error(
      "Could not commit order after concurrent updates. Please try again."
    );
  }
}

export class LocalFileOrderStore implements OrderStore {
  private readonly filePath: string;
  private readonly lockPath: string;

  constructor(baseDir: string) {
    this.filePath = path.join(baseDir, "orders", "active-orders.json");
    this.lockPath = `${this.filePath}.lock`;
  }

  private async acquireLock(maxWaitMs = 5000): Promise<void> {
    fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
    const deadline = Date.now() + maxWaitMs;
    while (true) {
      try {
        const fd = fs.openSync(this.lockPath, "wx");
        fs.closeSync(fd);
        return;
      } catch (err) {
        const code = (err as NodeJS.ErrnoException).code;
        if (code !== "EEXIST" || Date.now() >= deadline) {
          throw err;
        }
        await sleep(25);
      }
    }
  }

  private releaseLock(): void {
    try {
      fs.unlinkSync(this.lockPath);
    } catch {
      // Ignore missing lock cleanup.
    }
  }

  async appendOrder(draft: ValidatedOrderDraft): Promise<AppendOrderResult> {
    await this.acquireLock();
    try {
      let currentDoc: ActiveOrdersDocument;
      if (fs.existsSync(this.filePath)) {
        const raw = fs.readFileSync(this.filePath, "utf-8");
        currentDoc = parseActiveOrdersJson(raw);
      } else {
        currentDoc = {
          schemaVersion: 1,
          updated_at: getISTNowIso(),
          orders: [],
        };
      }

      const existing = currentDoc.orders.find(
        (order) => order.idempotency_key === draft.idempotency_key
      );
      if (existing) {
        return { order: existing, deduplicated: true };
      }

      const newOrder = buildOrderRecord(draft, currentDoc.orders);
      const updatedDoc: ActiveOrdersDocument = {
        schemaVersion: 1,
        updated_at: newOrder.created_at,
        orders: [...currentDoc.orders, newOrder],
      };

      const tmpPath = `${this.filePath}.${process.pid}.${Date.now()}.tmp`;
      fs.writeFileSync(
        tmpPath,
        `${JSON.stringify(updatedDoc, null, 2)}\n`,
        "utf-8"
      );
      fs.renameSync(tmpPath, this.filePath);

      return { order: newOrder, deduplicated: false };
    } finally {
      this.releaseLock();
    }
  }
}

async function streamToString(
  readable: NodeJS.ReadableStream | undefined
): Promise<string> {
  if (!readable) return "";
  const chunks: Buffer[] = [];
  for await (const chunk of readable) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks).toString("utf-8");
}

export function createOrderStoreFromEnv(): OrderStore {
  const connectionString = process.env.AZURE_STORAGE_CONNECTION_STRING?.trim();
  const containerName =
    process.env.VEGRATE_ORDERS_CONTAINER?.trim() || "vegrate-orders";
  const blobName =
    process.env.VEGRATE_ACTIVE_ORDERS_BLOB?.trim() || "orders/active-orders.json";

  if (connectionString) {
    return new BlobOrderStore(connectionString, containerName, blobName);
  }

  if (process.env.ORDER_STORAGE_MODE?.trim().toLowerCase() === "local") {
    const localBase =
      process.env.VEGRATE_LOCAL_ORDER_DIR?.trim() ||
      path.resolve(process.cwd(), ".local-orders");
    return new LocalFileOrderStore(localBase);
  }

  throw new Error(
    "Order storage is not configured. Set AZURE_STORAGE_CONNECTION_STRING (or ORDER_STORAGE_MODE=local for local development)."
  );
}
