export interface User {
  id: string;
  email: string;
  username: string;
  created_at: string;
  updated_at: string;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  total_stock: number;
  available_stock: number;
  created_at: string;
  updated_at: string;
}

export interface FlashSale {
  id: string;
  product_id: string;
  start_time: string;
  end_time: string;
  max_items_per_user: number;
  status: "upcoming" | "active" | "ended";
  created_at: string;
  updated_at: string;
}

export interface Purchase {
  id: string;
  user_id: string;
  product_id: string;
  flash_sale_id: string;
  purchase_time: string;
  price: number;
  status: "pending" | "completed" | "failed" | "refunded";
}

export interface SaleStatus {
  status: "upcoming" | "active" | "ended";
  timeRemaining?: number;
  itemsRemaining?: number;
  startTime?: string;
  endTime?: string;
}

export interface PurchaseAttempt {
  userId: string;
  saleId: string;
}

export interface PurchaseResult {
  success: boolean;
  message: string;
  purchaseId?: string;
  reason?:
    | "sale_not_active"
    | "already_purchased"
    | "out_of_stock"
    | "user_not_found"
    | "error";
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export interface CreateUserRequest {
  email: string;
  username: string;
}

export interface PurchaseRequest {
  userId: string;
  saleId: string;
}

export interface CountdownTime {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}
