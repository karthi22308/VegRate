import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { loadAuthoritativeCatalog, loadOrderRules } from "../src/catalog";
import { LocalFileOrderStore } from "../src/storage";
import {
  OrderValidationError,
  validateAndBuildOrderDraft,
} from "../src/validation";

function validPayload(overrides: Record<string, unknown> = {}) {
  return {
    idempotency_key: "req-test-12345678",
    customer: {
      name: "Ramesh Kumar",
      business_name: "Sri Annapoorna Hotel",
      phone: "+91 98765 43210",
      email: "purchase@annapoorna.in",
      address: "120 Avinashi Road",
      city: "Coimbatore",
      district: "Coimbatore",
      pincode: "641001",
    },
    items: [
      { product_id: "VR-001", quantity: 50 },
      { product_id: "VR-002", quantity: 50 },
    ],
    ...overrides,
  };
}

test("validates order, looks up authoritative prices, and calculates server totals", () => {
  const catalog = loadAuthoritativeCatalog();
  const rules = loadOrderRules();
  assert.equal(rules.minimumOrderWeightKg, 100);

  // Even if client passes tampered prices, validation ignores them and computes from catalog.
  const draft = validateAndBuildOrderDraft(
    validPayload({
      items: [
        { product_id: "VR-001", quantity: 50, unit_price: 1, line_total: 50 },
        { product_id: "VR-002", quantity: 50, unit_price: 1, line_total: 50 },
      ],
    }),
    catalog,
    rules
  );

  const tomato = catalog.get("VR-001")!;
  const onion = catalog.get("VR-002")!;
  assert.equal(draft.total_quantity_kg, 100);
  assert.equal(draft.items[0].unit_price, tomato.price);
  assert.equal(draft.items[1].unit_price, onion.price);
  assert.equal(
    draft.estimated_total,
    50 * tomato.price + 50 * onion.price
  );
  assert.equal(draft.customer.phone, "9876543210");
});

test("rejects order under 100 KG minimum weight", () => {
  const catalog = loadAuthoritativeCatalog();
  const rules = loadOrderRules();

  assert.throws(
    () =>
      validateAndBuildOrderDraft(
        validPayload({
          items: [
            { product_id: "VR-001", quantity: 30 },
            { product_id: "VR-002", quantity: 40 },
          ],
        }),
        catalog,
        rules
      ),
    (err: unknown) =>
      err instanceof OrderValidationError &&
      err.message.includes("Minimum total order weight is 100 KG")
  );
});

test("rejects unavailable product and invalid phone/email", () => {
  const catalog = loadAuthoritativeCatalog();
  const rules = loadOrderRules();

  // VR-016 Bottle Gourd is Unavailable in generated-prices.json
  assert.throws(
    () =>
      validateAndBuildOrderDraft(
        validPayload({
          items: [
            { product_id: "VR-001", quantity: 100 },
            { product_id: "VR-016", quantity: 10 },
          ],
        }),
        catalog,
        rules
      ),
    (err: unknown) =>
      err instanceof OrderValidationError &&
      err.message.includes("unavailable")
  );

  assert.throws(
    () =>
      validateAndBuildOrderDraft(
        validPayload({
          customer: {
            ...(validPayload().customer as Record<string, unknown>),
            phone: "12345",
          },
        }),
        catalog,
        rules
      ),
    OrderValidationError
  );

  assert.throws(
    () =>
      validateAndBuildOrderDraft(
        validPayload({
          customer: {
            ...(validPayload().customer as Record<string, unknown>),
            email: "not-an-email",
          },
        }),
        catalog,
        rules
      ),
    OrderValidationError
  );
});

test("LocalFileOrderStore supports concurrent submissions and idempotency without overwrites", async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "vegrate-store-"));
  try {
    const store = new LocalFileOrderStore(tmpDir);
    const catalog = loadAuthoritativeCatalog();
    const rules = loadOrderRules();

    const drafts = Array.from({ length: 6 }, (_, idx) =>
      validateAndBuildOrderDraft(
        validPayload({ idempotency_key: `concurrent-key-${idx}` }),
        catalog,
        rules
      )
    );

    const results = await Promise.all(drafts.map((d) => store.appendOrder(d)));
    assert.equal(results.length, 6);
    const ids = new Set(results.map((r) => r.order.order_id));
    assert.equal(ids.size, 6);

    // Re-submitting same idempotency_key returns existing order without duplicating.
    const dup = await store.appendOrder(drafts[0]);
    assert.equal(dup.deduplicated, true);
    assert.equal(dup.order.order_id, results[0].order.order_id);

    const activeJson = JSON.parse(
      fs.readFileSync(path.join(tmpDir, "orders", "active-orders.json"), "utf-8")
    ) as { orders: unknown[] };
    assert.equal(activeJson.orders.length, 6);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
