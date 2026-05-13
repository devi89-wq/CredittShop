// Re-export backend types for convenience
export type {
  Product,
  CartItemWithProduct,
  Order,
  OrderItem,
  UserProfile,
  ProductsPage,
  CreateProductRequest,
  UpdateProductRequest,
} from "./backend";

export { OrderStatus } from "./backend";

// CartItem type (not directly in backend, represents a bare cart entry)
export interface CartItem {
  productId: bigint;
  quantity: bigint;
  addedAt: bigint;
}

// Helper types for UI
export type OrderStatusLabel =
  | "pending"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";
