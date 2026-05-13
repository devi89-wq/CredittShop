import type { Principal } from "@icp-sdk/core/principal";
import { AUTH_STORAGE, getStoredAuthToken } from "@/lib/creditshop-auth";

export class ExternalBlob {
  _blob?: Uint8Array<ArrayBuffer> | null;
  directURL: string;
  onProgress?: (percentage: number) => void = undefined;

  private constructor(directURL: string, blob: Uint8Array<ArrayBuffer> | null) {
    if (blob) this._blob = blob;
    this.directURL = directURL;
  }

  static fromURL(url: string): ExternalBlob {
    return new ExternalBlob(url, null);
  }

  static fromBytes(blob: Uint8Array<ArrayBuffer>): ExternalBlob {
    const url = URL.createObjectURL(new Blob([new Uint8Array(blob)], { type: "application/octet-stream" }));
    return new ExternalBlob(url, blob);
  }

  async getBytes(): Promise<Uint8Array<ArrayBuffer>> {
    if (this._blob) return this._blob;
    const response = await fetch(this.directURL);
    const blob = await response.blob();
    this._blob = new Uint8Array(await blob.arrayBuffer());
    return this._blob;
  }

  getDirectURL(): string {
    return this.directURL;
  }

  withUploadProgress(onProgress: (percentage: number) => void): ExternalBlob {
    this.onProgress = onProgress;
    return this;
  }
}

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
  items: Product[];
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
  items: OrderItem[];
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
  creditLimit: bigint;
  currentBalance: bigint;
  onTimePayments: bigint;
  latePayments: bigint;
}

export enum OrderStatus {
  shipped = "shipped",
  cancelled = "cancelled",
  pending = "pending",
  delivered = "delivered",
  processing = "processing",
  paid = "paid",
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
  factors: CreditInsightFactor[];
  recommendations: string[];
  timeline: CreditTimelinePoint[];
}

export interface backendInterface {
  addToCart(productId: bigint, quantity: bigint): Promise<void>;
  clearCart(): Promise<void>;
  createOrder(couponCode: string | null): Promise<Order | null>;
  createProduct(req: CreateProductRequest): Promise<Product>;
  deleteProduct(id: bigint): Promise<boolean>;
  getAllOrders(): Promise<Order[]>;
  getCart(): Promise<CartItemWithProduct[]>;
  getOrder(orderId: bigint): Promise<Order | null>;
  getOrders(): Promise<Order[]>;
  getProduct(id: bigint): Promise<Product | null>;
  getProducts(page: bigint, pageSize: bigint): Promise<ProductsPage>;
  getProductsByCategory(category: string): Promise<Product[]>;
  getUserProfile(): Promise<UserProfile>;
  getCreditInsights(): Promise<CreditInsights>;
  isAdmin(): Promise<boolean>;
  removeFromCart(productId: bigint): Promise<void>;
  searchProducts(searchQuery: string): Promise<Product[]>;
  triggerAdminSetup(): Promise<boolean>;
  updateCartQuantity(productId: bigint, quantity: bigint): Promise<void>;
  updateOrderStatus(orderId: bigint, status: OrderStatus): Promise<Order | null>;
  updateProduct(req: UpdateProductRequest): Promise<Product | null>;
  updateUserProfile(name: string, email: string): Promise<UserProfile | null>;
  payCreditBalance(amount: bigint): Promise<UserProfile>;
}

type JsonRecord = Record<string, unknown>;

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? "/api";

function getUserKey(): string {
  const existing = localStorage.getItem(AUTH_STORAGE.userKey);
  if (existing) return existing;
  const generated =
    globalThis.crypto?.randomUUID?.() ??
    `local-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  localStorage.setItem(AUTH_STORAGE.userKey, generated);
  return generated;
}

function principalFromText(value: string): Principal {
  return {
    toText: () => value,
    toString: () => value,
  } as Principal;
}

function toNumber(value: bigint): number {
  return Number(value);
}

function toProduct(value: JsonRecord): Product {
  return {
    id: BigInt(value.id as number | string),
    name: String(value.name ?? ""),
    createdAt: BigInt(value.createdAt as number | string),
    description: String(value.description ?? ""),
    isActive: Boolean(value.isActive),
    stock: BigInt(value.stock as number | string),
    imageUrl: String(value.imageUrl ?? ""),
    category: String(value.category ?? ""),
    price: BigInt(value.price as number | string),
  };
}

function toOrder(value: JsonRecord): Order {
  return {
    id: BigInt(value.id as number | string),
    status: String(value.status) as OrderStatus,
    total: BigInt(value.total as number | string),
    userId: principalFromText(String(value.userId ?? getUserKey())),
    createdAt: BigInt(value.createdAt as number | string),
    updatedAt: BigInt(value.updatedAt as number | string),
    items: ((value.items as JsonRecord[] | undefined) ?? []).map((item) => ({
      productId: BigInt(item.productId as number | string),
      productName: String(item.productName ?? ""),
      quantity: BigInt(item.quantity as number | string),
      price: BigInt(item.price as number | string),
    })),
  };
}

function toProfile(value: JsonRecord): UserProfile {
  return {
    principal: principalFromText(String(value.principal ?? getUserKey())),
    name: String(value.name ?? ""),
    email: String(value.email ?? ""),
    memberSince: BigInt(value.memberSince as number | string),
    totalPurchases: BigInt(value.totalPurchases as number | string),
    creditScore: BigInt(value.creditScore as number | string),
    availableCredit: BigInt(value.availableCredit as number | string),
    creditLimit: BigInt(value.creditLimit as number | string),
    currentBalance: BigInt(value.currentBalance as number | string),
    onTimePayments: BigInt(value.onTimePayments as number | string),
    latePayments: BigInt(value.latePayments as number | string),
  };
}

function toCreditInsights(value: JsonRecord): CreditInsights {
  const summary = value.summary as JsonRecord;
  const factors = (value.factors as JsonRecord[] | undefined) ?? [];
  const timeline = (value.timeline as JsonRecord[] | undefined) ?? [];
  const recommendations = (value.recommendations as string[] | undefined) ?? [];

  return {
    summary: {
      orderCount: Number(summary.orderCount ?? 0),
      lifetimeSpend: Number(summary.lifetimeSpend ?? 0),
      avgOrderValue: Number(summary.avgOrderValue ?? 0),
      creditScore: Number(summary.creditScore ?? 0),
      availableCredit: Number(summary.availableCredit ?? 0),
      totalPurchases: Number(summary.totalPurchases ?? 0),
      utilizationApproxPct: Number(summary.utilizationApproxPct ?? 0),
      memberMonths: Number(summary.memberMonths ?? 0),
      riskBand: String(summary.riskBand ?? "medium"),
    },
    factors: factors.map((f) => ({
      name: String(f.name ?? ""),
      impact: (String(f.impact ?? "neutral") as CreditFactorImpact) || "neutral",
      detail: String(f.detail ?? ""),
    })),
    recommendations,
    timeline: timeline.map((t) => ({
      at: Number(t.at ?? 0),
      creditScore: Number(t.creditScore ?? 0),
      availableCredit: Number(t.availableCredit ?? 0),
      totalPurchases: Number(t.totalPurchases ?? 0),
      reason: String(t.reason ?? ""),
      orderId: t.orderId === null || t.orderId === undefined ? null : Number(t.orderId),
    })),
  };
}

function productRequestBody(req: CreateProductRequest | UpdateProductRequest): JsonRecord {
  return {
    name: req.name,
    description: req.description,
    stock: toNumber(req.stock),
    imageUrl: req.imageUrl,
    category: req.category,
    price: toNumber(req.price),
    ...("isActive" in req ? { isActive: req.isActive } : {}),
  };
}

export class Backend implements backendInterface {
  private async request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const token = getStoredAuthToken();
    const response = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        "X-CreditShop-User": getUserKey(),
        ...(init.headers ?? {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });

    if (!response.ok) {
      const message = await response.text();
      throw new Error(message || `CreditShop API request failed: ${response.status}`);
    }

    if (response.status === 204) return undefined as T;
    return (await response.json()) as T;
  }

  async addToCart(productId: bigint, quantity: bigint): Promise<void> {
    await this.request<null>("/cart", {
      method: "POST",
      body: JSON.stringify({ productId: toNumber(productId), quantity: toNumber(quantity) }),
    });
  }

  async clearCart(): Promise<void> {
    await this.request<null>("/cart", { method: "DELETE" });
  }

  async createOrder(couponCode: string | null): Promise<Order | null> {
    const order = await this.request<JsonRecord | null>("/orders", {
      method: "POST",
      body: JSON.stringify({ couponCode }),
    });
    return order ? toOrder(order) : null;
  }

  async createProduct(req: CreateProductRequest): Promise<Product> {
    const product = await this.request<JsonRecord>("/products", {
      method: "POST",
      body: JSON.stringify(productRequestBody(req)),
    });
    return toProduct(product);
  }

  async deleteProduct(id: bigint): Promise<boolean> {
    return this.request<boolean>(`/products/${id.toString()}`, { method: "DELETE" });
  }

  async getAllOrders(): Promise<Order[]> {
    const orders = await this.request<JsonRecord[]>("/orders/all");
    return orders.map(toOrder);
  }

  async getCart(): Promise<CartItemWithProduct[]> {
    const cart = await this.request<JsonRecord[]>("/cart");
    return cart.map((item) => ({
      productId: BigInt(item.productId as number | string),
      addedAt: BigInt(item.addedAt as number | string),
      quantity: BigInt(item.quantity as number | string),
      product: item.product ? toProduct(item.product as JsonRecord) : undefined,
    }));
  }

  async getOrder(orderId: bigint): Promise<Order | null> {
    const order = await this.request<JsonRecord | null>(`/orders/${orderId.toString()}`);
    return order ? toOrder(order) : null;
  }

  async getOrders(): Promise<Order[]> {
    const orders = await this.request<JsonRecord[]>("/orders");
    return orders.map(toOrder);
  }

  async getProduct(id: bigint): Promise<Product | null> {
    const product = await this.request<JsonRecord | null>(`/products/${id.toString()}`);
    return product ? toProduct(product) : null;
  }

  async getProducts(page: bigint, pageSize: bigint): Promise<ProductsPage> {
    const data = await this.request<JsonRecord>(
      `/products?page=${page.toString()}&pageSize=${pageSize.toString()}`,
    );
    return {
      total: BigInt(data.total as number | string),
      page: BigInt(data.page as number | string),
      pageSize: BigInt(data.pageSize as number | string),
      items: ((data.items as JsonRecord[] | undefined) ?? []).map(toProduct),
    };
  }

  async getProductsByCategory(category: string): Promise<Product[]> {
    const products = await this.request<JsonRecord[]>(`/products/category/${encodeURIComponent(category)}`);
    return products.map(toProduct);
  }

  async getUserProfile(): Promise<UserProfile> {
    return toProfile(await this.request<JsonRecord>("/profile"));
  }

  async getCreditInsights(): Promise<CreditInsights> {
    return toCreditInsights(await this.request<JsonRecord>("/credit/insights"));
  }

  async isAdmin(): Promise<boolean> {
    return this.request<boolean>("/admin/is-admin");
  }

  async removeFromCart(productId: bigint): Promise<void> {
    await this.request<null>(`/cart/${productId.toString()}`, { method: "DELETE" });
  }

  async searchProducts(searchQuery: string): Promise<Product[]> {
    const products = await this.request<JsonRecord[]>(`/products/search?q=${encodeURIComponent(searchQuery)}`);
    return products.map(toProduct);
  }

  async triggerAdminSetup(): Promise<boolean> {
    return this.request<boolean>("/admin/setup", { method: "POST", body: JSON.stringify({}) });
  }

  async updateCartQuantity(productId: bigint, quantity: bigint): Promise<void> {
    await this.request<null>(`/cart/${productId.toString()}`, {
      method: "PUT",
      body: JSON.stringify({ quantity: toNumber(quantity) }),
    });
  }

  async updateOrderStatus(orderId: bigint, status: OrderStatus): Promise<Order | null> {
    const order = await this.request<JsonRecord | null>(`/orders/${orderId.toString()}/status`, {
      method: "PUT",
      body: JSON.stringify({ status }),
    });
    return order ? toOrder(order) : null;
  }

  async updateProduct(req: UpdateProductRequest): Promise<Product | null> {
    const product = await this.request<JsonRecord | null>(`/products/${req.id.toString()}`, {
      method: "PUT",
      body: JSON.stringify(productRequestBody(req)),
    });
    return product ? toProduct(product) : null;
  }

  async updateUserProfile(name: string, email: string): Promise<UserProfile | null> {
    const profile = await this.request<JsonRecord | null>("/profile", {
      method: "PUT",
      body: JSON.stringify({ name, email }),
    });
    return profile ? toProfile(profile) : null;
  }

  async payCreditBalance(amount: bigint): Promise<UserProfile> {
    const profile = await this.request<JsonRecord>("/credit/pay", {
      method: "POST",
      body: JSON.stringify({ amount: toNumber(amount) }),
    });
    return toProfile(profile);
  }
}

export interface CreateActorOptions {
  processError?: (error: unknown) => never;
}

export function createActor(
  _canisterId?: string,
  _uploadFile?: (file: ExternalBlob) => Promise<Uint8Array>,
  _downloadFile?: (file: Uint8Array) => Promise<ExternalBlob>,
  _options: CreateActorOptions = {},
): Backend {
  return new Backend();
}
