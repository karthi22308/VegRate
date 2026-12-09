"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
  ShoppingBag,
  X,
} from "lucide-react";
import { BrandLogo } from "../BrandLogo";
import { ThemeToggle } from "../ThemeToggle";

interface AdminShellProps {
  adminEmail: string;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

const ADMIN_NAV = [
  { label: "Dashboard", href: "/admin", icon: LayoutDashboard },
  { label: "Products", href: "/admin/products", icon: Package },
  { label: "Orders", href: "/admin/orders", icon: ShoppingBag },
  { label: "Store Settings", href: "/admin/settings", icon: Settings },
];

export function AdminShell({
  adminEmail,
  title,
  subtitle,
  children,
}: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/admin/logout", { method: "POST" });
    } finally {
      router.push("/admin");
      router.refresh();
    }
  };

  const isNavActive = (href: string) => {
    if (href === "/admin") return pathname === "/admin";
    return pathname === href || pathname?.startsWith(`${href}/`);
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white px-4 py-5 dark:bg-[#16201A]">
      <div>
        <div className="px-2">
          <BrandLogo href="/admin" />
          <p className="mt-2 inline-flex items-center rounded bg-[#EAF6EE] px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#105C37] dark:bg-[#1B3325] dark:text-[#6EE7A0]">
            Wholesale Admin Portal
          </p>
        </div>

        <nav className="mt-6 space-y-1" aria-label="Admin navigation">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            const active = isNavActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`flex min-h-[42px] items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-[#16834A] text-white shadow-xs"
                    : "text-[#202B24] hover:bg-[#EAF6EE] hover:text-[#105C37] dark:text-[#ECF2EE] dark:hover:bg-[#1D2A22] dark:hover:text-[#6EE7A0]"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3 border-t border-[#DDE6DF] pt-4 dark:border-[#28382E]">
        <div className="rounded-lg border border-[#DDE6DF] bg-[#F8FAF8] px-3 py-2.5 dark:border-[#28382E] dark:bg-[#0F1612]">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#68736B] dark:text-[#A1B0A6]">
            Signed in as
          </p>
          <p className="mt-0.5 truncate font-mono text-xs font-medium text-[#202B24] dark:text-[#ECF2EE]">
            {adminEmail}
          </p>
        </div>

        <Link
          href="/"
          className="flex min-h-[40px] items-center justify-between rounded-lg border border-[#DDE6DF] px-3 text-xs font-semibold text-[#202B24] transition-colors hover:bg-[#EAF6EE] hover:text-[#105C37] dark:border-[#28382E] dark:text-[#ECF2EE] dark:hover:bg-[#1D2A22]"
        >
          <span>View Public Storefront</span>
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="flex min-h-[40px] w-full items-center gap-2.5 rounded-lg border border-red-200 bg-red-50/70 px-3 text-sm font-semibold text-red-800 transition-colors hover:bg-red-100 disabled:opacity-60 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300 dark:hover:bg-red-950/60"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          {loggingOut ? "Signing out..." : "Logout"}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F8FAF8] dark:bg-[#0F1612]">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-[#DDE6DF] lg:block dark:border-[#28382E]">
        <div className="sticky top-0 h-screen overflow-y-auto">
          {sidebarContent}
        </div>
      </aside>

      {/* Mobile sidebar drawer */}
      {sidebarOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 border-r border-[#DDE6DF] bg-white dark:border-[#28382E] dark:bg-[#16201A]">
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close admin sidebar"
              className="absolute right-3 top-4 rounded-md p-1.5 text-[#68736B] hover:bg-[#EAF6EE]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-[#DDE6DF] bg-white/95 px-4 py-3.5 backdrop-blur-sm sm:px-6 lg:px-8 dark:border-[#28382E] dark:bg-[#16201A]/95">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#DDE6DF] bg-white text-[#202B24] lg:hidden dark:border-[#28382E] dark:bg-[#0F1612] dark:text-[#ECF2EE]"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-[#202B24] sm:text-xl dark:text-[#ECF2EE]">
                {title}
              </h1>
              {subtitle ? (
                <p className="text-xs text-[#68736B] dark:text-[#A1B0A6]">
                  {subtitle}
                </p>
              ) : null}
            </div>
          </div>

          <ThemeToggle />
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
