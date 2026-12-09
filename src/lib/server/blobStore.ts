import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { DefaultAzureCredential } from "@azure/identity";
import { BlobServiceClient, RestError } from "@azure/storage-blob";

export class ConcurrencyConflictError extends Error {
  constructor(message = "Concurrent modification detected. Please retry.") {
    super(message);
    this.name = "ConcurrencyConflictError";
  }
}

export class StorageNotConfiguredError extends Error {
  constructor(
    message = "Blob storage is not configured. Set AZURE_STORAGE_ACCOUNT_NAME (Managed Identity), AZURE_STORAGE_CONNECTION_STRING, or ORDER_STORAGE_MODE=local."
  ) {
    super(message);
    this.name = "StorageNotConfiguredError";
  }
}

export interface JsonReadResult<T> {
  data: T;
  etag: string;
}

export interface BinaryReadResult {
  buffer: Buffer;
  contentType: string;
}

export interface VegRateBlobStore {
  readJsonWithEtag<T>(blobPath: string): Promise<JsonReadResult<T> | null>;
  writeJsonWithEtag<T>(
    blobPath: string,
    data: T,
    etag?: string | null
  ): Promise<{ etag: string }>;
  writeJsonIfAbsent<T>(
    blobPath: string,
    data: T
  ): Promise<{ created: boolean; etag?: string }>;
  listBlobs(prefix: string): Promise<string[]>;
  uploadBinary(blobPath: string, buffer: Buffer, contentType: string): Promise<void>;
  readBinary(blobPath: string): Promise<BinaryReadResult | null>;
}

async function streamToBuffer(
  readable: NodeJS.ReadableStream | undefined
): Promise<Buffer> {
  if (!readable) return Buffer.alloc(0);
  const chunks: Buffer[] = [];
  for await (const chunk of readable) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

function normalizeBlobPath(blobPath: string): string {
  const clean = blobPath.replace(/\\/g, "/").replace(/^\/+/, "");
  if (!clean || clean.includes("..") || clean.startsWith(".")) {
    throw new Error(`Invalid blob path: ${blobPath}`);
  }
  return clean;
}

export class AzureVegRateBlobStore implements VegRateBlobStore {
  private readonly blobServiceClient: BlobServiceClient;
  private readonly containerName: string;
  private containerReady = false;

  constructor(options: {
    accountName?: string;
    connectionString?: string;
    containerName: string;
  }) {
    this.containerName = options.containerName;
    if (options.connectionString) {
      this.blobServiceClient = BlobServiceClient.fromConnectionString(
        options.connectionString
      );
    } else if (options.accountName) {
      const accountUrl = `https://${options.accountName}.blob.core.windows.net`;
      this.blobServiceClient = new BlobServiceClient(
        accountUrl,
        new DefaultAzureCredential()
      );
    } else {
      throw new StorageNotConfiguredError();
    }
  }

  private async getContainerClient() {
    const client = this.blobServiceClient.getContainerClient(this.containerName);
    if (!this.containerReady) {
      // Strictly private container (no public access level specified).
      await client.createIfNotExists();
      this.containerReady = true;
    }
    return client;
  }

  async readJsonWithEtag<T>(blobPath: string): Promise<JsonReadResult<T> | null> {
    const cleanPath = normalizeBlobPath(blobPath);
    const container = await this.getContainerClient();
    const blockBlob = container.getBlockBlobClient(cleanPath);

    try {
      const download = await blockBlob.download(0);
      const buffer = await streamToBuffer(download.readableStreamBody);
      const parsed = JSON.parse(buffer.toString("utf-8")) as T;
      return {
        data: parsed,
        etag: download.etag || "",
      };
    } catch (err) {
      if (err instanceof RestError && err.statusCode === 404) {
        return null;
      }
      throw err;
    }
  }

  async writeJsonWithEtag<T>(
    blobPath: string,
    data: T,
    etag?: string | null
  ): Promise<{ etag: string }> {
    const cleanPath = normalizeBlobPath(blobPath);
    const container = await this.getContainerClient();
    const blockBlob = container.getBlockBlobClient(cleanPath);
    const buffer = Buffer.from(`${JSON.stringify(data, null, 2)}\n`, "utf-8");

    try {
      const res = await blockBlob.upload(buffer, buffer.byteLength, {
        blobHTTPHeaders: { blobContentType: "application/json; charset=utf-8" },
        conditions: etag ? { ifMatch: etag } : { ifNoneMatch: "*" },
      });
      return { etag: res.etag || "" };
    } catch (err) {
      if (err instanceof RestError && (err.statusCode === 412 || err.statusCode === 409)) {
        throw new ConcurrencyConflictError();
      }
      throw err;
    }
  }

  async writeJsonIfAbsent<T>(
    blobPath: string,
    data: T
  ): Promise<{ created: boolean; etag?: string }> {
    try {
      const { etag } = await this.writeJsonWithEtag(blobPath, data, null);
      return { created: true, etag };
    } catch (err) {
      if (err instanceof ConcurrencyConflictError) {
        return { created: false };
      }
      throw err;
    }
  }

  async listBlobs(prefix: string): Promise<string[]> {
    const cleanPrefix = prefix.replace(/\\/g, "/").replace(/^\/+/, "");
    const container = await this.getContainerClient();
    const names: string[] = [];
    for await (const item of container.listBlobsFlat({ prefix: cleanPrefix })) {
      names.push(item.name);
    }
    return names;
  }

  async uploadBinary(
    blobPath: string,
    buffer: Buffer,
    contentType: string
  ): Promise<void> {
    const cleanPath = normalizeBlobPath(blobPath);
    const container = await this.getContainerClient();
    const blockBlob = container.getBlockBlobClient(cleanPath);
    await blockBlob.upload(buffer, buffer.byteLength, {
      blobHTTPHeaders: {
        blobContentType: contentType,
        blobCacheControl: "public, max-age=86400",
      },
    });
  }

  async readBinary(blobPath: string): Promise<BinaryReadResult | null> {
    const cleanPath = normalizeBlobPath(blobPath);
    const container = await this.getContainerClient();
    const blockBlob = container.getBlockBlobClient(cleanPath);

    try {
      const download = await blockBlob.download(0);
      const buffer = await streamToBuffer(download.readableStreamBody);
      return {
        buffer,
        contentType: download.contentType || "application/octet-stream",
      };
    } catch (err) {
      if (err instanceof RestError && err.statusCode === 404) {
        return null;
      }
      throw err;
    }
  }
}

export class LocalVegRateBlobStore implements VegRateBlobStore {
  private readonly baseDir: string;

  constructor(baseDir: string) {
    this.baseDir = path.resolve(baseDir);
  }

  private resolvePath(blobPath: string): string {
    const clean = normalizeBlobPath(blobPath);
    const target = path.resolve(this.baseDir, clean);
    if (!target.startsWith(this.baseDir + path.sep) && target !== this.baseDir) {
      throw new Error("Path traversal blocked.");
    }
    return target;
  }

  private computeEtag(buffer: Buffer): string {
    return `"${crypto.createHash("sha256").update(buffer).digest("hex")}"`;
  }

  private async acquireLock(targetPath: string, maxWaitMs = 5000): Promise<void> {
    const lockPath = `${targetPath}.lock`;
    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
    const deadline = Date.now() + maxWaitMs;
    while (true) {
      try {
        const fd = fs.openSync(lockPath, "wx");
        fs.closeSync(fd);
        return;
      } catch (err) {
        const code = (err as NodeJS.ErrnoException).code;
        if (code !== "EEXIST" || Date.now() >= deadline) {
          throw err;
        }
        await new Promise((r) => setTimeout(r, 15));
      }
    }
  }

  private releaseLock(targetPath: string): void {
    try {
      fs.unlinkSync(`${targetPath}.lock`);
    } catch {
      // Ignore missing lock cleanup.
    }
  }

  async readJsonWithEtag<T>(blobPath: string): Promise<JsonReadResult<T> | null> {
    const target = this.resolvePath(blobPath);
    if (!fs.existsSync(target)) return null;
    const buffer = fs.readFileSync(target);
    const data = JSON.parse(buffer.toString("utf-8")) as T;
    return {
      data,
      etag: this.computeEtag(buffer),
    };
  }

  async writeJsonWithEtag<T>(
    blobPath: string,
    data: T,
    etag?: string | null
  ): Promise<{ etag: string }> {
    const target = this.resolvePath(blobPath);
    await this.acquireLock(target);
    try {
      const exists = fs.existsSync(target);
      if (etag) {
        if (!exists) {
          throw new ConcurrencyConflictError();
        }
        const currentBuf = fs.readFileSync(target);
        const currentEtag = this.computeEtag(currentBuf);
        if (currentEtag !== etag) {
          throw new ConcurrencyConflictError();
        }
      } else if (exists) {
        throw new ConcurrencyConflictError();
      }

      const buffer = Buffer.from(`${JSON.stringify(data, null, 2)}\n`, "utf-8");
      const tmpPath = `${target}.${process.pid}.${Date.now()}.${Math.random()
        .toString(36)
        .slice(2, 8)}.tmp`;
      fs.writeFileSync(tmpPath, buffer);
      fs.renameSync(tmpPath, target);
      return { etag: this.computeEtag(buffer) };
    } finally {
      this.releaseLock(target);
    }
  }

  async writeJsonIfAbsent<T>(
    blobPath: string,
    data: T
  ): Promise<{ created: boolean; etag?: string }> {
    try {
      const { etag } = await this.writeJsonWithEtag(blobPath, data, null);
      return { created: true, etag };
    } catch (err) {
      if (err instanceof ConcurrencyConflictError) {
        return { created: false };
      }
      throw err;
    }
  }

  async listBlobs(prefix: string): Promise<string[]> {
    const cleanPrefix = prefix.replace(/\\/g, "/").replace(/^\/+/, "");
    if (!fs.existsSync(this.baseDir)) return [];
    const results: string[] = [];

    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          walk(full);
        } else if (entry.isFile() && !entry.name.endsWith(".lock") && !entry.name.endsWith(".tmp")) {
          const rel = path.relative(this.baseDir, full).replace(/\\/g, "/");
          if (rel.startsWith(cleanPrefix)) {
            results.push(rel);
          }
        }
      }
    };

    walk(this.baseDir);
    return results.sort();
  }

  async uploadBinary(
    blobPath: string,
    buffer: Buffer,
    contentType: string
  ): Promise<void> {
    const target = this.resolvePath(blobPath);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, buffer);
    fs.writeFileSync(`${target}.meta.json`, JSON.stringify({ contentType }), "utf-8");
  }

  async readBinary(blobPath: string): Promise<BinaryReadResult | null> {
    const target = this.resolvePath(blobPath);
    if (!fs.existsSync(target)) return null;
    const buffer = fs.readFileSync(target);
    let contentType = "application/octet-stream";
    const metaPath = `${target}.meta.json`;
    if (fs.existsSync(metaPath)) {
      try {
        const meta = JSON.parse(fs.readFileSync(metaPath, "utf-8")) as {
          contentType?: string;
        };
        if (meta.contentType) contentType = meta.contentType;
      } catch {
        // Fallback to extension detection below.
      }
    } else if (blobPath.endsWith(".jpg") || blobPath.endsWith(".jpeg")) {
      contentType = "image/jpeg";
    } else if (blobPath.endsWith(".png")) {
      contentType = "image/png";
    } else if (blobPath.endsWith(".webp")) {
      contentType = "image/webp";
    }
    return { buffer, contentType };
  }
}

let cachedDefaultStore: VegRateBlobStore | null = null;

export function createBlobStoreFromEnv(): VegRateBlobStore {
  const connectionString = process.env.AZURE_STORAGE_CONNECTION_STRING?.trim();
  const accountName = process.env.AZURE_STORAGE_ACCOUNT_NAME?.trim();
  const containerName =
    process.env.AZURE_STORAGE_CONTAINER_NAME?.trim() ||
    process.env.VEGRATE_ORDERS_CONTAINER?.trim() ||
    "vegrate-orders";

  if (connectionString || accountName) {
    return new AzureVegRateBlobStore({
      connectionString,
      accountName,
      containerName,
    });
  }

  if (
    process.env.ORDER_STORAGE_MODE?.trim().toLowerCase() === "local" ||
    process.env.NODE_ENV !== "production"
  ) {
    const localBase =
      process.env.VEGRATE_LOCAL_DATA_DIR?.trim() ||
      path.resolve(process.cwd(), ".local-data");
    return new LocalVegRateBlobStore(localBase);
  }

  throw new StorageNotConfiguredError();
}

export function getBlobStore(): VegRateBlobStore {
  if (!cachedDefaultStore) {
    cachedDefaultStore = createBlobStoreFromEnv();
  }
  return cachedDefaultStore;
}

export async function runWithConcurrencyRetry<T>(
  operation: () => Promise<T>,
  maxRetries = 6
): Promise<T> {
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await operation();
    } catch (err) {
      if (err instanceof ConcurrencyConflictError && attempt < maxRetries - 1) {
        const backoffMs = 35 * Math.pow(2, attempt) + Math.floor(Math.random() * 35);
        await new Promise((r) => setTimeout(r, backoffMs));
        continue;
      }
      throw err;
    }
  }
  throw new ConcurrencyConflictError();
}
