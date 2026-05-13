import type { CartItemWithProduct } from "@/backend";
import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/use-auth";
import { useLaravelActor } from "@/hooks/use-laravel-actor";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  LogIn,
  Minus,
  Package,
  Plus,
  ShoppingCart,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

const TAX_RATE = 0.08;

function CartItemSkeleton() {
  return (
    <Card className="overflow-hidden">
      <CardContent className="p-4 flex items-center gap-4">
        <Skeleton className="w-16 h-16 rounded-lg shrink-0" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-3/5" />
          <Skeleton className="h-3 w-2/5" />
        </div>
        <Skeleton className="h-8 w-24" />
        <Skeleton className="h-6 w-14" />
        <Skeleton className="h-6 w-6 rounded" />
      </CardContent>
    </Card>
  );
}

export default function Cart() {
  const { actor, isFetching } = useLaravelActor();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { isAuthenticated, login } = useAuth();

  const { data: items = [], isLoading } = useQuery<CartItemWithProduct[]>({
    queryKey: ["cart"],
    queryFn: async () => (actor ? actor.getCart() : []),
    enabled: !!actor && !isFetching && isAuthenticated,
  });

  const removeMutation = useMutation({
    mutationFn: async (productId: bigint) => {
      if (!actor) throw new Error("Not connected");
      await actor.removeFromCart(productId);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["cart"] }),
    onError: () => toast.error("Failed to remove item"),
  });

  const updateMutation = useMutation({
    mutationFn: async ({
      productId,
      qty,
    }: { productId: bigint; qty: bigint }) => {
      if (!actor) throw new Error("Not connected");
      await actor.updateCartQuantity(productId, qty);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["cart"] }),
    onError: () => toast.error("Failed to update quantity"),
  });

  const clearMutation = useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("Not connected");
      await actor.clearCart();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["cart"] }),
    onError: () => toast.error("Failed to clear cart"),
  });

  const subtotal = items.reduce(
    (sum, item) =>
      sum + Number(item.product?.price ?? 0n) * Number(item.quantity),
    0,
  );
  const tax = Math.round(subtotal * TAX_RATE);
  const total = subtotal + tax;

  const handleCheckout = () => {
    if (!isAuthenticated) {
      toast.info("Please sign in to proceed to checkout");
      login();
      return;
    }
    navigate({ to: "/checkout" });
  };

  return (
    <Layout>
      <div
        className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10"
        data-ocid="cart.page"
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="font-display text-3xl font-bold text-foreground">
              Shopping Cart
            </h1>
            {items.length > 0 && (
              <p className="text-muted-foreground mt-1 text-sm">
                {items.length} item{items.length !== 1 ? "s" : ""} in your cart
              </p>
            )}
          </div>
          {items.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => clearMutation.mutate()}
              disabled={clearMutation.isPending}
              className="text-muted-foreground hover:text-destructive transition-colors duration-200"
              data-ocid="cart.clear_button"
            >
              Clear All
            </Button>
          )}
        </div>

        {/* Login prompt banner */}
        {!isAuthenticated && (
          <div className="mb-6 flex items-center gap-3 p-4 rounded-lg bg-primary/5 border border-primary/20">
            <LogIn className="w-5 h-5 text-primary shrink-0" />
            <p className="text-sm text-foreground flex-1">
              Sign in to sync your cart and proceed to checkout
            </p>
            <Button
              size="sm"
              onClick={login}
              className="shrink-0"
              data-ocid="cart.login_button"
            >
              Sign In
            </Button>
          </div>
        )}

        {/* Loading */}
        {isLoading ? (
          <div
            className="grid lg:grid-cols-3 gap-8"
            data-ocid="cart.loading_state"
          >
            <div className="lg:col-span-2 space-y-3">
              <CartItemSkeleton />
              <CartItemSkeleton />
              <CartItemSkeleton />
            </div>
            <div>
              <Card>
                <CardContent className="p-6 space-y-4">
                  <Skeleton className="h-5 w-32" />
                  <Skeleton className="h-px w-full" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-10 w-full" />
                </CardContent>
              </Card>
            </div>
          </div>
        ) : items.length === 0 ? (
          /* Empty state */
          <div
            className="flex flex-col items-center py-24 gap-4"
            data-ocid="cart.empty_state"
          >
            <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center">
              <ShoppingCart className="w-9 h-9 text-muted-foreground" />
            </div>
            <p className="text-xl font-semibold text-foreground">
              Your cart is empty
            </p>
            <p className="text-muted-foreground text-center max-w-xs">
              Browse our products and add items to get started with your
              purchase
            </p>
            <Button
              asChild
              className="gap-2 mt-2"
              data-ocid="cart.browse_button"
            >
              <Link to="/products" search={{ category: undefined }}>
                <Package className="w-4 h-4" /> Browse Products
              </Link>
            </Button>
          </div>
        ) : (
          /* Cart with items */
          <div className="grid lg:grid-cols-3 gap-8">
            {/* Items list */}
            <div className="lg:col-span-2 space-y-3">
              {items.map((item, i) => (
                <Card
                  key={item.productId.toString()}
                  className="overflow-hidden border-border"
                  data-ocid={`cart.item.${i + 1}`}
                >
                  <CardContent className="p-4 flex items-center gap-4">
                    {/* Thumbnail */}
                    <div className="w-16 h-16 rounded-lg bg-muted flex items-center justify-center shrink-0 overflow-hidden border border-border">
                      {item.product?.imageUrl ? (
                        <img
                          src={item.product.imageUrl}
                          alt={item.product?.name ?? "Product"}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Package className="w-7 h-7 text-muted-foreground" />
                      )}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-foreground truncate">
                        {item.product?.name ?? `Product #${item.productId}`}
                      </p>
                      {item.product?.category && (
                        <p className="text-xs text-muted-foreground mt-0.5 uppercase tracking-wide">
                          {item.product.category}
                        </p>
                      )}
                      <p className="text-sm text-muted-foreground mt-0.5">
                        ${(Number(item.product?.price ?? 0n) / 100).toFixed(2)}{" "}
                        each
                      </p>
                    </div>

                    {/* Quantity controls */}
                    <div className="flex items-center border border-border rounded-lg overflow-hidden shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          item.quantity > 1n
                            ? updateMutation.mutate({
                                productId: item.productId,
                                qty: item.quantity - 1n,
                              })
                            : removeMutation.mutate(item.productId)
                        }
                        disabled={
                          updateMutation.isPending || removeMutation.isPending
                        }
                        className="p-2 hover:bg-muted transition-colors duration-200 disabled:opacity-50"
                        aria-label="Decrease quantity"
                        data-ocid={`cart.qty_decrease.${i + 1}`}
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="px-3 py-1.5 text-sm font-semibold min-w-[2.25rem] text-center">
                        {item.quantity.toString()}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateMutation.mutate({
                            productId: item.productId,
                            qty: item.quantity + 1n,
                          })
                        }
                        disabled={updateMutation.isPending}
                        className="p-2 hover:bg-muted transition-colors duration-200 disabled:opacity-50"
                        aria-label="Increase quantity"
                        data-ocid={`cart.qty_increase.${i + 1}`}
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>

                    {/* Line total */}
                    <p className="font-semibold text-foreground w-20 text-right shrink-0">
                      $
                      {(
                        (Number(item.product?.price ?? 0n) *
                          Number(item.quantity)) /
                        100
                      ).toFixed(2)}
                    </p>

                    {/* Remove */}
                    <button
                      type="button"
                      onClick={() => removeMutation.mutate(item.productId)}
                      disabled={removeMutation.isPending}
                      className="p-1.5 text-muted-foreground hover:text-destructive transition-colors duration-200 disabled:opacity-50 shrink-0"
                      aria-label="Remove item"
                      data-ocid={`cart.delete_button.${i + 1}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Order summary sidebar */}
            <div>
              <Card className="sticky top-24">
                <CardContent className="p-6 space-y-4">
                  <h3 className="font-display font-semibold text-lg text-foreground">
                    Order Summary
                  </h3>
                  <Separator />

                  <div className="space-y-3 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">
                        Subtotal ({items.length} item
                        {items.length !== 1 ? "s" : ""})
                      </span>
                      <span className="font-medium text-foreground">
                        ${(subtotal / 100).toFixed(2)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">
                        Estimated Tax (8%)
                      </span>
                      <span className="font-medium text-foreground">
                        ${(tax / 100).toFixed(2)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Shipping</span>
                      <span className="text-primary font-medium">Free</span>
                    </div>
                  </div>

                  <Separator />

                  <div className="flex justify-between font-display font-bold">
                    <span className="text-foreground">Total</span>
                    <span className="text-foreground text-xl">
                      ${(total / 100).toFixed(2)}
                    </span>
                  </div>

                  <Button
                    className="w-full gap-2"
                    size="lg"
                    onClick={handleCheckout}
                    data-ocid="cart.checkout_button"
                  >
                    Proceed to Checkout <ArrowRight className="w-4 h-4" />
                  </Button>

                  {!isAuthenticated && (
                    <p className="text-xs text-muted-foreground text-center">
                      Sign in required to checkout
                    </p>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
