import assert from "node:assert/strict";
import test from "node:test";
import { getAuthRedirectDestination, sanitizeReturnTo } from "../src/lib/auth";
import type { AuthUser } from "../src/types/auth";

const customer: AuthUser = {
  user_id: 1,
  full_name: "Customer",
  email: "customer@example.com",
  phone_number: "9876543210",
  profile_image_url: null,
  roles: ["user"],
};

test("auth redirects preserve only same-site destinations", () => {
  assert.equal(sanitizeReturnTo("/checkout?step=delivery"), "/checkout?step=delivery");
  assert.equal(sanitizeReturnTo("//outside.example"), "/");
  assert.equal(sanitizeReturnTo(["/checkout", "//outside.example"]), "/");
  assert.equal(sanitizeReturnTo("https://outside.example"), "/");
  assert.equal(sanitizeReturnTo("/\\outside.example"), "/");
  assert.equal(
    getAuthRedirectDestination(customer, "/checkout"),
    "/checkout"
  );
});

test("auth redirects preserve existing privileged landing pages", () => {
  assert.equal(
    getAuthRedirectDestination({ ...customer, roles: ["admin"] }),
    "/admin"
  );
  assert.equal(
    getAuthRedirectDestination({ ...customer, roles: ["farmer"] }),
    "/farmer"
  );
});
