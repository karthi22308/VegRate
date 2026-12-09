import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { CartDrawer } from "@/src/components/CartDrawer";
import { Footer } from "@/src/components/Footer";
import { Header } from "@/src/components/Header";
import { SITE_CONFIG } from "@/src/config/site";
import { CartProvider } from "@/src/context/CartContext";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_CONFIG.siteUrl),
  title: {
    default: "VegRate – Wholesale Vegetable Ordering Portal | Tamil Nadu",
    template: "%s | VegRate",
  },
  description: SITE_CONFIG.description,
  keywords: [
    "VegRate",
    "Tamil Nadu wholesale vegetable supplier",
    "bulk vegetable order Tamil Nadu",
    "hotel wholesale vegetable rates",
    "restaurant vegetable supply",
    "commercial kitchen produce wholesale",
  ],
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: "/",
    siteName: SITE_CONFIG.name,
    title: "VegRate – Fresh Vegetables. Wholesale Prices. Reliable Supply.",
    description: SITE_CONFIG.description,
  },
  twitter: {
    card: "summary_large_image",
    title: "VegRate – Tamil Nadu Wholesale Vegetable Ordering",
    description: SITE_CONFIG.description,
  },
  robots: {
    index: true,
    follow: true,
  },
};

const THEME_INIT_SCRIPT = `
(function () {
  try {
    var stored = localStorage.getItem("vegrate-theme");
    var prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    if (stored === "dark" || (!stored && prefersDark)) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col bg-[#F8FAF8] text-[#202B24] transition-colors dark:bg-[#0F1612] dark:text-[#ECF2EE]">
        <CartProvider>
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-[#16834A] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:shadow-md"
          >
            Skip to main content
          </a>
          <Header />
          <main id="main-content" className="flex-1">
            {children}
          </main>
          <Footer />
          <CartDrawer />
        </CartProvider>
      </body>
    </html>
  );
}
