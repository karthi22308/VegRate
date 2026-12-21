"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Banknote,
  CreditCard,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { ORDER_CONFIG, TAMIL_NADU_DISTRICTS } from "@/src/config/order";
import { useCart } from "@/src/context/CartContext";
import {
  getTodayISTDateString,
  normalizeIndianPhone,
  validateCustomerDetails,
  type CustomerFieldErrors,
} from "@/src/lib/validation";
import type { ConfirmedOrderResponse, CustomerDetails } from "@/src/types/order";
import type { PaymentMethod } from "@/src/types/v2";
import { OrderConfirmation } from "./OrderConfirmation";
import { OrderSummary } from "./OrderSummary";
import { calculatePayment } from "@/src/lib/payment";
import { useLanguage } from "@/src/context/LanguageContext";
import { useAuth } from "@/src/context/AuthContext";
import { CheckoutAuthGate } from "@/src/components/auth/CheckoutAuthGate";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (
        event: string,
        handler: (response: {
          error?: {
            code?: string;
            description?: string;
            reason?: string;
            metadata?: { order_id?: string; payment_id?: string };
          };
        }) => void
      ) => void;
    };
  }
}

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

async function loadRazorpayCheckoutScript(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  if (window.Razorpay) return true;

  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(Boolean(window.Razorpay)));
      existing.addEventListener("error", () => resolve(false));
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function CheckoutForm() {
  const { t } = useLanguage();
  const { currentUser, isLoading: isAuthLoading } = useAuth();
  const {
    items,
    totals,
    storeSettings,
    settingsError,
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
  const [submittingLabel, setSubmittingLabel] = useState("Submitting Order...");
  const [submittedInSession, setSubmittedInSession] =
    useState<ConfirmedOrderResponse | null>(null);
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() =>
    createIdempotencyKey()
  );
  const submissionLock = useRef(false);

  const [selectedPaymentMethod, setSelectedPaymentMethod] =
    useState<PaymentMethod>(
      storeSettings.allowRazorpay ? "RAZORPAY" : "COD"
    );
  const [paymentChoice, setPaymentChoice] =
    useState<"ADVANCE" | "FULL">("ADVANCE");

  const effectivePaymentMethod: PaymentMethod =
    (storeSettings.paymentSettings?.minimumAdvancePercentage ?? 0) > 0
      ? "RAZORPAY"
      : selectedPaymentMethod === "RAZORPAY" &&
    !storeSettings.allowRazorpay &&
    storeSettings.allowCashOnDelivery
      ? "COD"
      : selectedPaymentMethod === "COD" &&
          !storeSettings.allowCashOnDelivery &&
          storeSettings.allowRazorpay
        ? "RAZORPAY"
        : selectedPaymentMethod;

  const minimumAdvancePercentage =
    storeSettings.paymentSettings?.minimumAdvancePercentage ?? 0;
  const advanceMandatory = minimumAdvancePercentage > 0;
  const paymentCalculation = calculatePayment(
    totals.estimatedTotal,
    minimumAdvancePercentage,
    paymentChoice
  );

  const todayIst = useMemo(() => getTodayISTDateString(), []);

  const activeConfirmation =
    submittedInSession ?? (items.length === 0 ? lastConfirmedOrder : null);

  const noPaymentMethodsEnabled =
    !storeSettings.allowCashOnDelivery && !storeSettings.allowRazorpay;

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

  const finishSubmitting = () => {
    submissionLock.current = false;
    setIsSubmitting(false);
  };

  const buildRequestPayload = (
    normalizedPhone: string,
    method: PaymentMethod
  ) => ({
    idempotency_key: idempotencyKey,
    payment_method: method,
    payment_choice: advanceMandatory ? paymentChoice : "FULL",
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
  });

  const completeOrderSuccess = (confirmed: ConfirmedOrderResponse) => {
    setSubmittedInSession(confirmed);
    setConfirmedOrder(confirmed);
    clearCart();
    setForm(INITIAL_FORM);
    setIdempotencyKey(createIdempotencyKey());
  };

  const handleCashOnDelivery = async (normalizedPhone: string) => {
    setSubmittingLabel("Placing Cash on Delivery Order...");
    const response = await fetch(ORDER_CONFIG.apiEndpoint, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify(buildRequestPayload(normalizedPhone, "COD")),
    });

    const contentType = response.headers.get("content-type") || "";
    const payload = contentType.includes("application/json")
      ? ((await response.json()) as Record<string, unknown>)
      : null;

    if (!response.ok) {
      if (payload && typeof payload.detail === "string") {
        setSubmitError(t(payload.detail));
      } else if (payload && typeof payload.error === "string") {
        setSubmitError(t(payload.error));
      } else {
        setSubmitError(
          t("Order submission failed (HTTP {{status}}). Please try again.", {
            status: response.status,
          })
        );
      }
      finishSubmitting();
      return;
    }

    if (!payload || typeof payload.order_id !== "string") {
      setSubmitError(
        "Received an unexpected response from the order server. Your cart was preserved."
      );
      finishSubmitting();
      return;
    }

    completeOrderSuccess(payload as unknown as ConfirmedOrderResponse);
    finishSubmitting();
  };

  const handleRazorpayCheckout = async (normalizedPhone: string) => {
    setSubmittingLabel("Initializing Razorpay Checkout...");

    const orderResponse = await fetch(ORDER_CONFIG.apiEndpoint, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify(buildRequestPayload(normalizedPhone, "RAZORPAY")),
    });
    const orderPayload = (await orderResponse.json().catch(() => null)) as
      | (ConfirmedOrderResponse & { detail?: string; error?: string })
      | null;
    if (!orderResponse.ok || !orderPayload?.invoice_number || !orderPayload.order_id) {
      setSubmitError(
        orderPayload?.detail ||
          orderPayload?.error ||
          `Could not create the order (HTTP ${orderResponse.status}). Your cart was preserved.`
      );
      finishSubmitting();
      return;
    }

    const loaded = await loadRazorpayCheckoutScript();
    if (!loaded || !window.Razorpay) {
      setSubmitError(
        "Unable to load Razorpay Checkout script. Check your internet connection or choose Cash on Delivery."
      );
      finishSubmitting();
      return;
    }

    const createRes = await fetch(ORDER_CONFIG.razorpayCreateOrderEndpoint, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ invoice_number: orderPayload.invoice_number }),
    });

    const createPayload = (await createRes.json().catch(() => null)) as {
      error?: string;
      invoice_number?: string;
      razorpay_order_id?: string;
      amount_paise?: number;
      currency?: string;
      key_id?: string;
      mode?: string;
      detail?: string;
      prefill?: { name: string; email: string; contact: string };
    } | null;

    if (
      !createRes.ok ||
      !createPayload?.razorpay_order_id ||
      !createPayload?.invoice_number ||
      !createPayload?.key_id
    ) {
      setSubmitError(
        createPayload?.error ||
          createPayload?.detail ||
          "Could not initialize online payment. Please try again or select Cash on Delivery."
      );
      finishSubmitting();
      return;
    }

    const { invoice_number, razorpay_order_id, amount_paise, currency, key_id, prefill } =
      createPayload;

    let handledTerminalCallback = false;

    const rzp = new window.Razorpay({
      key: key_id,
      amount: amount_paise,
      currency: currency || "INR",
      name: "iFresh Wholesale",
      description: `Wholesale Produce Invoice ${invoice_number}`,
      order_id: razorpay_order_id,
      prefill,
      notes: {
        invoice_number,
      },
      theme: {
        color: "#16834A",
      },
      modal: {
        ondismiss: async () => {
          if (handledTerminalCallback) return;
          handledTerminalCallback = true;
          try {
            await fetch(ORDER_CONFIG.razorpayFailureEndpoint, {
              method: "POST",
              credentials: "include",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                invoice_number,
                razorpay_order_id,
                reason: "Payment window closed before completion.",
              }),
            });
          } catch {
            // Non-blocking
          }
          setSubmitError(
            `Payment was cancelled for invoice ${invoice_number}. Your cart is preserved—you can retry online payment.`
          );
          finishSubmitting();
        },
      },
      handler: async (rzpResponse: {
        razorpay_payment_id: string;
        razorpay_order_id: string;
        razorpay_signature: string;
      }) => {
        handledTerminalCallback = true;
        setSubmittingLabel("Verifying Payment on Server...");
        try {
          const verifyRes = await fetch(ORDER_CONFIG.razorpayVerifyEndpoint, {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              invoice_number,
              razorpay_order_id: rzpResponse.razorpay_order_id,
              razorpay_payment_id: rzpResponse.razorpay_payment_id,
              razorpay_signature: rzpResponse.razorpay_signature,
            }),
          });

          const verifyPayload = (await verifyRes.json().catch(() => null)) as
            | (ConfirmedOrderResponse & { error?: string })
            | null;

          if (!verifyRes.ok || !verifyPayload?.order_id) {
            setSubmitError(
              verifyPayload?.error ||
                `Payment verification did not complete for ${invoice_number}. Please check your tracking status or contact support.`
            );
            finishSubmitting();
            return;
          }

          completeOrderSuccess(verifyPayload);
          finishSubmitting();
        } catch {
          setSubmitError(
            `Unable to reach the server to verify payment for ${invoice_number}. Your order will reconcile via webhook if payment succeeded.`
          );
          finishSubmitting();
        }
      },
    });

    rzp.on("payment.failed", async (failResponse) => {
      if (handledTerminalCallback) return;
      handledTerminalCallback = true;
      const errDesc =
        failResponse.error?.description ||
        failResponse.error?.reason ||
        "Payment failed at Razorpay gateway.";
      try {
        await fetch(ORDER_CONFIG.razorpayFailureEndpoint, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            invoice_number,
            razorpay_order_id,
            razorpay_payment_id: failResponse.error?.metadata?.payment_id ?? null,
            reason: errDesc,
          }),
        });
      } catch {
        // Non-blocking
      }
      setSubmitError(
        t("Payment failed ({{reason}}). You can retry Razorpay payment or choose Cash on Delivery.", {
          reason: errDesc,
        })
      );
      finishSubmitting();
    });

    rzp.open();
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);

    if (!storeSettings.storeOpen) {
      setSubmitError(
        "Wholesale ordering is currently paused by the store administrator."
      );
      return;
    }

    if (noPaymentMethodsEnabled) {
      setSubmitError("No payment methods are currently enabled.");
      return;
    }

    if (!totals.isMinimumMet) {
      setSubmitError(
        t("Minimum order is {{minimum}} KG. Add another {{remaining}} KG before submitting.", {
          minimum: totals.minimumOrderKg,
          remaining: totals.remainingKg,
        })
      );
      return;
    }

    const fieldErrors = validateCustomerDetails(form);
    if (Object.keys(fieldErrors).length > 0) {
      setErrors(fieldErrors);
      setSubmitError(
        "Please fix the highlighted customer and delivery fields below."
      );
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

    if (!currentUser) {
      setSubmitError("Please sign in before submitting your order.");
      return;
    }
    if (submissionLock.current) return;
    submissionLock.current = true;
    setIsSubmitting(true);
    try {
      if (effectivePaymentMethod === "RAZORPAY") {
        await handleRazorpayCheckout(normalizedPhone);
      } else {
        await handleCashOnDelivery(normalizedPhone);
      }
    } catch {
      setSubmitError(
        "Unable to reach the iFresh order server. Check your connection and try again."
      );
      finishSubmitting();
    }
  };

  if (isAuthLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8" role="status">
        Checking your iFresh session...
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="bg-[#F8FAF8] py-10 sm:py-14 dark:bg-[#0F1612]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Link
            href="/cart"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#16834A] hover:text-[#105C37] dark:text-[#34C776]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {t("Back to Shopping Cart")}
          </Link>
          <CheckoutAuthGate />
        </div>
      </div>
    );
  }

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
          {t("Back to Shopping Cart")}
        </Link>

        <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#202B24] sm:text-3xl dark:text-[#ECF2EE]">
          {t("Wholesale Order Checkout")}
        </h1>
        <p className="mt-1 text-sm text-[#68736B] dark:text-[#A1B0A6]">
          {t("Provide your business contact, delivery address, and payment method to complete your wholesale order.")}
        </p>

        {settingsError ? (
          <div
            role="status"
            className="mt-5 flex items-start gap-2.5 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t(settingsError)}</span>
          </div>
        ) : null}

        {!isHydrated ? (
          <div className="mt-8 h-96 animate-pulse rounded-lg border border-[#DDE6DF] bg-white dark:border-[#28382E] dark:bg-[#16201A]" />
        ) : items.length === 0 ? (
          <div className="mt-8 rounded-lg border border-[#DDE6DF] bg-white p-8 text-center dark:border-[#28382E] dark:bg-[#16201A]">
            <h2 className="text-lg font-semibold text-[#202B24] dark:text-[#ECF2EE]">
              {t("No vegetables in your cart yet")}
            </h2>
            <p className="mt-1 text-sm text-[#68736B] dark:text-[#A1B0A6]">
              {t("Add at least {{kg}} KG of vegetables before proceeding to checkout.", { kg: totals.minimumOrderKg })}
            </p>
            <Link
              href="/#vegetables"
              className="mt-5 inline-flex min-h-[44px] items-center rounded-md bg-[#16834A] px-5 py-2 text-sm font-semibold text-white hover:bg-[#105C37]"
            >
              {t("Browse Vegetable Catalogue")}
            </Link>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            noValidate
            className="mt-8 grid gap-8 lg:grid-cols-12 lg:items-start"
          >
            <div className="space-y-6 lg:col-span-7">
              {!storeSettings.storeOpen ? (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    {t("Wholesale ordering is temporarily paused by the store administrator.")}
                  </span>
                </div>
              ) : null}

              {submitError ? (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-950 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
                >
                  <AlertCircle
                    className="mt-0.5 h-4 w-4 shrink-0 text-red-700 dark:text-red-400"
                    aria-hidden="true"
                  />
                  <span>{t(submitError)}</span>
                </div>
              ) : null}

              <div className="rounded-lg border border-[#DDE6DF] bg-white p-5 shadow-2xs sm:p-6 dark:border-[#28382E] dark:bg-[#16201A]">
                <h2 className="text-base font-bold text-[#202B24] dark:text-[#ECF2EE]">
                  1. {t("Business & Contact Information")}
                </h2>

                <div className="hidden" aria-hidden="true">
                  <label htmlFor="company-website">{t("Company Website")}</label>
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
                      {t("Contact Person's Name")} <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="customer-name"
                      type="text"
                      required
                      value={form.name}
                      onChange={(e) => handleFieldChange("name", e.target.value)}
                      placeholder={t("e.g., Ramesh Kumar")}
                      className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#CBD8CF] bg-white px-3 text-sm text-[#202B24] focus:border-[#16834A] focus:outline-none focus:ring-2 focus:ring-[#16834A]/20 dark:border-[#2C3F33] dark:bg-[#0F1612] dark:text-[#ECF2EE]"
                    />
                    {errors.name ? (
                      <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                        {t(errors.name)}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <label
                      htmlFor="business-name"
                      className="block text-sm font-medium text-[#202B24] dark:text-[#ECF2EE]"
                    >
                      {t("Business or Hotel Name")} <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="business-name"
                      type="text"
                      required
                      value={form.businessName}
                      onChange={(e) =>
                        handleFieldChange("businessName", e.target.value)
                      }
                      placeholder={t("e.g., Sri Annapoorna Kitchens")}
                      className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#CBD8CF] bg-white px-3 text-sm text-[#202B24] focus:border-[#16834A] focus:outline-none focus:ring-2 focus:ring-[#16834A]/20 dark:border-[#2C3F33] dark:bg-[#0F1612] dark:text-[#ECF2EE]"
                    />
                    {errors.businessName ? (
                      <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                        {t(errors.businessName)}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <label
                      htmlFor="customer-phone"
                      className="block text-sm font-medium text-[#202B24] dark:text-[#ECF2EE]"
                    >
                      {t("Mobile Number (10-digit)")} <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="customer-phone"
                      type="tel"
                      inputMode="tel"
                      required
                      value={form.phone}
                      onChange={(e) => handleFieldChange("phone", e.target.value)}
                      placeholder={t("e.g., 9876543210")}
                      className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#CBD8CF] bg-white px-3 text-sm text-[#202B24] focus:border-[#16834A] focus:outline-none focus:ring-2 focus:ring-[#16834A]/20 dark:border-[#2C3F33] dark:bg-[#0F1612] dark:text-[#ECF2EE]"
                    />
                    {errors.phone ? (
                      <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                        {t(errors.phone)}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <label
                      htmlFor="customer-email"
                      className="block text-sm font-medium text-[#202B24] dark:text-[#ECF2EE]"
                    >
                      {t("Email Address")} <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="customer-email"
                      type="email"
                      required
                      value={form.email}
                      onChange={(e) => handleFieldChange("email", e.target.value)}
                      placeholder={t("e.g., purchase@hotel.in")}
                      className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#CBD8CF] bg-white px-3 text-sm text-[#202B24] focus:border-[#16834A] focus:outline-none focus:ring-2 focus:ring-[#16834A]/20 dark:border-[#2C3F33] dark:bg-[#0F1612] dark:text-[#ECF2EE]"
                    />
                    {errors.email ? (
                      <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                        {t(errors.email)}
                      </p>
                    ) : null}
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-[#DDE6DF] bg-white p-5 shadow-2xs sm:p-6 dark:border-[#28382E] dark:bg-[#16201A]">
                <h2 className="text-base font-bold text-[#202B24] dark:text-[#ECF2EE]">
                  2. {t("Delivery Address & Dispatch Preferences")}
                </h2>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="delivery-address"
                      className="block text-sm font-medium text-[#202B24] dark:text-[#ECF2EE]"
                    >
                      {t("Delivery Address")} <span className="text-red-600">*</span>
                    </label>
                    <textarea
                      id="delivery-address"
                      rows={2}
                      required
                      value={form.address}
                      onChange={(e) => handleFieldChange("address", e.target.value)}
                      placeholder={t("Door number, street name, market/kitchen receiving point")}
                      className="mt-1.5 w-full rounded-md border border-[#CBD8CF] bg-white px-3 py-2.5 text-sm text-[#202B24] focus:border-[#16834A] focus:outline-none focus:ring-2 focus:ring-[#16834A]/20 dark:border-[#2C3F33] dark:bg-[#0F1612] dark:text-[#ECF2EE]"
                    />
                    {errors.address ? (
                      <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                        {t(errors.address)}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <label
                      htmlFor="delivery-city"
                      className="block text-sm font-medium text-[#202B24] dark:text-[#ECF2EE]"
                    >
                      {t("City / Town")} <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="delivery-city"
                      type="text"
                      required
                      value={form.city}
                      onChange={(e) => handleFieldChange("city", e.target.value)}
                      placeholder={t("e.g., Coimbatore")}
                      className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#CBD8CF] bg-white px-3 text-sm text-[#202B24] focus:border-[#16834A] focus:outline-none focus:ring-2 focus:ring-[#16834A]/20 dark:border-[#2C3F33] dark:bg-[#0F1612] dark:text-[#ECF2EE]"
                    />
                    {errors.city ? (
                      <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                        {t(errors.city)}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <label
                      htmlFor="delivery-district"
                      className="block text-sm font-medium text-[#202B24] dark:text-[#ECF2EE]"
                    >
                      {t("District")} <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="delivery-district"
                      type="text"
                      list="tamil-nadu-districts"
                      required
                      value={form.district}
                      onChange={(e) => handleFieldChange("district", e.target.value)}
                      placeholder={t("Select or type district")}
                      className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#CBD8CF] bg-white px-3 text-sm text-[#202B24] focus:border-[#16834A] focus:outline-none focus:ring-2 focus:ring-[#16834A]/20 dark:border-[#2C3F33] dark:bg-[#0F1612] dark:text-[#ECF2EE]"
                    />
                    <datalist id="tamil-nadu-districts">
                      {TAMIL_NADU_DISTRICTS.map((dist) => (
                        <option key={dist} value={dist} />
                      ))}
                    </datalist>
                    {errors.district ? (
                      <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                        {t(errors.district)}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <label
                      htmlFor="delivery-pincode"
                      className="block text-sm font-medium text-[#202B24] dark:text-[#ECF2EE]"
                    >
                      {t("PIN Code")} <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="delivery-pincode"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      value={form.pincode}
                      onChange={(e) => handleFieldChange("pincode", e.target.value)}
                      placeholder={t("e.g., 641001")}
                      className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#CBD8CF] bg-white px-3 text-sm text-[#202B24] focus:border-[#16834A] focus:outline-none focus:ring-2 focus:ring-[#16834A]/20 dark:border-[#2C3F33] dark:bg-[#0F1612] dark:text-[#ECF2EE]"
                    />
                    {errors.pincode ? (
                      <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                        {t(errors.pincode)}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <label
                      htmlFor="gst-number"
                      className="block text-sm font-medium text-[#202B24] dark:text-[#ECF2EE]"
                    >
                      {t("GST Number")}{" "}
                      <span className="text-xs font-normal text-[#68736B] dark:text-[#A1B0A6]">
                        {t("(Optional)")}
                      </span>
                    </label>
                    <input
                      id="gst-number"
                      type="text"
                      maxLength={15}
                      value={form.gstNumber}
                      onChange={(e) => handleFieldChange("gstNumber", e.target.value)}
                      placeholder={t("e.g., 33AABCU9603R1ZM")}
                      className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#CBD8CF] bg-white px-3 font-mono text-sm uppercase text-[#202B24] focus:border-[#16834A] focus:outline-none focus:ring-2 focus:ring-[#16834A]/20 dark:border-[#2C3F33] dark:bg-[#0F1612] dark:text-[#ECF2EE]"
                    />
                    {errors.gstNumber ? (
                      <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                        {t(errors.gstNumber)}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <label
                      htmlFor="delivery-date"
                      className="block text-sm font-medium text-[#202B24] dark:text-[#ECF2EE]"
                    >
                      {t("Preferred Delivery Date")}{" "}
                      <span className="text-xs font-normal text-[#68736B] dark:text-[#A1B0A6]">
                        {t("(Optional)")}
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
                        {t(errors.preferredDeliveryDate)}
                      </p>
                    ) : null}
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="additional-instructions"
                      className="block text-sm font-medium text-[#202B24] dark:text-[#ECF2EE]"
                    >
                      {t("Additional Instructions")}{" "}
                      <span className="text-xs font-normal text-[#68736B] dark:text-[#A1B0A6]">
                        {t("(Optional)")}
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
                      placeholder={t("Preferred morning delivery window, ripeness preference, or gate access instructions")}
                      className="mt-1.5 w-full rounded-md border border-[#CBD8CF] bg-white px-3 py-2.5 text-sm text-[#202B24] focus:border-[#16834A] focus:outline-none focus:ring-2 focus:ring-[#16834A]/20 dark:border-[#2C3F33] dark:bg-[#0F1612] dark:text-[#ECF2EE]"
                    />
                    {errors.additionalInstructions ? (
                      <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                        {t(errors.additionalInstructions)}
                      </p>
                    ) : null}
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-[#DDE6DF] bg-white p-5 shadow-2xs sm:p-6 dark:border-[#28382E] dark:bg-[#16201A]">
                <h2 className="text-base font-bold text-[#202B24] dark:text-[#ECF2EE]">
                  3. {t("Payment Method")}
                </h2>
                <p className="mt-1 text-xs text-[#68736B] dark:text-[#A1B0A6]">
                  {t("All totals are verified against live wholesale rates on our server before payment or invoice creation.")}
                </p>

                {noPaymentMethodsEnabled ? (
                  <p className="mt-4 rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200">
                    {t("No payment options are currently enabled. Please contact iFresh.")}
                  </p>
                ) : (
                  <>
                  {advanceMandatory ? (
                    <div className="mt-4 space-y-3">
                      <p className="rounded-md border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
                        {t("An advance payment of at least {{percentage}}% is required to process your order.", { percentage: minimumAdvancePercentage })}
                      </p>
                      <div className="grid gap-3 sm:grid-cols-2">
                        {minimumAdvancePercentage < 100 ? (
                          <label className="flex cursor-pointer items-start gap-3 rounded-lg border p-4 border-[#16834A]">
                            <input type="radio" name="payment_choice" checked={paymentChoice === "ADVANCE"} onChange={() => setPaymentChoice("ADVANCE")} className="mt-1 accent-[#16834A]" />
                            <div>
                              <div className="text-sm font-semibold">{t("Pay Required Advance")}</div>
                              <div className="mt-1 text-lg font-bold text-[#16834A]">₹{paymentCalculation.minimumAdvanceAmount.toLocaleString("en-IN")}</div>
                              <div className="text-xs text-[#68736B]">{t("Remaining: ₹{{amount}}", { amount: paymentCalculation.remainingBalance.toLocaleString("en-IN") })}</div>
                            </div>
                          </label>
                        ) : null}
                        <label className="flex cursor-pointer items-start gap-3 rounded-lg border p-4 border-[#16834A]">
                          <input type="radio" name="payment_choice" checked={paymentChoice === "FULL"} onChange={() => setPaymentChoice("FULL")} className="mt-1 accent-[#16834A]" />
                          <div>
                            <div className="text-sm font-semibold">{t("Pay Full Amount")}</div>
                            <div className="mt-1 text-lg font-bold text-[#16834A]">₹{paymentCalculation.cartTotal.toLocaleString("en-IN")}</div>
                            <div className="text-xs text-[#68736B]">{t("Remaining: ₹0")}</div>
                          </div>
                        </label>
                      </div>
                    </div>
                  ) : null}
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {storeSettings.allowRazorpay ? (
                      <label
                        className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 transition-colors ${
                          selectedPaymentMethod === "RAZORPAY"
                            ? "border-[#16834A] bg-[#EAF6EE]/60 dark:border-[#34C776] dark:bg-[#1B3325]/60"
                            : "border-[#DDE6DF] bg-[#F8FAF8] hover:border-[#16834A]/50 dark:border-[#28382E] dark:bg-[#0F1612]"
                        }`}
                      >
                        <input
                          type="radio"
                          name="payment_method"
                          value="RAZORPAY"
                          checked={effectivePaymentMethod === "RAZORPAY"}
                          onChange={() => {
                            setSelectedPaymentMethod("RAZORPAY");
                            setIdempotencyKey(createIdempotencyKey());
                            setSubmitError(null);
                          }}
                          className="mt-1 h-4 w-4 accent-[#16834A]"
                        />
                        <div>
                          <div className="flex items-center gap-1.5 text-sm font-semibold text-[#202B24] dark:text-[#ECF2EE]">
                            <CreditCard className="h-4 w-4 text-[#16834A]" aria-hidden="true" />
                            {t("Pay Online (Razorpay)")}
                          </div>
                          <p className="mt-1 text-xs text-[#68736B] dark:text-[#A1B0A6]">
                            {t("UPI, NetBanking, corporate cards & instant invoice verification.")}
                          </p>
                        </div>
                      </label>
                    ) : null}

                    {storeSettings.allowCashOnDelivery && !advanceMandatory ? (
                      <label
                        className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 transition-colors ${
                          selectedPaymentMethod === "COD"
                            ? "border-[#16834A] bg-[#EAF6EE]/60 dark:border-[#34C776] dark:bg-[#1B3325]/60"
                            : "border-[#DDE6DF] bg-[#F8FAF8] hover:border-[#16834A]/50 dark:border-[#28382E] dark:bg-[#0F1612]"
                        }`}
                      >
                        <input
                          type="radio"
                          name="payment_method"
                          value="COD"
                          checked={effectivePaymentMethod === "COD"}
                          onChange={() => {
                            setSelectedPaymentMethod("COD");
                            setIdempotencyKey(createIdempotencyKey());
                            setSubmitError(null);
                          }}
                          className="mt-1 h-4 w-4 accent-[#16834A]"
                        />
                        <div>
                          <div className="flex items-center gap-1.5 text-sm font-semibold text-[#202B24] dark:text-[#ECF2EE]">
                            <Banknote className="h-4 w-4 text-[#16834A]" aria-hidden="true" />
                            {t("Cash on Delivery (COD)")}
                          </div>
                          <p className="mt-1 text-xs text-[#68736B] dark:text-[#A1B0A6]">
                            {t("Generate your invoice now and settle payment upon wholesale delivery.")}
                          </p>
                        </div>
                      </label>
                    ) : null}
                  </div>
                  </>
                )}
              </div>
            </div>

            <div className="space-y-4 lg:col-span-5">
              <OrderSummary items={items} totals={totals} />

              <div className="rounded-lg border border-[#CBE3D3] bg-[#EAF6EE]/70 p-4 text-xs leading-relaxed text-[#105C37] dark:border-[#28513A] dark:bg-[#1B3325]/60 dark:text-[#A7F3C4]">
                <div className="flex items-start gap-2">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{t(ORDER_CONFIG.disclaimerText)}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={
                  !totals.isMinimumMet ||
                  isSubmitting ||
                  !storeSettings.storeOpen ||
                  noPaymentMethodsEnabled
                }
                className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-md bg-[#16834A] px-6 py-3 text-base font-semibold text-white shadow-xs transition-colors hover:bg-[#105C37] disabled:cursor-not-allowed disabled:bg-zinc-400 dark:disabled:bg-zinc-700"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    {t(submittingLabel)}
                  </>
                ) : effectivePaymentMethod === "RAZORPAY" ? (
                  t("Proceed to Razorpay Payment")
                ) : (
                  t("Place Cash on Delivery Order")
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
