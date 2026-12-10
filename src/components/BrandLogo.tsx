"use client";

import Link from "next/link";
import Image from "next/image";
import { useLanguage } from "@/src/context/LanguageContext";

interface BrandLogoProps {
  href?: string;
  size?: "header" | "footer" | "compact";
}

const logoSizes = {
  header: "w-[132px] sm:w-[176px] max-[350px]:w-[108px]",
  footer: "w-[146px] sm:w-[176px]",
  compact: "w-[150px]",
} as const;

export function BrandLogo({ href = "/", size = "compact" }: BrandLogoProps) {
  const { t } = useLanguage();

  return (
    <Link
      href={href}
      className="inline-flex shrink-0 items-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16834A]"
      aria-label={t("iFresh home")}
    >
      <Image
        src="/images/ifresh-logo-transparent.png"
        alt="iFresh"
        width={2097}
        height={737}
        sizes={size === "header" ? "(max-width: 350px) 108px, (max-width: 639px) 132px, 176px" : size === "footer" ? "(max-width: 639px) 146px, 176px" : "150px"}
        className={`block h-auto max-w-full shrink-0 object-contain object-center ${logoSizes[size]}`}
        priority={size === "header"}
      />
    </Link>
  );
}
