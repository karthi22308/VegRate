import type { Metadata } from "next";
import { CartPage } from "@/src/components/CartPage";

export const metadata: Metadata = {
  title: "Shopping Cart",
  description:
    "Review your wholesale vegetable quantities and meet the 100 KG minimum order requirement before checkout.",
};

export default function CartRoutePage() {
  return <CartPage />;
}
