export interface OrderCustomerRecord {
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

export interface OrderItemRecord {
  product_id: string;
  product_name: string;
  category: string;
  quantity: number;
  unit: string;
  unit_price: number;
  line_total: number;
}

export interface StoredOrderRecord {
  order_id: string;
  idempotency_key: string;
  created_at: string;
  status: "Pending Confirmation";
  customer: OrderCustomerRecord;
  items: OrderItemRecord[];
  total_quantity_kg: number;
  total_other_units: number;
  estimated_total: number;
  currency: "INR";
  minimum_order_kg: number;
}

export interface ActiveOrdersDocument {
  schemaVersion: number;
  updated_at: string;
  orders: StoredOrderRecord[];
}
