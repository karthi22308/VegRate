"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowLeft, Loader2, ShieldCheck } from "lucide-react";
import { ORDER_CONFIG, TAMIL_NADU_DISTRICTS } from "@/src/config/order";
import { useCart } from "@/src/context/CartContext";
import {
  getTodayISTDateString,
  normalizeIndianPhone,
  validateCustomerDetails,
  type CustomerFieldErrors,
} from "@/src/lib/validation";
import type { ConfirmedOrderResponse, CustomerDetails } from "@/src/types/order";
import { OrderConfirmation } from "./OrderConfirmation";
import { OrderSummary } from "./OrderSummary";

const INITIAL_FORM: CustomerDetails = {
  name: "",
  businessName: "",
  phone: "",
  email: "",
  address: "",
  city: "",
  district: "",
  pincode: "",
  gstNumber: "",
  preferredDeliveryDate: "",
  additionalInstructions: "",
};

function createIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `vr-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function CheckoutForm() {
  const {
    items,
    totals,
    isHydrated,
    lastConfirmedOrder,
    clearCart,
    setConfirmedOrder,
  } = useCart();

  const [form, setForm] = useState<CustomerDetails>(INITIAL_FORM);
  const [honeypot, setHoneypot] = useState("");
  const [errors, setErrors] = useState<CustomerFieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedInSession, setSubmittedInSession] =
    useState<ConfirmedOrderResponse | null>(null);
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() =>
    createIdempotencyKey()
  );

  const todayIst = useMemo(() => getTodayISTDateString(), []);

  const activeConfirmation =
    submittedInSession ?? (items.length === 0 ? lastConfirmedOrder : null);

  const handleFieldChange = (field: keyof CustomerDetails, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
    setSubmitError(null);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);

    if (!totals.isMinimumMet) {
      setSubmitError(
        `Minimum order is ${totals.minimumOrderKg} KG. Add another ${totals.remainingKg} KG before submitting.`
      );
      return;
    }

    const fieldErrors = validateCustomerDetails(form);
    if (Object.keys(fieldErrors).length > 0) {
      setErrors(fieldErrors);
      setSubmitError("Please fix the highlighted customer and delivery fields below.");
      return;
    }

    const normalizedPhone = normalizeIndianPhone(form.phone);
    if (!normalizedPhone) {
      setErrors((prev) => ({
        ...prev,
        phone: "Enter a valid 10-digit Indian mobile number.",
      }));
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch(ORDER_CONFIG.apiEndpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": idempotencyKey,
        },
        body: JSON.stringify({
          idempotency_key: idempotencyKey,
          company_website: honeypot,
          customer: {
            name: form.name.trim(),
            business_name: form.businessName.trim(),
            phone: normalizedPhone,
            email: form.email.trim(),
            address: form.address.trim(),
            city: form.city.trim(),
            district: form.district.trim(),
            pincode: form.pincode.trim(),
            gst_number: form.gstNumber.trim().toUpperCase() || null,
            preferred_delivery_date: form.preferredDeliveryDate.trim() || null,
            additional_instructions: form.additionalInstructions.trim() || null,
          },
          items: items.map((item) => ({
            product_id: item.productId,
            quantity: item.quantity,
          })),
        }),
      });

      const contentType = response.headers.get("content-type") || "";
      const payload = contentType.includes("application/json")
        ? ((await response.json()) as Record<string, unknown>)
        : null;

      if (!response.ok) {
        const message =
          payload && typeof payload.error === "string"
            ? payload.error
            : `Order submission failed (HTTP ${response.status}). Please try again or contact our wholesale desk.`;
        setSubmitError(message);
        return;
      }

      if (!payload || typeof payload.order_id !== "string") {
        setSubmitError(
          "Received an unexpected response from the order server. Your cart was preserved—please verify before retrying."
        );
        return;
      }

      const confirmed = payload as unknown as ConfirmedOrderResponse;
      setSubmittedInSession(confirmed);
      setConfirmedOrder(confirmed);
      clearCart();
      setForm(INITIAL_FORM);
      setIdempotencyKey(createIdempotencyKey());
    } catch {
      setSubmitError(
        "Unable to reach the VegRate order server. Check your connection and ensure the order API is running, then try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (activeConfirmation) {
    return (
      <div className="bg-[#F8FAF8] py-10 sm:py-14 dark:bg-[#0F1612]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <OrderConfirmation
            order={activeConfirmation}
            onStartNewOrder={() => {
              setSubmittedInSession(null);
              setConfirmedOrder(null);
            }}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#F8FAF8] py-10 sm:py-14 dark:bg-[#0F1612]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Link
          href="/cart"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#16834A] hover:text-[#105C37] dark:text-[#34C776] dark:hover:text-[#6EE7A0]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Shopping Cart
        </Link>

        <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#202B24] sm:text-3xl dark:text-[#ECF2EE]">
          Wholesale Order Checkout
        </h1>
        <p className="mt-1 text-sm text-[#68736B] dark:text-[#A1B0A6]">
          Provide your business contact and delivery details to submit an order request.
        </p>

        {!isHydrated ? (
          <div className="mt-8 h-96 animate-pulse rounded-lg border border-[#DDE6DF] bg-white dark:border-[#28382E] dark:bg-[#16201A]" />
        ) : items.length === 0 ? (
          <div className="mt-8 rounded-lg border border-[#DDE6DF] bg-white p-8 text-center dark:border-[#28382E] dark:bg-[#16201A]">
            <h2 className="text-lg font-semibold text-[#202B24] dark:text-[#ECF2EE]">
              No vegetables in your cart yet
            </h2>
            <p className="mt-1 text-sm text-[#68736B] dark:text-[#A1B0A6]">
              Add at least {ORDER_CONFIG.minimumOrderWeightKg} KG of vegetables before
              proceeding to checkout.
            </p>
            <Link
              href="/#vegetables"
              className="mt-5 inline-flex min-h-[44px] items-center rounded-md bg-[#16834A] px-5 py-2 text-sm font-semibold text-white hover:bg-[#105C37]"
            >
              Browse Vegetable Catalogue
            </Link>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            noValidate
            className="mt-8 grid gap-8 lg:grid-cols-12 lg:items-start"
          >
            <div className="space-y-6 lg:col-span-7">
              {submitError ? (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-950 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
                >
                  <AlertCircle
                    className="mt-0.5 h-4 w-4 shrink-0 text-red-700 dark:text-red-400"
                    aria-hidden="true"
                  />
                  <span>{submitError}</span>
                </div>
              ) : null}

              <div className="rounded-lg border border-[#DDE6DF] bg-white p-5 shadow-2xs sm:p-6 dark:border-[#28382E] dark:bg-[#16201A]">
                <h2 className="text-base font-bold text-[#202B24] dark:text-[#ECF2EE]">
                  1. Business &amp; Contact Information
                </h2>

                {/* Honeypot field for automated bot submissions */}
                <div className="hidden" aria-hidden="true">
                  <label htmlFor="company-website">Company Website</label>
                  <input
                    id="company-website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={honeypot}
                    onChange={(e) => setHoneypot(e.target.value)}
                  />
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="customer-name"
                      className="block text-sm font-medium text-[#202B24] dark:text-[#ECF2EE]"
                    >
                      Contact Person&apos;s Name <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="customer-name"
                      type="text"
                      required
                      value={form.name}
                      onChange={(e) => handleFieldChange("name", e.target.value)}
                      placeholder="e.g., Ramesh Kumar"
                      className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#CBD8CF] bg-white px-3 text-sm text-[#202B24] focus:border-[#16834A] focus:outline-none focus:ring-2 focus:ring-[#16834A]/20 dark:border-[#2C3F33] dark:bg-[#0F1612] dark:text-[#ECF2EE]"
                    />
                    {errors.name ? (
                      <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                        {errors.name}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <label
                      htmlFor="business-name"
                      className="block text-sm font-medium text-[#202B24] dark:text-[#ECF2EE]"
                    >
                      Business or Hotel Name <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="business-name"
                      type="text"
                      required
                      value={form.businessName}
                      onChange={(e) =>
                        handleFieldChange("businessName", e.target.value)
                      }
                      placeholder="e.g., Sri Annapoorna Kitchens"
                      className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#CBD8CF] bg-white px-3 text-sm text-[#202B24] focus:border-[#16834A] focus:outline-none focus:ring-2 focus:ring-[#16834A]/20 dark:border-[#2C3F33] dark:bg-[#0F1612] dark:text-[#ECF2EE]"
                    />
                    {errors.businessName ? (
                      <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                        {errors.businessName}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <label
                      htmlFor="customer-phone"
                      className="block text-sm font-medium text-[#202B24] dark:text-[#ECF2EE]"
                    >
                      Mobile Number (10-digit) <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="customer-phone"
                      type="tel"
                      inputMode="tel"
                      required
                      value={form.phone}
                      onChange={(e) => handleFieldChange("phone", e.target.value)}
                      placeholder="e.g., 9876543210"
                      className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#CBD8CF] bg-white px-3 text-sm text-[#202B24] focus:border-[#16834A] focus:outline-none focus:ring-2 focus:ring-[#16834A]/20 dark:border-[#2C3F33] dark:bg-[#0F1612] dark:text-[#ECF2EE]"
                    />
                    {errors.phone ? (
                      <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                        {errors.phone}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <label
                      htmlFor="customer-email"
                      className="block text-sm font-medium text-[#202B24] dark:text-[#ECF2EE]"
                    >
                      Email Address <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="customer-email"
                      type="email"
                      required
                      value={form.email}
                      onChange={(e) => handleFieldChange("email", e.target.value)}
                      placeholder="e.g., purchase@hotel.in"
                      className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#CBD8CF] bg-white px-3 text-sm text-[#202B24] focus:border-[#16834A] focus:outline-none focus:ring-2 focus:ring-[#16834A]/20 dark:border-[#2C3F33] dark:bg-[#0F1612] dark:text-[#ECF2EE]"
                    />
                    {errors.email ? (
                      <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                        {errors.email}
                      </p>
                    ) : null}
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-[#DDE6DF] bg-white p-5 shadow-2xs sm:p-6 dark:border-[#28382E] dark:bg-[#16201A]">
                <h2 className="text-base font-bold text-[#202B24] dark:text-[#ECF2EE]">
                  2. Delivery Address &amp; Dispatch Preferences
                </h2>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="delivery-address"
                      className="block text-sm font-medium text-[#202B24] dark:text-[#ECF2EE]"
                    >
                      Delivery Address <span className="text-red-600">*</span>
                    </label>
                    <textarea
                      id="delivery-address"
                      rows={2}
                      required
                      value={form.address}
                      onChange={(e) => handleFieldChange("address", e.target.value)}
                      placeholder="Door number, street name, market/kitchen receiving point"
                      className="mt-1.5 w-full rounded-md border border-[#CBD8CF] bg-white px-3 py-2.5 text-sm text-[#202B24] focus:border-[#16834A] focus:outline-none focus:ring-2 focus:ring-[#16834A]/20 dark:border-[#2C3F33] dark:bg-[#0F1612] dark:text-[#ECF2EE]"
                    />
                    {errors.address ? (
                      <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                        {errors.address}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <label
                      htmlFor="delivery-city"
                      className="block text-sm font-medium text-[#202B24] dark:text-[#ECF2EE]"
                    >
                      City / Town <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="delivery-city"
                      type="text"
                      required
                      value={form.city}
                      onChange={(e) => handleFieldChange("city", e.target.value)}
                      placeholder="e.g., Coimbatore"
                      className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#CBD8CF] bg-white px-3 text-sm text-[#202B24] focus:border-[#16834A] focus:outline-none focus:ring-2 focus:ring-[#16834A]/20 dark:border-[#2C3F33] dark:bg-[#0F1612] dark:text-[#ECF2EE]"
                    />
                    {errors.city ? (
                      <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                        {errors.city}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <label
                      htmlFor="delivery-district"
                      className="block text-sm font-medium text-[#202B24] dark:text-[#ECF2EE]"
                    >
                      District <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="delivery-district"
                      type="text"
                      list="tamil-nadu-districts"
                      required
                      value={form.district}
                      onChange={(e) => handleFieldChange("district", e.target.value)}
                      placeholder="Select or type district"
                      className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#CBD8CF] bg-white px-3 text-sm text-[#202B24] focus:border-[#16834A] focus:outline-none focus:ring-2 focus:ring-[#16834A]/20 dark:border-[#2C3F33] dark:bg-[#0F1612] dark:text-[#ECF2EE]"
                    />
                    <datalist id="tamil-nadu-districts">
                      {TAMIL_NADU_DISTRICTS.map((dist) => (
                        <option key={dist} value={dist} />
                      ))}
                    </datalist>
                    {errors.district ? (
                      <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                        {errors.district}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <label
                      htmlFor="delivery-pincode"
                      className="block text-sm font-medium text-[#202B24] dark:text-[#ECF2EE]"
                    >
                      PIN Code <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="delivery-pincode"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      value={form.pincode}
                      onChange={(e) => handleFieldChange("pincode", e.target.value)}
                      placeholder="e.g., 641001"
                      className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#CBD8CF] bg-white px-3 text-sm text-[#202B24] focus:border-[#16834A] focus:outline-none focus:ring-2 focus:ring-[#16834A]/20 dark:border-[#2C3F33] dark:bg-[#0F1612] dark:text-[#ECF2EE]"
                    />
                    {errors.pincode ? (
                      <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                        {errors.pincode}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <label
                      htmlFor="gst-number"
                      className="block text-sm font-medium text-[#202B24] dark:text-[#ECF2EE]"
                    >
                      GST Number{" "}
                      <span className="text-xs font-normal text-[#68736B] dark:text-[#A1B0A6]">
                        (Optional)
                      </span>
                    </label>
                    <input
                      id="gst-number"
                      type="text"
                      maxLength={15}
                      value={form.gstNumber}
                      onChange={(e) => handleFieldChange("gstNumber", e.target.value)}
                      placeholder="e.g., 33AABCU9603R1ZM"
                      className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#CBD8CF] bg-white px-3 font-mono text-sm uppercase text-[#202B24] focus:border-[#16834A] focus:outline-none focus:ring-2 focus:ring-[#16834A]/20 dark:border-[#2C3F33] dark:bg-[#0F1612] dark:text-[#ECF2EE]"
                    />
                    {errors.gstNumber ? (
                      <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                        {errors.gstNumber}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <label
                      htmlFor="delivery-date"
                      className="block text-sm font-medium text-[#202B24] dark:text-[#ECF2EE]"
                    >
                      Preferred Delivery Date{" "}
                      <span className="text-xs font-normal text-[#68736B] dark:text-[#A1B0A6]">
                        (Optional)
                      </span>
                    </label>
                    <input
                      id="delivery-date"
                      type="date"
                      min={todayIst}
                      value={form.preferredDeliveryDate}
                      onChange={(e) =>
                        handleFieldChange("preferredDeliveryDate", e.target.value)
                      }
                      className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#CBD8CF] bg-white px-3 text-sm text-[#202B24] focus:border-[#16834A] focus:outline-none focus:ring-2 focus:ring-[#16834A]/20 dark:border-[#2C3F33] dark:bg-[#0F1612] dark:text-[#ECF2EE]"
                    />
                    {errors.preferredDeliveryDate ? (
                      <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                        {errors.preferredDeliveryDate}
                      </p>
                    ) : null}
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="additional-instructions"
                      className="block text-sm font-medium text-[#202B24] dark:text-[#ECF2EE]"
                    >
                      Additional Instructions{" "}
                      <span className="text-xs font-normal text-[#68736B] dark:text-[#A1B0A6]">
                        (Optional)
                      </span>
                    </label>
                    <textarea
                      id="additional-instructions"
                      rows={2}
                      maxLength={500}
                      value={form.additionalInstructions}
                      onChange={(e) =>
                        handleFieldChange("additionalInstructions", e.target.value)
                      }
                      placeholder="Preferred morning delivery window, ripeness preference, or gate access instructions"
                      className="mt-1.5 w-full rounded-md border border-[#CBD8CF] bg-white px-3 py-2.5 text-sm text-[#202B24] focus:border-[#16834A] focus:outline-none focus:ring-2 focus:ring-[#16834A]/20 dark:border-[#2C3F33] dark:bg-[#0F1612] dark:text-[#ECF2EE]"
                    />
                    {errors.additionalInstructions ? (
                      <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                        {errors.additionalInstructions}
                      </p>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-4 lg:col-span-5">
              <OrderSummary items={items} totals={totals} />

              {(form.businessName || form.phone || form.city) ? (
                <div className="rounded-lg border border-[#DDE6DF] bg-white p-4 text-xs dark:border-[#28382E] dark:bg-[#16201A]">
                  <p className="font-semibold uppercase tracking-wider text-[#68736B] dark:text-[#A1B0A6]">
                    Customer Preview
                  </p>
                  <p className="mt-1.5 font-semibold text-[#202B24] dark:text-[#ECF2EE]">
                    {form.businessName || "—"} {form.name ? `(${form.name})` : ""}
                  </p>
                  <p className="mt-0.5 text-[#68736B] dark:text-[#A1B0A6]">
                    {form.phone ? `Mobile: ${form.phone}` : ""}{" "}
                    {form.email ? `• ${form.email}` : ""}
                  </p>
                  <p className="mt-0.5 text-[#68736B] dark:text-[#A1B0A6]">
                    {[form.address, form.city, form.district, form.pincode]
                      .filter(Boolean)
                      .join(", ")}
                  </p>
                </div>
              ) : null}

              <div className="rounded-lg border border-[#CBE3D3] bg-[#EAF6EE]/70 p-4 text-xs leading-relaxed text-[#105C37] dark:border-[#28513A] dark:bg-[#1B3325]/60 dark:text-[#A7F3C4]">
                <div className="flex items-start gap-2">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{ORDER_CONFIG.disclaimerText}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={!totals.isMinimumMet || isSubmitting}
                className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-md bg-[#16834A] px-6 py-3 text-base font-semibold text-white shadow-xs transition-colors hover:bg-[#105C37] disabled:cursor-not-allowed disabled:bg-zinc-400 dark:disabled:bg-zinc-700"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Submitting Wholesale Order...
                  </>
                ) : (
                  "Submit Wholesale Order"
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
