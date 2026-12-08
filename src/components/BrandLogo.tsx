import Link from "next/link";

interface BrandLogoProps {
  href?: string;
  showSubtext?: boolean;
}

export function BrandLogo({ href = "/", showSubtext = false }: BrandLogoProps) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16834A]"
      aria-label="VegRate home"
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#16834A] shadow-xs">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M19.5 4.5C13.2 4.5 8.6 7.4 6.6 12.2C5.8 14.1 5.5 16.4 5.5 19.5C8.6 19.5 10.9 19.2 12.8 18.4C17.6 16.4 20.5 11.8 20.5 5.5C20.5 4.9 20.1 4.5 19.5 4.5Z"
            fill="#EAF6EE"
          />
          <path
            d="M7 18C9.6 14.6 13 11.4 17.2 8.8"
            stroke="#105C37"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </span>
      <span className="flex flex-col leading-none">
        <span className="text-xl font-bold tracking-tight text-[#202B24] dark:text-[#ECF2EE]">
          Veg<span className="text-[#16834A] dark:text-[#34C776]">Rate</span>
        </span>
        {showSubtext ? (
          <span className="mt-0.5 text-[11px] font-medium tracking-wide text-[#68736B] dark:text-[#A1B0A6]">
            Tamil Nadu Wholesale Rates
          </span>
        ) : null}
      </span>
    </Link>
  );
}
