import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import {
  createSessionToken,
  hashAdminPassword,
  verifyAdminCredentials,
  verifySessionToken,
} from "../src/lib/server/auth";
import {
  ConcurrencyConflictError,
  LocalVegRateBlobStore,
} from "../src/lib/server/blobStore";
import {
  createCatalogProduct,
  getAdminCatalogDocument,
  getPublicCatalogDocument,
  updateCatalogProduct,
} from "../src/lib/server/catalogStore";
import {
  detectImageTypeFromMagicBytes,
  sanitizeImageBaseName,
} from "../src/lib/server/imageValidation";
import {
  computeAdminDashboardStats,
  createOrderRecord,
  getOrderByInvoiceNumber,
  listAllOrders,
  trackPublicOrder,
  updateOrderDeliveryStatus,
} from "../src/lib/server/orderStore";
import {
  OrderValidationError,
  validateAndBuildOrderDraft,
} from "../src/lib/server/orderValidation";
import { SlidingWindowRateLimiter } from "../src/lib/server/rateLimit";
import {
  applyOrderPaymentUpdate,
  lookupInvoiceByRazorpayOrderId,
  saveRazorpayOrderMapping,
  verifyRazorpayCheckoutSignature,
  verifyRazorpayWebhookSignature,
} from "../src/lib/server/razorpay";
import {
  getStoreSettings,
  SettingsValidationError,
  updateStoreSettings,
} from "../src/lib/server/settingsStore";

function createTempStore() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "vegrate-v2-test-"));
  const store = new LocalVegRateBlobStore(dir);
  return {
    dir,
    store,
    cleanup: () => fs.rmSync(dir, { recursive: true, force: true }),
  };
}

function validCustomerPayload() {
  return {
    name: "Ramesh Kumar",
    business_name: "Sri Annapoorna Hotel",
    phone: "+91 98765 43210",
    email: "purchase@annapoorna.in",
    address: "120 Avinashi Road",
    city: "Coimbatore",
    district: "Coimbatore",
    pincode: "641001",
  };
}

test("Admin auth: password hashing, verification, session tokens, and rate limiting", () => {
  const prevEmail = process.env.ADMIN_EMAIL;
  const prevHash = process.env.ADMIN_PASSWORD_HASH;
  const prevSecret = process.env.ADMIN_SESSION_SECRET;

  try {
    const testSecret = crypto.randomBytes(32).toString("hex");
    const testHash = hashAdminPassword("StrongWholesalePass#2026");
    process.env.ADMIN_EMAIL = "ops@vegrate.example";
    process.env.ADMIN_PASSWORD_HASH = testHash;
    process.env.ADMIN_SESSION_SECRET = testSecret;

    assert.equal(
      verifyAdminCredentials("OPS@vegrate.example", "StrongWholesalePass#2026"),
      true
    );
    assert.equal(
      verifyAdminCredentials("ops@vegrate.example", "WrongPassword123"),
      false
    );
    assert.equal(
      verifyAdminCredentials("other@vegrate.example", "StrongWholesalePass#2026"),
      false
    );

    const token = createSessionToken("ops@vegrate.example", 1000);
    const verified = verifySessionToken(token, 1100);
    assert.ok(verified);
    assert.equal(verified.email, "ops@vegrate.example");

    // Expired token rejected
    assert.equal(verifySessionToken(token, 1000 + 9 * 3600), null);

    // Tampered token rejected
    const tampered = `${token.slice(0, -4)}aaaa`;
    assert.equal(verifySessionToken(tampered, 1100), null);

    // Rate limiting rejects after threshold
    const limiter = new SlidingWindowRateLimiter(3, 60_000);
    assert.equal(limiter.check("ip:1.2.3.4", 1000).allowed, true);
    assert.equal(limiter.check("ip:1.2.3.4", 2000).allowed, true);
    assert.equal(limiter.check("ip:1.2.3.4", 3000).allowed, true);
    const blocked = limiter.check("ip:1.2.3.4", 4000);
    assert.equal(blocked.allowed, false);
    assert.ok(blocked.retryAfterSeconds > 0);
  } finally {
    process.env.ADMIN_EMAIL = prevEmail;
    process.env.ADMIN_PASSWORD_HASH = prevHash;
    process.env.ADMIN_SESSION_SECRET = prevSecret;
  }
});

test("Catalog management: auto-seed, create, edit price, toggle availability & visibility", async () => {
  const { store, cleanup } = createTempStore();
  try {
    const seeded = await getAdminCatalogDocument(store);
    assert.ok(seeded.totalProducts >= 20);

    // Update price & availability of VR-001
    const updated = await updateCatalogProduct(
      "VR-001",
      { price: 32.5, availability: "Unavailable" },
      store
    );
    assert.equal(updated.product.price, 32.5);
    assert.equal(updated.product.availability, "Unavailable");

    // Create a new product
    const created = await createCatalogProduct(
      {
        name: "Drumstick (Murungakkai)",
        category: "Daily Vegetables",
        description: "Fresh tender farm drumsticks",
        price: 75,
        unit: "kg",
        availability: "Available",
        isVisible: true,
        displayOrder: 25,
      },
      store
    );
    assert.equal(created.product.id, "VR-021");
    assert.equal(created.product.price, 75);

    // Hide product from public storefront
    await updateCatalogProduct("VR-021", { isVisible: false }, store);
    const publicCatalog = await getPublicCatalogDocument(store);
    assert.equal(
      publicCatalog.products.some((p) => p.id === "VR-021"),
      false
    );
    const adminCatalog = await getAdminCatalogDocument(store);
    assert.equal(
      adminCatalog.products.some((p) => p.id === "VR-021"),
      true
    );
  } finally {
    cleanup();
  }
});

test("Store settings & dynamic minimum order weight enforcement", async () => {
  const { store, cleanup } = createTempStore();
  try {
    const initial = await getStoreSettings(store);
    assert.equal(initial.minimumOrderQuantityKg, 100);
    assert.equal(initial.allowCashOnDelivery, true);
    assert.equal(initial.allowRazorpay, true);

    const catalog = await getAdminCatalogDocument(store);

    // 50 + 50 = 100 KG passes at default 100 KG limit
    const draft100 = validateAndBuildOrderDraft(
      {
        idempotency_key: "key-min-100-pass",
        payment_method: "COD",
        customer: validCustomerPayload(),
        items: [
          { product_id: "VR-001", quantity: 50, unit_price: 1 },
          { product_id: "VR-002", quantity: 50, unit_price: 1 },
        ],
      },
      catalog.products,
      initial
    );
    assert.equal(draft100.total_quantity_kg, 100);
    // Authoritative server prices ignore tampered client prices
    assert.equal(
      draft100.estimated_total,
      50 * catalog.products.find((p) => p.id === "VR-001")!.price +
        50 * catalog.products.find((p) => p.id === "VR-002")!.price
    );

    // Admin updates MOQ to 150 KG
    const updatedSettings = await updateStoreSettings(
      { minimumOrderQuantityKg: 150 },
      store
    );
    assert.equal(updatedSettings.minimumOrderQuantityKg, 150);

    // 100 KG order now fails backend validation
    assert.throws(
      () =>
        validateAndBuildOrderDraft(
          {
            idempotency_key: "key-min-150-fail",
            payment_method: "COD",
            customer: validCustomerPayload(),
            items: [
              { product_id: "VR-001", quantity: 50 },
              { product_id: "VR-002", quantity: 50 },
            ],
          },
          catalog.products,
          updatedSettings
        ),
      (err: unknown) =>
        err instanceof OrderValidationError &&
        err.message.includes("Minimum total order weight is 150 KG")
    );

    // Cannot disable both payment methods while store is open
    await assert.rejects(
      () =>
        updateStoreSettings(
          { allowCashOnDelivery: false, allowRazorpay: false, storeOpen: true },
          store
        ),
      SettingsValidationError
    );
  } finally {
    cleanup();
  }
});

test("Image upload validation accepts real magic bytes and rejects fake SVG/HTML", () => {
  const jpegBuf = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
  const pngBuf = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0,
  ]);
  const webpBuf = Buffer.from("RIFF1234WEBP", "ascii");
  const svgBuf = Buffer.from("<svg><script>alert(1)</script></svg>", "utf-8");

  assert.equal(detectImageTypeFromMagicBytes(jpegBuf)?.ext, "jpg");
  assert.equal(detectImageTypeFromMagicBytes(pngBuf)?.ext, "png");
  assert.equal(detectImageTypeFromMagicBytes(webpBuf)?.ext, "webp");
  assert.equal(detectImageTypeFromMagicBytes(svgBuf), null);
  assert.equal(sanitizeImageBaseName("../../Evil Name!!.jpg"), "evil-name");
});

test("Orders: ETag concurrency, invoice generation, delivery status history, stats, and public tracking", async () => {
  const { store, cleanup } = createTempStore();
  try {
    const catalog = await getAdminCatalogDocument(store);
    const settings = await getStoreSettings(store);

    // ETag conflict check directly on store
    await store.writeJsonIfAbsent("test/etag.json", { count: 1 });
    const snap1 = await store.readJsonWithEtag<{ count: number }>("test/etag.json");
    const snap2 = await store.readJsonWithEtag<{ count: number }>("test/etag.json");
    assert.ok(snap1 && snap2);
    await store.writeJsonWithEtag("test/etag.json", { count: 2 }, snap1.etag);
    await assert.rejects(
      () => store.writeJsonWithEtag("test/etag.json", { count: 3 }, snap2.etag),
      ConcurrencyConflictError
    );

    // Concurrent order submissions generate distinct VR-YYYYMMDD-XXXX invoices
    const drafts = Array.from({ length: 5 }, (_, idx) =>
      validateAndBuildOrderDraft(
        {
          idempotency_key: `cod-concurrent-${idx}`,
          payment_method: "COD",
          customer: validCustomerPayload(),
          items: [{ product_id: "VR-001", quantity: 100 }],
        },
        catalog.products,
        settings
      )
    );

    const createdResults = await Promise.all(
      drafts.map((d) => createOrderRecord(d, undefined, store))
    );
    const invoices = new Set(createdResults.map((r) => r.order.invoice_number));
    assert.equal(invoices.size, 5);
    assert.match(createdResults[0].order.invoice_number, /^VR-\d{8}-\d{4}$/);

    // Duplicate idempotency_key returns existing order without duplicating
    const dup = await createOrderRecord(drafts[0], undefined, store);
    assert.equal(dup.deduplicated, true);
    assert.equal(dup.order.invoice_number, createdResults[0].order.invoice_number);

    // Update delivery status sequentially & preserve history
    const targetInv = createdResults[0].order.invoice_number;
    await updateOrderDeliveryStatus(
      targetInv,
      {
        deliveryStatus: "Order Confirmed",
        updatedBy: "ops@vegrate.example",
        estimatedDeliveryDate: "2026-12-11",
        note: "Confirmed morning dispatch slot",
      },
      store
    );
    const dispatched = await updateOrderDeliveryStatus(
      targetInv,
      {
        deliveryStatus: "Dispatched",
        updatedBy: "ops@vegrate.example",
      },
      store
    );

    assert.equal(dispatched.delivery_status, "Dispatched");
    assert.equal(dispatched.payment.status, "COD Due"); // Payment stays independent
    assert.equal(dispatched.status_history.length, 3);
    assert.deepEqual(
      dispatched.status_history.map((s) => s.status),
      ["Order Received", "Order Confirmed", "Dispatched"]
    );

    // Public tracking returns ONLY safe fields & occurred statuses
    const tracked = await trackPublicOrder(targetInv, "9876543210", store);
    assert.ok(tracked);
    assert.equal(tracked.invoice_number, targetInv);
    assert.equal(tracked.delivery_status, "Dispatched");
    assert.equal(tracked.payment_status, "COD Due");
    assert.equal(tracked.estimated_delivery_date, "2026-12-11");
    assert.equal(tracked.status_history.length, 3);
    assert.equal("customer" in tracked, false);

    // Wrong phone number returns null (no data leak)
    const wrongPhone = await trackPublicOrder(targetInv, "9111111111", store);
    assert.equal(wrongPhone, null);

    // Dashboard stats match stored orders
    const allOrders = await listAllOrders(store);
    const stats = computeAdminDashboardStats(allOrders);
    assert.equal(stats.totalOrders, 5);
    assert.equal(stats.newOrders, 4);
    assert.equal(stats.dispatchedOrders, 1);
    assert.equal(stats.todaysOrders, 5);
  } finally {
    cleanup();
  }
});

test("Legacy V1 orders/active-orders.json is preserved and backed up on promotion", async () => {
  const { store, cleanup } = createTempStore();
  try {
    await store.writeJsonIfAbsent("orders/active-orders.json", {
      schemaVersion: 1,
      updated_at: "2026-12-08T10:00:00+05:30",
      orders: [
        {
          order_id: "VR-20261208-0001-1000AB12",
          idempotency_key: "legacy-key-1",
          created_at: "2026-12-08T10:00:00+05:30",
          status: "Pending Confirmation",
          customer: validCustomerPayload(),
          items: [
            {
              product_id: "VR-001",
              product_name: "Country Tomato",
              category: "Daily Vegetables",
              quantity: 100,
              unit: "kg",
              unit_price: 26,
              line_total: 2600,
            },
          ],
          total_quantity_kg: 100,
          total_other_units: 0,
          estimated_total: 2600,
          currency: "INR",
          minimum_order_kg: 100,
        },
      ],
    });

    const orders = await listAllOrders(store);
    assert.equal(orders.length, 1);
    assert.equal(orders[0].invoice_number, "VR-20261208-0001-1000AB12");

    // Updating legacy order creates backup without deleting orders/active-orders.json
    const updated = await updateOrderDeliveryStatus(
      "VR-20261208-0001-1000AB12",
      {
        deliveryStatus: "Order Confirmed",
        updatedBy: "ops@vegrate.example",
      },
      store
    );
    assert.equal(updated.delivery_status, "Order Confirmed");

    const legacyStillExists = await store.readJsonWithEtag(
      "orders/active-orders.json"
    );
    assert.ok(legacyStillExists);
    const backups = await store.listBlobs("orders/backups/");
    assert.equal(backups.length, 1);
  } finally {
    cleanup();
  }
});

test("Razorpay signatures, idempotent payment capture, and failure handling", async () => {
  const { store, cleanup } = createTempStore();
  try {
    const keySecret = "rzp_test_secret_example_123";
    const webhookSecret = "rzp_webhook_secret_example_456";

    const rzpOrderId = "order_TestRzp001";
    const rzpPaymentId = "pay_TestRzp999";

    const validSig = crypto
      .createHmac("sha256", keySecret)
      .update(`${rzpOrderId}|${rzpPaymentId}`)
      .digest("hex");

    assert.equal(
      verifyRazorpayCheckoutSignature(rzpOrderId, rzpPaymentId, validSig, keySecret),
      true
    );
    assert.equal(
      verifyRazorpayCheckoutSignature(rzpOrderId, rzpPaymentId, "bad_sig", keySecret),
      false
    );

    const webhookBody = JSON.stringify({ event: "order.paid" });
    const webhookSig = crypto
      .createHmac("sha256", webhookSecret)
      .update(webhookBody, "utf-8")
      .digest("hex");

    assert.equal(
      verifyRazorpayWebhookSignature(webhookBody, webhookSig, webhookSecret),
      true
    );
    assert.equal(
      verifyRazorpayWebhookSignature(webhookBody, "bad_sig", webhookSecret),
      false
    );

    const catalog = await getAdminCatalogDocument(store);
    const settings = await getStoreSettings(store);
    const draft = validateAndBuildOrderDraft(
      {
        idempotency_key: "rzp-order-idemp-1",
        payment_method: "RAZORPAY",
        customer: validCustomerPayload(),
        items: [{ product_id: "VR-001", quantity: 100 }],
      },
      catalog.products,
      settings
    );

    const { order } = await createOrderRecord(
      draft,
      {
        initialPaymentStatus: "Pending",
        razorpayOrderId: rzpOrderId,
      },
      store
    );
    await saveRazorpayOrderMapping(rzpOrderId, order.invoice_number, store);
    assert.equal(
      await lookupInvoiceByRazorpayOrderId(rzpOrderId, store),
      order.invoice_number
    );

    // First paid webhook updates status to Paid
    const first = await applyOrderPaymentUpdate(
      order.invoice_number,
      {
        eventId: "evt_001",
        eventType: "webhook.order.paid",
        targetStatus: "Paid",
        razorpayOrderId: rzpOrderId,
        razorpayPaymentId: rzpPaymentId,
        signatureVerified: true,
      },
      store
    );
    assert.equal(first.duplicateEvent, false);
    assert.equal(first.order.payment.status, "Paid");

    // Repeated duplicate webhook is idempotent
    const duplicate = await applyOrderPaymentUpdate(
      order.invoice_number,
      {
        eventId: "evt_001",
        eventType: "webhook.order.paid",
        targetStatus: "Paid",
        razorpayOrderId: rzpOrderId,
        razorpayPaymentId: rzpPaymentId,
        signatureVerified: true,
      },
      store
    );
    assert.equal(duplicate.duplicateEvent, true);
    assert.equal(duplicate.order.payment.events.length, 1);

    // Delayed failed event cannot downgrade an already Paid order
    const staleFail = await applyOrderPaymentUpdate(
      order.invoice_number,
      {
        eventId: "evt_002",
        eventType: "webhook.payment.failed",
        targetStatus: "Failed",
        razorpayOrderId: rzpOrderId,
        failureReason: "Delayed failure",
      },
      store
    );
    assert.equal(staleFail.duplicateEvent, true);
    assert.equal(staleFail.order.payment.status, "Paid");

    const reloaded = await getOrderByInvoiceNumber(order.invoice_number, store);
    assert.equal(reloaded?.payment.status, "Paid");
  } finally {
    cleanup();
  }
});
