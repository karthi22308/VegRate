import type { ProductAvailability } from "./prices";
import type { DeliveryStatus, PaymentMethod, PaymentStatus } from "./v2";

export interface CartItem {
  productId: string;
  name: string;
  tamilName?: string | null;
  category: string;
  unit: string;
  unitPrice: number;
  imageUrl?: string;
  availability: ProductAvailability;
  quantity: number;
}

export interface CartTotals {
  distinctItems: number;
  totalWeightKg: number;
  totalNonKgUnits: number;
  estimatedTotal: number;
  minimumOrderKg: number;
  remainingKg: number;
  isMinimumMet: boolean;
  progressPercent: number;
}

export interface CustomerDetails {
  name: string;
  businessName: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  district: string;
  pincode: string;
  gstNumber: string;
  preferredDeliveryDate: string;
  additionalInstructions: string;
}

export interface OrderSubmissionItem {
  product_id: string;
  product_name: string;
  category: string;
  quantity: number;
  unit: string;
  unit_price: number;
  line_total: number;
}

export interface ConfirmedOrderResponse {
  invoice_number?: string;
  order_id: string;
  created_at: string;
  status: DeliveryStatus | string;
  delivery_status?: DeliveryStatus;
  payment?: {
    method: PaymentMethod;
    status: PaymentStatus;
    amount: number;
    currency: string;
    razorpay_order_id?: string | null;
    razorpay_payment_id?: string | null;
  };
  customer: {
    name: string;
    business_name: string;
    phone: string;
    email: string;
    address: string;
    city: string;
    district: string;
    pincode: string;
    gst_number: string | null;
    preferred_delivery_date: string | null;
    additional_instructions: string | null;
  };
  items: OrderSubmissionItem[];
  total_quantity_kg: number;
  total_other_units: number;
  estimated_total: number;
  currency: string;
  minimum_order_kg: number;
  message: string;
}
