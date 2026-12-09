import type { Metadata } from "next";
import { CheckoutForm } from "@/src/components/CheckoutForm";

export const metadata: Metadata = {
  title: "Wholesale Checkout",
  description:
    "Submit your wholesale vegetable order request with business contact and delivery details.",
};

export default function CheckoutRoutePage() {
  return <CheckoutForm />;
}
