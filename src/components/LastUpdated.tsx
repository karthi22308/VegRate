"use client";

import { useSyncExternalStore } from "react";
import { AlertTriangle, CalendarClock, Info } from "lucide-react";
import { SITE_CONFIG } from "@/src/config/site";
import { useLanguage } from "@/src/context/LanguageContext";
import { formatISTTimestamp, getStalenessStatus } from "@/src/lib/prices";

interface LastUpdatedProps {
  lastUpdated: string;
  totalProducts: number;
  availableCount: number;
  isSampleData: boolean;
}

function subscribeToMinute(onStoreChange: () => void): () => void {
  const intervalId = window.setInterval(onStoreChange, 60_000);
  return () => window.clearInterval(intervalId);
}

function getClientMinuteMs(): number {
  return Math.floor(Date.now() / 60_000) * 60_000;
}

function getServerMinuteMs(): number | null {
  return null;
}

export function LastUpdated({
  lastUpdated,
  totalProducts,
  availableCount,
  isSampleData,
}: LastUpdatedProps) {
  const { t } = useLanguage();
  const clientNowMs = useSyncExternalStore(
    subscribeToMinute,
    getClientMinuteMs,
    getServerMinuteMs
  );

  const staleness =
    clientNowMs !== null
      ? getStalenessStatus(
          lastUpdated,
          SITE_CONFIG.stalenessThresholdHours,
          clientNowMs
        )
      : null;

  const formattedTime = formatISTTimestamp(lastUpdated);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DDE6DF] bg-white px-4 py-3 text-sm dark:border-[#28382E] dark:bg-[#16201A]">
        <div className="flex items-center gap-2.5 text-[#202B24] dark:text-[#ECF2EE]">
          <CalendarClock
            className="h-4 w-4 shrink-0 text-[#16834A] dark:text-[#34C776]"
            aria-hidden="true"
          />
          <span>
            <span className="font-medium text-[#68736B] dark:text-[#A1B0A6]">
              {t("Last updated:")}{" "}
            </span>
            <time
              dateTime={lastUpdated}
              className="font-semibold text-[#202B24] dark:text-[#ECF2EE]"
            >
              {formattedTime}
            </time>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-[#68736B] dark:text-[#A1B0A6]">
          <span className="rounded-md bg-[#EAF6EE] px-2.5 py-1 text-[#105C37] dark:bg-[#1B3325] dark:text-[#6EE7A0]">
            {t("{{available}} of {{total}} items available", {
              available: availableCount,
              total: totalProducts,
            })}
          </span>
          <span>{t("Currency: Indian Rupee (₹)")}</span>
        </div>
      </div>

      {staleness?.isOutdated ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200"
        >
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400"
            aria-hidden="true"
          />
          <div>
            <span className="font-semibold">{t("Price update notice:")}</span>{" "}
            {staleness.hoursOld !== null
              ? t("These wholesale rates were last updated roughly {{hours}} hours ago.", { hours: staleness.hoursOld })
              : t("The latest update timestamp could not be verified.")}{" "}
            {t("Verify current rates directly before making bulk commitments.")}
          </div>
        </div>
      ) : null}

      {isSampleData ? (
        <div
          role="note"
          className="flex items-start gap-2.5 rounded-xl border border-[#CBE3D3] bg-[#EAF6EE]/70 px-4 py-3 text-sm text-[#105C37] dark:border-[#28513A] dark:bg-[#1B3325]/70 dark:text-[#A7F3C4]"
        >
          <Info
            className="mt-0.5 h-4 w-4 shrink-0 text-[#16834A] dark:text-[#34C776]"
            aria-hidden="true"
          />
          <div>
            <span className="font-semibold">{t("Initial Seed Catalogue Active:")}</span>{" "}
            {t("Update wholesale prices, availability, and product images from iFresh Admin Dashboard to publish live rates.")}
          </div>
        </div>
      ) : null}
    </div>
  );
}
