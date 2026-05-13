import type { backendInterface, Product, Order, UserProfile, CartItemWithProduct } from "../backend";
import { OrderStatus } from "../backend";

const sampleProducts: Product[] = [
  {
    id: BigInt(1),
    name: "Wireless Headphones",
    description: "Premium noise-cancelling over-ear headphones with 30h battery",
    price: BigInt(9999),
    imageUrl: "https://picsum.photos/seed/headphones/400/300",
    category: "Electronics",
    stock: BigInt(50),
    isActive: true,
    createdAt: BigInt(0),
  },
  {
    id: BigInt(2),
    name: "Mechanical Keyboard",
    description: "RGB backlit tenkeyless mechanical keyboard with Cherry MX switches",
    price: BigInt(7499),
    imageUrl: "https://picsum.photos/seed/keyboard/400/300",
    category: "Electronics",
    stock: BigInt(30),
    isActive: true,
    createdAt: BigInt(0),
  },
  {
    id: BigInt(3),
    name: "Classic Denim Jacket",
    description: "Timeless denim jacket with button closure and chest pockets",
    price: BigInt(4999),
    imageUrl: "https://picsum.photos/seed/denim/400/300",
    category: "Clothing",
    stock: BigInt(80),
    isActive: true,
    createdAt: BigInt(0),
  },
  {
    id: BigInt(4),
    name: "Running Sneakers",
    description: "Lightweight breathable running shoes with responsive cushioning",
    price: BigInt(6999),
    imageUrl: "https://picsum.photos/seed/sneakers/400/300",
    category: "Sports",
    stock: BigInt(60),
    isActive: true,
    createdAt: BigInt(0),
  },
  {
    id: BigInt(5),
    name: "Bamboo Desk Lamp",
    description: "Adjustable LED desk lamp with USB charging port and 3 colour modes",
    price: BigInt(2999),
    imageUrl: "https://picsum.photos/seed/desklamp/400/300",
    category: "Home",
    stock: BigInt(40),
    isActive: true,
    createdAt: BigInt(0),
  },
  {
    id: BigInt(6),
    name: "Yoga Mat",
    description: "Non-slip eco-friendly 6mm thick yoga and exercise mat",
    price: BigInt(2499),
    imageUrl: "https://picsum.photos/seed/yogamat/400/300",
    category: "Sports",
    stock: BigInt(100),
    isActive: true,
    createdAt: BigInt(0),
  },
  {
    id: BigInt(7),
    name: "The Art of Thinking Clearly",
    description: "Bestselling guide to 99 cognitive biases that affect your decisions",
    price: BigInt(1499),
    imageUrl: "https://picsum.photos/seed/bookthink/400/300",
    category: "Books",
    stock: BigInt(200),
    isActive: true,
    createdAt: BigInt(0),
  },
  {
    id: BigInt(8),
    name: "Ceramic Pour-Over Coffee Set",
    description: "Handcrafted ceramic dripper with server and two mugs",
    price: BigInt(3499),
    imageUrl: "https://picsum.photos/seed/coffeeset/400/300",
    category: "Home",
    stock: BigInt(25),
    isActive: true,
    createdAt: BigInt(0),
  },
];

const sampleOrders: Order[] = [
  {
    id: BigInt(1),
    status: OrderStatus.delivered,
    total: BigInt(17498),
    userId: { toText: () => "aaaaa-aa", toString: () => "aaaaa-aa" } as unknown as import("@icp-sdk/core/principal").Principal,
    createdAt: BigInt(Date.now() - 7 * 24 * 60 * 60 * 1000),
    updatedAt: BigInt(Date.now() - 5 * 24 * 60 * 60 * 1000),
    items: [
      { productId: BigInt(1), productName: "Wireless Headphones", quantity: BigInt(1), price: BigInt(9999) },
      { productId: BigInt(2), productName: "Mechanical Keyboard", quantity: BigInt(1), price: BigInt(7499) },
    ],
  },
  {
    id: BigInt(2),
    status: OrderStatus.processing,
    total: BigInt(6999),
    userId: { toText: () => "aaaaa-aa", toString: () => "aaaaa-aa" } as unknown as import("@icp-sdk/core/principal").Principal,
    createdAt: BigInt(Date.now() - 1 * 24 * 60 * 60 * 1000),
    updatedAt: BigInt(Date.now()),
    items: [
      { productId: BigInt(4), productName: "Running Sneakers", quantity: BigInt(1), price: BigInt(6999) },
    ],
  },
];

const sampleProfile: UserProfile = {
  principal: { toText: () => "aaaaa-aa", toString: () => "aaaaa-aa" } as unknown as import("@icp-sdk/core/principal").Principal,
  name: "Alex Johnson",
  email: "alex.johnson@example.com",
  memberSince: BigInt(Date.now() - 365 * 24 * 60 * 60 * 1000),
  totalPurchases: BigInt(24497),
  creditScore: BigInt(742),
  availableCredit: BigInt(500000),
};

const sampleCart: CartItemWithProduct[] = [
  {
    productId: BigInt(3),
    addedAt: BigInt(Date.now() - 3600000),
    quantity: BigInt(1),
    product: sampleProducts[2],
  },
];

export const mockBackend: backendInterface = {
  addToCart: async () => undefined,
  clearCart: async () => undefined,
  createOrder: async () => sampleOrders[0],
  createProduct: async (req) => ({
    id: BigInt(99),
    name: req.name,
    description: req.description,
    price: req.price,
    imageUrl: req.imageUrl,
    category: req.category,
    stock: req.stock,
    isActive: true,
    createdAt: BigInt(0),
  }),
  deleteProduct: async () => true,
  getAllOrders: async () => sampleOrders,
  getCart: async () => sampleCart,
  getOrder: async () => sampleOrders[0],
  getOrders: async () => sampleOrders,
  getProduct: async (id) => sampleProducts.find((p) => p.id === id) ?? null,
  getProducts: async (page, pageSize) => {
    const ps = Number(pageSize) || 10;
    const p = Number(page);
    const start = p * ps;
    return {
      items: sampleProducts.slice(start, start + ps),
      total: BigInt(sampleProducts.length),
      page,
      pageSize: BigInt(ps),
    };
  },
  getProductsByCategory: async (category) => sampleProducts.filter((p) => p.category === category),
  getUserProfile: async () => sampleProfile,
  getCreditInsights: async () => ({
    summary: {
      orderCount: 2,
      lifetimeSpend: 250_000,
      avgOrderValue: 125_000,
      creditScore: 742,
      availableCredit: 5200,
      totalPurchases: 250_000,
      utilizationApproxPct: 35,
      memberMonths: 4,
      riskBand: "low",
    },
    factors: [
      {
        name: "Repayment & purchase history",
        impact: "positive",
        detail: "2 completed orders in this mock dataset.",
      },
      {
        name: "Credit limit headroom",
        impact: "positive",
        detail: "Approximate utilization of modeled limit: 35%.",
      },
      {
        name: "Order size stability",
        impact: "neutral",
        detail: "Average order value $1,250.00 USD.",
      },
      {
        name: "Account seasoning",
        impact: "neutral",
        detail: "Member for 4 month(s).",
      },
      {
        name: "Modeled score band",
        impact: "positive",
        detail: "Current modeled score 742 / 850.",
      },
    ],
    recommendations: ["Profile looks balanced for this simulation; keep monitoring after each purchase."],
    timeline: [
      {
        at: Date.now() - 86400000 * 14,
        creditScore: 720,
        availableCredit: 5000,
        totalPurchases: 100_000,
        reason: "purchase",
        orderId: 1,
      },
      {
        at: Date.now() - 86400000 * 2,
        creditScore: 742,
        availableCredit: 5200,
        totalPurchases: 250_000,
        reason: "purchase",
        orderId: 2,
      },
    ],
  }),
  isAdmin: async () => true,
  removeFromCart: async () => undefined,
  searchProducts: async (query) =>
    sampleProducts.filter(
      (p) =>
        p.name.toLowerCase().includes(query.toLowerCase()) ||
        p.description.toLowerCase().includes(query.toLowerCase()),
    ),
  triggerAdminSetup: async () => true,
  updateCartQuantity: async () => undefined,
  updateOrderStatus: async () => sampleOrders[0],
  updateProduct: async () => sampleProducts[0],
  updateUserProfile: async () => sampleProfile,
};
