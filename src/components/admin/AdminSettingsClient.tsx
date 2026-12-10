"use client";

import { useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  CreditCard,
  Loader2,
  Scale,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { formatISTTimestamp } from "@/src/lib/prices";
import type { RazorpayPublicStatus } from "@/src/lib/server/razorpay";
import type { StoreSettings } from "@/src/types/v2";

interface AdminSettingsClientProps {
  initialSettings: StoreSettings;
  razorpayStatus: RazorpayPublicStatus;
}

export function AdminSettingsClient({
  initialSettings,
  razorpayStatus,
}: AdminSettingsClientProps) {
  const [settings, setSettings] = useState<StoreSettings>(initialSettings);
  const [minKgInput, setMinKgInput] = useState(
    String(initialSettings.minimumOrderQuantityKg)
  );
  const [storeOpen, setStoreOpen] = useState(initialSettings.storeOpen);
  const [allowCod, setAllowCod] = useState(initialSettings.allowCashOnDelivery);
  const [allowRazorpay, setAllowRazorpay] = useState(
    initialSettings.allowRazorpay
  );
  const [businessName, setBusinessName] = useState(
    initialSettings.businessProfile.businessName
  );
  const [businessEmail, setBusinessEmail] = useState(
    initialSettings.businessProfile.email
  );
  const [businessPhone, setBusinessPhone] = useState(
    initialSettings.businessProfile.phone
  );
  const [minimumAdvance, setMinimumAdvance] = useState(
    String(initialSettings.paymentSettings.minimumAdvancePercentage)
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSavedMsg(null);

    const minKg = Number(minKgInput);
    if (!Number.isInteger(minKg) || minKg < 1 || minKg > 10000) {
      setError(
        "Minimum Order Quantity (KG) must be a whole number between 1 and 10,000."
      );
      return;
    }
    const advance = Number(minimumAdvance);
    if (!Number.isInteger(advance) || advance < 0 || advance > 100) {
      setError("Minimum Advance Payment (%) must be a whole number from 0 to 100.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(businessEmail.trim())) {
      setError("Business email format is invalid.");
      return;
    }
    if (!/^[6-9]\d{9}$/.test(businessPhone.replace(/\D/g, ""))) {
      setError("Business phone must be a valid 10-digit Indian mobile number.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          minimumOrderQuantityKg: minKg,
          minimumAdvancePercentage: advance,
          businessProfile: {
            businessName: businessName.trim(),
            email: businessEmail.trim(),
            phone: businessPhone.replace(/\D/g, "").slice(-10),
          },
          storeOpen,
          allowCashOnDelivery: allowCod,
          allowRazorpay,
        }),
      });

      const data = (await res.json().catch(() => null)) as {
        settings?: StoreSettings;
        error?: string;
      } | null;

      if (!res.ok || !data?.settings) {
        setError(data?.error || "Unable to save store settings.");
        return;
      }

      setSettings(data.settings);
      setMinKgInput(String(data.settings.minimumOrderQuantityKg));
      setStoreOpen(data.settings.storeOpen);
      setAllowCod(data.settings.allowCashOnDelivery);
      setAllowRazorpay(data.settings.allowRazorpay);
      setBusinessName(data.settings.businessProfile.businessName);
      setBusinessEmail(data.settings.businessProfile.email);
      setBusinessPhone(data.settings.businessProfile.phone);
      setMinimumAdvance(
        String(data.settings.paymentSettings.minimumAdvancePercentage)
      );
      setSavedMsg(
        `Store settings saved (Minimum order: ${data.settings.minimumOrderQuantityKg} KG).`
      );
    } catch {
      setError("Network error while saving store settings.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      {savedMsg ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg border border-[#16834A]/40 bg-[#EAF6EE] px-4 py-3 text-sm text-[#105C37] dark:border-[#28513A] dark:bg-[#1B3325] dark:text-[#6EE7A0]"
        >
          <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{savedMsg}</span>
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="rounded-xl border border-[#DDE6DF] bg-white p-6 shadow-2xs dark:border-[#28382E] dark:bg-[#16201A]">
          <div className="flex items-center gap-2">
            <Scale className="h-5 w-5 text-[#16834A]" aria-hidden="true" />
            <h2 className="text-base font-bold text-[#202B24] dark:text-[#ECF2EE]">
              General Store &amp; Minimum Order Rules
            </h2>
          </div>
          <p className="mt-1 text-xs text-[#68736B] dark:text-[#A1B0A6]">
            Stored in Azure Blob Storage (settings/store-settings.json) and enforced
            on both storefront cart and server checkout validation.
          </p>

          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="min-order-kg"
                className="block text-sm font-medium text-[#202B24] dark:text-[#ECF2EE]"
              >
                Minimum Order Quantity (KG)
              </label>
              <input
                id="min-order-kg"
                type="number"
                min={1}
                max={10000}
                step={1}
                required
                value={minKgInput}
                onChange={(e) => setMinKgInput(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#CBD8CF] bg-white px-3 text-base font-semibold tabular-nums dark:border-[#2C3F33] dark:bg-[#0F1612]"
              />
              <p className="mt-1 text-xs text-[#68736B] dark:text-[#A1B0A6]">
                Default is 100 KG. Applies immediately to public cart and checkout.
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#202B24] dark:text-[#ECF2EE]">
                Currency
              </label>
              <input
                type="text"
                readOnly
                value={settings.currency}
                className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#DDE6DF] bg-[#F8FAF8] px-3 font-mono text-sm text-[#68736B] dark:border-[#28382E] dark:bg-[#0F1612]"
              />
            </div>
          </div>

          <div className="mt-5 border-t border-[#EDF2EE] pt-5 dark:border-[#243229]">
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={storeOpen}
                onChange={(e) => setStoreOpen(e.target.checked)}
                className="mt-1 h-4 w-4 accent-[#16834A]"
              />
              <div>
                <span className="text-sm font-semibold text-[#202B24] dark:text-[#ECF2EE]">
                  Store Open for Wholesale Orders
                </span>
                <p className="text-xs text-[#68736B] dark:text-[#A1B0A6]">
                  When unchecked, customers can still browse live rates, but new
                  cart additions and checkout submissions are temporarily paused.
                </p>
              </div>
            </label>
          </div>
        </div>

        <div className="rounded-xl border border-[#DDE6DF] bg-white p-6 shadow-2xs dark:border-[#28382E] dark:bg-[#16201A]">
          <h2 className="text-base font-bold text-[#202B24] dark:text-[#ECF2EE]">
            Business Contact Information
          </h2>
          <p className="mt-1 text-xs text-[#68736B] dark:text-[#A1B0A6]">
            These details are stored centrally and displayed across the public website.
          </p>
          <div className="mt-5 grid gap-5 sm:grid-cols-3">
            <label className="text-sm font-medium">
              Business Name
              <input value={businessName} onChange={(e) => setBusinessName(e.target.value)} required className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#CBD8CF] px-3 dark:border-[#2C3F33] dark:bg-[#0F1612]" />
            </label>
            <label className="text-sm font-medium">
              Business Email
              <input type="email" value={businessEmail} onChange={(e) => setBusinessEmail(e.target.value)} required className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#CBD8CF] px-3 dark:border-[#2C3F33] dark:bg-[#0F1612]" />
            </label>
            <label className="text-sm font-medium">
              Business Phone
              <input type="tel" value={businessPhone} onChange={(e) => setBusinessPhone(e.target.value)} required className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#CBD8CF] px-3 dark:border-[#2C3F33] dark:bg-[#0F1612]" />
            </label>
          </div>
        </div>

        <div className="rounded-xl border border-[#DDE6DF] bg-white p-6 shadow-2xs dark:border-[#28382E] dark:bg-[#16201A]">
          <div className="flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-[#16834A]" aria-hidden="true" />
            <h2 className="text-base font-bold text-[#202B24] dark:text-[#ECF2EE]">
              Payment Settings
            </h2>
          </div>
          <p className="mt-1 text-xs text-[#68736B] dark:text-[#A1B0A6]">
            Control which payment options customers can select at checkout. API keys
            and webhook secrets are never exposed to the browser.
          </p>

          <div className="mt-5 rounded-lg border border-[#CBE3D3] bg-[#F8FAF8] p-4 dark:border-[#28513A] dark:bg-[#0F1612]">
            <label htmlFor="minimum-advance" className="block text-sm font-semibold text-[#202B24] dark:text-[#ECF2EE]">
              Minimum Advance Payment (%)
            </label>
            <input
              id="minimum-advance"
              type="number"
              min={0}
              max={100}
              step={1}
              required
              value={minimumAdvance}
              onChange={(e) => setMinimumAdvance(e.target.value)}
              className="mt-1.5 min-h-[44px] w-32 rounded-md border border-[#CBD8CF] px-3 font-semibold tabular-nums dark:border-[#2C3F33] dark:bg-[#16201A]"
            />
            <p className="mt-1 text-xs text-[#68736B] dark:text-[#A1B0A6]">
              0 disables mandatory advance payment. 100 requires full payment. Applies to new orders only.
            </p>
          </div>

          <div className="mt-5 space-y-4">
            <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-[#DDE6DF] bg-[#F8FAF8] p-4 dark:border-[#28382E] dark:bg-[#0F1612]">
              <input
                type="checkbox"
                checked={allowCod}
                onChange={(e) => setAllowCod(e.target.checked)}
                className="mt-1 h-4 w-4 accent-[#16834A]"
              />
              <div>
                <span className="text-sm font-semibold text-[#202B24] dark:text-[#ECF2EE]">
                  Enable Cash on Delivery (COD)
                </span>
                <p className="text-xs text-[#68736B] dark:text-[#A1B0A6]">
                  Customers receive an invoice immediately with payment status marked
                  COD Due.
                </p>
              </div>
            </label>

            <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-[#DDE6DF] bg-[#F8FAF8] p-4 dark:border-[#28382E] dark:bg-[#0F1612]">
              <input
                type="checkbox"
                checked={allowRazorpay}
                onChange={(e) => setAllowRazorpay(e.target.checked)}
                className="mt-1 h-4 w-4 accent-[#16834A]"
              />
              <div>
                <span className="text-sm font-semibold text-[#202B24] dark:text-[#ECF2EE]">
                  Enable Online Payment via Razorpay
                </span>
                <p className="text-xs text-[#68736B] dark:text-[#A1B0A6]">
                  Uses server-created Razorpay Orders and server-side signature &amp;
                  webhook verification.
                </p>
              </div>
            </label>
          </div>

          <div className="mt-5 rounded-lg border border-[#CBE3D3] bg-[#EAF6EE]/60 p-4 dark:border-[#28513A] dark:bg-[#1B3325]/50">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#105C37] dark:text-[#6EE7A0]">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Server Payment Gateway Status (Read-Only)
            </div>
            <dl className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
              <div className="flex items-center justify-between rounded bg-white/80 px-3 py-2 dark:bg-[#0F1612]/80">
                <dt className="text-[#68736B] dark:text-[#A1B0A6]">Active Mode</dt>
                <dd className="font-mono font-bold uppercase text-[#105C37] dark:text-[#6EE7A0]">
                  {razorpayStatus.mode}
                </dd>
              </div>
              <div className="flex items-center justify-between rounded bg-white/80 px-3 py-2 dark:bg-[#0F1612]/80">
                <dt className="text-[#68736B] dark:text-[#A1B0A6]">
                  RAZORPAY_KEY_ID
                </dt>
                <dd className="inline-flex items-center gap-1 font-semibold">
                  {razorpayStatus.keyIdConfigured ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#16834A]" />
                      Configured
                    </>
                  ) : (
                    <>
                      <XCircle className="h-3.5 w-3.5 text-amber-600" />
                      Not set
                    </>
                  )}
                </dd>
              </div>
              <div className="flex items-center justify-between rounded bg-white/80 px-3 py-2 dark:bg-[#0F1612]/80">
                <dt className="text-[#68736B] dark:text-[#A1B0A6]">
                  RAZORPAY_KEY_SECRET
                </dt>
                <dd className="inline-flex items-center gap-1 font-semibold">
                  {razorpayStatus.keySecretConfigured ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#16834A]" />
                      Configured (Server)
                    </>
                  ) : (
                    <>
                      <XCircle className="h-3.5 w-3.5 text-amber-600" />
                      Not set
                    </>
                  )}
                </dd>
              </div>
              <div className="flex items-center justify-between rounded bg-white/80 px-3 py-2 dark:bg-[#0F1612]/80">
                <dt className="text-[#68736B] dark:text-[#A1B0A6]">
                  RAZORPAY_WEBHOOK_SECRET
                </dt>
                <dd className="inline-flex items-center gap-1 font-semibold">
                  {razorpayStatus.webhookSecretConfigured ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#16834A]" />
                      Configured (Server)
                    </>
                  ) : (
                    <>
                      <XCircle className="h-3.5 w-3.5 text-amber-600" />
                      Not set
                    </>
                  )}
                </dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-[#68736B] dark:text-[#A1B0A6]">
            Last updated: {formatISTTimestamp(settings.updatedAt)}
          </span>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[#16834A] px-6 text-sm font-semibold text-white hover:bg-[#105C37] disabled:opacity-60"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Saving Settings...
              </>
            ) : (
              "Save Store Settings"
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
