import {
  app,
  type HttpRequest,
  type HttpResponseInit,
  type InvocationContext,
} from "@azure/functions";
import { loadAuthoritativeCatalog, loadOrderRules } from "../catalog";
import { SlidingWindowRateLimiter } from "../rateLimit";
import { createOrderStoreFromEnv, type OrderStore } from "../storage";
import { OrderValidationError, validateAndBuildOrderDraft } from "../validation";

const MAX_BODY_BYTES = 32 * 1024;
const rateLimiter = new SlidingWindowRateLimiter(
  Number(process.env.ORDER_RATE_LIMIT_MAX || 12),
  Number(process.env.ORDER_RATE_LIMIT_WINDOW_MS || 10 * 60 * 1000)
);

function getClientIp(request: HttpRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  return request.headers.get("x-ms-client-principal-ip") || "unknown";
}

function buildCorsHeaders(request: HttpRequest): Record<string, string> {
  const origin = request.headers.get("origin");
  const allowed = (process.env.ALLOWED_ORIGINS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  if (!origin) return {};
  if (
    allowed.length === 0 ||
    allowed.includes(origin) ||
    origin.startsWith("http://localhost:")
  ) {
    return {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Idempotency-Key",
    };
  }
  return {};
}

export async function handleOrderSubmission(
  request: HttpRequest,
  context: InvocationContext,
  overrideStore?: OrderStore
): Promise<HttpResponseInit> {
  const corsHeaders = buildCorsHeaders(request);

  if (request.method === "OPTIONS") {
    return {
      status: 204,
      headers: corsHeaders,
    };
  }

  const clientIp = getClientIp(request);
  const rateCheck = rateLimiter.check(clientIp);
  if (!rateCheck.allowed) {
    return {
      status: 429,
      headers: {
        ...corsHeaders,
        "Retry-After": String(rateCheck.retryAfterSeconds),
        "Content-Type": "application/json",
      },
      jsonBody: {
        error: "Too many order requests from this connection. Please wait a few minutes and try again.",
      },
    };
  }

  let rawBodyText: string;
  try {
    rawBodyText = await request.text();
  } catch {
    return {
      status: 400,
      headers: corsHeaders,
      jsonBody: { error: "Unable to read request payload." },
    };
  }

  if (Buffer.byteLength(rawBodyText, "utf-8") > MAX_BODY_BYTES) {
    return {
      status: 413,
      headers: corsHeaders,
      jsonBody: { error: "Order payload exceeds maximum allowed size." },
    };
  }

  let parsedBody: unknown;
  try {
    parsedBody = JSON.parse(rawBodyText);
  } catch {
    return {
      status: 400,
      headers: corsHeaders,
      jsonBody: { error: "Invalid JSON payload." },
    };
  }

  try {
    const catalog = loadAuthoritativeCatalog();
    const rules = loadOrderRules();
    const draft = validateAndBuildOrderDraft(
      parsedBody,
      catalog,
      rules,
      request.headers.get("idempotency-key")
    );

    const store = overrideStore ?? createOrderStoreFromEnv();
    const { order, deduplicated } = await store.appendOrder(draft);

    return {
      status: deduplicated ? 200 : 201,
      headers: {
        ...corsHeaders,
        "Cache-Control": "no-store",
      },
      jsonBody: {
        order_id: order.order_id,
        created_at: order.created_at,
        status: order.status,
        customer: order.customer,
        items: order.items,
        total_quantity_kg: order.total_quantity_kg,
        total_other_units: order.total_other_units,
        estimated_total: order.estimated_total,
        currency: order.currency,
        minimum_order_kg: order.minimum_order_kg,
        message: deduplicated
          ? "Existing order request returned for duplicate submission."
          : "Wholesale order request received and queued for team confirmation.",
      },
    };
  } catch (err) {
    if (err instanceof OrderValidationError) {
      return {
        status: err.statusCode,
        headers: corsHeaders,
        jsonBody: { error: err.message },
      };
    }
    context.error("VegRate order submission error:", err);
    return {
      status: 500,
      headers: corsHeaders,
      jsonBody: {
        error:
          "Server could not store your wholesale order request. Please try again or contact our wholesale desk.",
      },
    };
  }
}

app.http("orders", {
  methods: ["POST", "OPTIONS"],
  authLevel: "anonymous",
  route: "orders",
  handler: (request, context) => handleOrderSubmission(request, context),
});

app.http("ordersHealth", {
  methods: ["GET"],
  authLevel: "anonymous",
  route: "orders/health",
  handler: async () => {
    const rules = loadOrderRules();
    return {
      status: 200,
      headers: { "Cache-Control": "no-store" },
      jsonBody: {
        status: "ok",
        minimumOrderWeightKg: rules.minimumOrderWeightKg,
      },
    };
  },
});
