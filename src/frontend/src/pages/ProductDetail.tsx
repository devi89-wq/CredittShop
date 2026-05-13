import type { Product } from "@/backend";
import { Layout } from "@/components/Layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/use-auth";
import { useLaravelActor } from "@/hooks/use-laravel-actor";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "@tanstack/react-router";
import {
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Home,
  Minus,
  Package,
  Plus,
  ShoppingCart,
  XCircle,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

function ProductDetailSkeleton() {
  return (
    <div className="grid md:grid-cols-2 gap-10 lg:gap-16">
      <Skeleton className="h-[480px] w-full rounded-2xl" />
      <div className="flex flex-col gap-4 pt-2">
        <div className="flex gap-2">
          <Skeleton className="h-6 w-20 rounded-full" />
          <Skeleton className="h-6 w-16 rounded-full" />
        </div>
        <Skeleton className="h-9 w-3/4" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
        <Skeleton className="h-4 w-4/6" />
        <Skeleton className="h-px w-full mt-2" />
        <Skeleton className="h-10 w-28" />
        <Skeleton className="h-5 w-36" />
        <div className="flex gap-3 mt-2">
          <Skeleton className="h-10 w-28 rounded-lg" />
          <Skeleton className="h-10 flex-1 rounded-lg" />
        </div>
      </div>
    </div>
  );
}

export default function ProductDetail() {
  const { productId } = useParams({ from: "/products/$productId" });
  const { actor, isFetching } = useLaravelActor();
  const { isAuthenticated, login } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [qty, setQty] = useState(1);

  const { data: product, isLoading } = useQuery<Product | null>({
    queryKey: ["product", productId],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getProduct(BigInt(productId));
    },
    enabled: !!actor && !isFetching,
  });

  const addMutation = useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("Not connected");
      await actor.addToCart(BigInt(productId), BigInt(qty));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cart"] });
      toast.success(`${product?.name ?? "Item"} added to cart!`, {
        description: `Quantity: ${qty}`,
      });
    },
    onError: () => toast.error("Failed to add to cart. Please try again."),
  });

  const isOutOfStock = product ? product.stock === 0n : false;
  const maxQty = product ? Math.min(Number(product.stock), 10) : 10;

  return (
    <Layout>
      <div
        className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8"
        data-ocid="product_detail.page"
      >
        {/* Breadcrumb */}
        <nav
          className="flex items-center gap-1 text-sm text-muted-foreground mb-8"
          aria-label="Breadcrumb"
          data-ocid="product_detail.breadcrumb"
        >
          <Link
            to="/"
            className="flex items-center gap-1 hover:text-foreground transition-colors duration-200"
            data-ocid="product_detail.breadcrumb_home"
          >
            <Home className="w-3.5 h-3.5" />
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5 shrink-0" />
          <Link
            to="/products"
            search={{ category: undefined }}
            className="hover:text-foreground transition-colors duration-200"
            data-ocid="product_detail.breadcrumb_products"
          >
            Products
          </Link>
          <ChevronRight className="w-3.5 h-3.5 shrink-0" />
          <span className="text-foreground font-medium truncate max-w-[180px]">
            {isLoading ? (
              <Skeleton className="h-4 w-24 inline-block" />
            ) : (
              (product?.name ?? "Product")
            )}
          </span>
        </nav>

        {/* Back link */}
        <button
          type="button"
          onClick={() =>
            navigate({ to: "/products", search: { category: undefined } })
          }
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors duration-200 group"
          data-ocid="product_detail.back_button"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform duration-200" />
          Back to Products
        </button>

        {/* Content */}
        {isLoading ? (
          <ProductDetailSkeleton />
        ) : !product ? (
          <div
            className="flex flex-col items-center py-28 gap-5 text-center"
            data-ocid="product_detail.empty_state"
          >
            <div className="w-20 h-20 rounded-2xl bg-muted flex items-center justify-center">
              <Package className="w-10 h-10 text-muted-foreground" />
            </div>
            <div>
              <p className="text-xl font-display font-semibold text-foreground mb-1">
                Product Not Found
              </p>
              <p className="text-muted-foreground text-sm">
                This product doesn't exist or may have been removed.
              </p>
            </div>
            <Button
              variant="outline"
              onClick={() =>
                navigate({ to: "/products", search: { category: undefined } })
              }
              className="mt-2"
              data-ocid="product_detail.back_to_products_button"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Browse All Products
            </Button>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-10 lg:gap-16">
            {/* Product Image */}
            <div
              className="rounded-2xl bg-muted overflow-hidden flex items-center justify-center h-[480px] border border-border"
              data-ocid="product_detail.image"
            >
              {product.imageUrl ? (
                <img
                  src={product.imageUrl}
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="flex flex-col items-center gap-3 text-muted-foreground">
                  <Package className="w-16 h-16" />
                  <span className="text-sm">No image available</span>
                </div>
              )}
            </div>

            {/* Product Info */}
            <div className="flex flex-col">
              {/* Badges */}
              <div
                className="flex items-center gap-2 mb-3"
                data-ocid="product_detail.badges"
              >
                <Badge variant="secondary" className="capitalize">
                  {product.category}
                </Badge>
                {isOutOfStock ? (
                  <Badge variant="destructive" className="gap-1">
                    <XCircle className="w-3 h-3" />
                    Out of Stock
                  </Badge>
                ) : (
                  <Badge
                    variant="outline"
                    className="gap-1 border-green-600/40 text-green-700 bg-green-50 dark:text-green-400 dark:bg-green-950/40"
                  >
                    <CheckCircle2 className="w-3 h-3" />
                    In Stock
                  </Badge>
                )}
              </div>

              {/* Name */}
              <h1 className="font-display text-3xl lg:text-4xl font-bold text-foreground leading-tight mb-4">
                {product.name}
              </h1>

              {/* Description */}
              <p className="text-muted-foreground leading-relaxed mb-6">
                {product.description}
              </p>

              <Separator className="mb-6" />

              {/* Price & Stock */}
              <div className="flex items-end justify-between mb-6">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Price</p>
                  <p
                    className="font-display text-4xl font-bold text-foreground"
                    data-ocid="product_detail.price"
                  >
                    ${(Number(product.price) / 100).toFixed(2)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-muted-foreground mb-1">
                    Availability
                  </p>
                  <p
                    className={`text-sm font-medium ${
                      isOutOfStock
                        ? "text-destructive"
                        : "text-green-700 dark:text-green-400"
                    }`}
                    data-ocid="product_detail.stock_status"
                  >
                    {isOutOfStock
                      ? "Out of Stock"
                      : `In Stock (${Number(product.stock)} left)`}
                  </p>
                </div>
              </div>

              {/* Quantity Selector + CTA */}
              <div className="space-y-4">
                {!isOutOfStock && (
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-medium text-foreground min-w-[5rem]">
                      Quantity:
                    </span>
                    <div
                      className="flex items-center rounded-lg border border-input overflow-hidden bg-background"
                      data-ocid="product_detail.qty_selector"
                    >
                      <button
                        type="button"
                        onClick={() => setQty((q) => Math.max(1, q - 1))}
                        disabled={qty <= 1}
                        className="p-2.5 hover:bg-muted transition-colors duration-200 disabled:opacity-40 disabled:cursor-not-allowed"
                        aria-label="Decrease quantity"
                        data-ocid="product_detail.qty_decrease"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span
                        className="px-5 py-2 text-sm font-semibold min-w-[3rem] text-center tabular-nums border-x border-input"
                        data-ocid="product_detail.qty_display"
                      >
                        {qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
                        disabled={qty >= maxQty}
                        className="p-2.5 hover:bg-muted transition-colors duration-200 disabled:opacity-40 disabled:cursor-not-allowed"
                        aria-label="Increase quantity"
                        data-ocid="product_detail.qty_increase"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    {maxQty < 10 && (
                      <span className="text-xs text-muted-foreground">
                        Max {maxQty}
                      </span>
                    )}
                  </div>
                )}

                {isAuthenticated ? (
                  <Button
                    size="lg"
                    onClick={() => addMutation.mutate()}
                    disabled={isOutOfStock || addMutation.isPending}
                    className="gap-2 w-full"
                    data-ocid="product_detail.add_to_cart_button"
                  >
                    <ShoppingCart className="w-4 h-4" />
                    {addMutation.isPending
                      ? "Adding to Cart…"
                      : isOutOfStock
                        ? "Out of Stock"
                        : "Add to Cart"}
                  </Button>
                ) : (
                  <div className="space-y-2">
                    <Button
                      size="lg"
                      onClick={login}
                      disabled={isOutOfStock}
                      className="gap-2 w-full"
                      data-ocid="product_detail.login_button"
                    >
                      <ShoppingCart className="w-4 h-4" />
                      {isOutOfStock ? "Out of Stock" : "Login to Purchase"}
                    </Button>
                    {!isOutOfStock && (
                      <p className="text-xs text-center text-muted-foreground">
                        Sign in or continue as guest to add items to your cart
                      </p>
                    )}
                  </div>
                )}

                {addMutation.isSuccess && (
                  <p
                    className="text-sm text-green-700 dark:text-green-400 flex items-center gap-1.5"
                    data-ocid="product_detail.success_state"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Added to your cart!
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
