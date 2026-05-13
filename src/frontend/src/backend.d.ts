import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface UpdateProductRequest {
    id: bigint;
    name: string;
    description: string;
    isActive: boolean;
    stock: bigint;
    imageUrl: string;
    category: string;
    price: bigint;
}
export interface CreateProductRequest {
    name: string;
    description: string;
    stock: bigint;
    imageUrl: string;
    category: string;
    price: bigint;
}
export interface ProductsPage {
    total: bigint;
    page: bigint;
    pageSize: bigint;
    items: Array<Product>;
}
export interface OrderItem {
    productId: bigint;
    productName: string;
    quantity: bigint;
    price: bigint;
}
export interface CartItemWithProduct {
    productId: bigint;
    addedAt: bigint;
    quantity: bigint;
    product?: Product;
}
export interface Order {
    id: bigint;
    status: OrderStatus;
    total: bigint;
    userId: Principal;
    createdAt: bigint;
    updatedAt: bigint;
    items: Array<OrderItem>;
}
export interface Product {
    id: bigint;
    name: string;
    createdAt: bigint;
    description: string;
    isActive: boolean;
    stock: bigint;
    imageUrl: string;
    category: string;
    price: bigint;
}
export interface UserProfile {
    principal: Principal;
    name: string;
    email: string;
    memberSince: bigint;
    totalPurchases: bigint;
    creditScore: bigint;
    availableCredit: bigint;
}
export type CreditFactorImpact = "positive" | "negative" | "neutral";
export interface CreditInsightFactor {
    name: string;
    impact: CreditFactorImpact;
    detail: string;
}
export interface CreditInsightsSummary {
    orderCount: number;
    lifetimeSpend: number;
    avgOrderValue: number;
    creditScore: number;
    availableCredit: number;
    totalPurchases: number;
    utilizationApproxPct: number;
    memberMonths: number;
    riskBand: string;
}
export interface CreditTimelinePoint {
    at: number;
    creditScore: number;
    availableCredit: number;
    totalPurchases: number;
    reason: string;
    orderId: number | null;
}
export interface CreditInsights {
    summary: CreditInsightsSummary;
    factors: Array<CreditInsightFactor>;
    recommendations: Array<string>;
    timeline: Array<CreditTimelinePoint>;
}
export enum OrderStatus {
    shipped = "shipped",
    cancelled = "cancelled",
    pending = "pending",
    delivered = "delivered",
    processing = "processing",
    paid = "paid"
}
export interface backendInterface {
    addToCart(productId: bigint, quantity: bigint): Promise<void>;
    clearCart(): Promise<void>;
    createOrder(couponCode: string | null): Promise<Order | null>;
    createProduct(req: CreateProductRequest): Promise<Product>;
    deleteProduct(id: bigint): Promise<boolean>;
    getAllOrders(): Promise<Array<Order>>;
    getCart(): Promise<Array<CartItemWithProduct>>;
    getOrder(orderId: bigint): Promise<Order | null>;
    getOrders(): Promise<Array<Order>>;
    getProduct(id: bigint): Promise<Product | null>;
    getProducts(page: bigint, pageSize: bigint): Promise<ProductsPage>;
    getProductsByCategory(category: string): Promise<Array<Product>>;
    getUserProfile(): Promise<UserProfile>;
    getCreditInsights(): Promise<CreditInsights>;
    isAdmin(): Promise<boolean>;
    removeFromCart(productId: bigint): Promise<void>;
    searchProducts(searchQuery: string): Promise<Array<Product>>;
    triggerAdminSetup(): Promise<boolean>;
    updateCartQuantity(productId: bigint, quantity: bigint): Promise<void>;
    updateOrderStatus(orderId: bigint, status: OrderStatus): Promise<Order | null>;
    updateProduct(req: UpdateProductRequest): Promise<Product | null>;
    updateUserProfile(name: string, email: string): Promise<UserProfile | null>;
}
