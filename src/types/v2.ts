export type ProductAvailability = "Available" | "Unavailable";

export interface CatalogProductV2 {
  id: string;
  name: string;
  tamilName: string | null;
  category: string;
  description: string;
  price: number;
  unit: string;
  availability: ProductAvailability;
  imageUrl: string;
  displayOrder: number;
  isVisible: boolean;
  updatedAt: string;
  minPrice: number | null;
  maxPrice: number | null;
  notes: string | null;
}

export interface CatalogDocumentV2 {
  schemaVersion: number;
  source: string;
  lastUpdated: string;
  totalProducts: number;
  availableCount: number;
  categories: string[];
  isSampleData: boolean;
  products: CatalogProductV2[];
}

export interface StoreSettings {
  schemaVersion: number;
  minimumOrderQuantityKg: number;
  currency: "INR";
  allowCashOnDelivery: boolean;
  allowRazorpay: boolean;
  businessProfile: {
    businessName: string;
    email: string;
    phone: string;
  };
  paymentSettings: {
    minimumAdvancePercentage: number;
    allowCashOnDelivery: boolean;
    allowRazorpay: boolean;
  };
  storeOpen: boolean;
  updatedAt: string;
}

export const DELIVERY_STATUSES = [
  "Order Received",
  "Order Confirmed",
  "Preparing Order",
  "Dispatched",
  "Out for Delivery",
  "Delivered",
  "Cancelled",
] as const;

export type DeliveryStatus = (typeof DELIVERY_STATUSES)[number];

export const PAYMENT_METHODS = ["COD", "RAZORPAY"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PAYMENT_STATUSES = [
  "Pending",
  "Paid",
  "Partially Paid – Advance Received",
  "Paid – Full Amount",
  "Failed",
  "Refunded",
  "COD Due",
] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export interface OrderCustomerDetails {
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
}

export interface OrderLineItem {
  product_id: string;
  product_name: string;
  category: string;
  quantity: number;
  unit: string;
  unit_price: number;
  line_total: number;
}

export interface OrderStatusHistoryEntry {
  status: DeliveryStatus;
  timestamp: string;
  updated_by: string;
  note: string | null;
}

export interface PaymentEventRecord {
  event_id: string;
  event_type: string;
  timestamp: string;
  status: PaymentStatus;
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  amount: number | null;
  note: string | null;
}

export interface OrderPaymentInfo {
  method: PaymentMethod;
  status: PaymentStatus;
  amount: number;
  amountPaid?: number;
  remainingBalance?: number;
  advancePercentage?: number;
  minimumAdvanceAmount?: number;
  currency: "INR";
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  razorpay_signature_verified: boolean;
  paid_at: string | null;
  failure_reason: string | null;
  events: PaymentEventRecord[];
}

export interface StoredOrderV2 {
  schemaVersion: number;
  invoice_number: string;
  order_id: string;
  idempotency_key: string;
  created_at: string;
  updated_at: string;
  status: DeliveryStatus;
  delivery_status: DeliveryStatus;
  status_history: OrderStatusHistoryEntry[];
  estimated_delivery_date: string | null;
  payment: OrderPaymentInfo;
  customer: OrderCustomerDetails;
  items: OrderLineItem[];
  total_quantity_kg: number;
  total_other_units: number;
  estimated_total: number;
  currency: "INR";
  minimum_order_kg: number;
  legacy_source?: boolean;
}

export interface PaymentReconciliationDocument {
  schemaVersion: number;
  updated_at: string;
  processed_event_ids: string[];
  events: Array<
    PaymentEventRecord & {
      invoice_number: string | null;
    }
  >;
}

export interface PublicOrderTrackingResult {
  invoice_number: string;
  created_at: string;
  total_quantity_kg: number;
  total_other_units: number;
  delivery_status: DeliveryStatus;
  payment_status: PaymentStatus;
  payment_method: PaymentMethod;
  estimated_delivery_date: string | null;
  status_history: Array<{
    status: DeliveryStatus;
    timestamp: string;
  }>;
}

export interface AdminDashboardStats {
  totalOrders: number;
  newOrders: number;
  pendingOrders: number;
  confirmedOrders: number;
  dispatchedOrders: number;
  deliveredOrders: number;
  cancelledOrders: number;
  totalOrderValue: number;
  todaysOrders: number;
}
