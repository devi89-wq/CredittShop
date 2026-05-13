import type { CartItemWithProduct, Order } from "@/backend";
import { Layout } from "@/components/Layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { useLaravelActor } from "@/hooks/use-laravel-actor";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { CheckCircle2, CreditCard, Loader2, Package, Tag } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

const VALID_COUPONS: Record<string, number> = {
  SAVE10: 0.1,
  WELCOME20: 0.2,
  DEAL30: 0.3,
};

const TAX_RATE = 0.08;

function formatPrice(cents: number): string {
  return (cents / 100).toFixed(2);
}

export default function Checkout() {
  const { actor, isFetching } = useLaravelActor();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [discountRate, setDiscountRate] = useState(0);
  const [placed, setPlaced] = useState<Order | null>(null);

  // Card form state (UI only)
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");
  const [cardName, setCardName] = useState("");

  const { data: items = [] } = useQuery<CartItemWithProduct[]>({
    queryKey: ["cart"],
    queryFn: async () => (actor ? actor.getCart() : []),
    enabled: !!actor && !isFetching,
  });

  const subtotal = items.reduce(
    (sum, item) =>
      sum + Number(item.product?.price ?? 0n) * Number(item.quantity),
    0,
  );
  const discount = Math.round(subtotal * discountRate);
  const discountedSubtotal = subtotal - discount;
  const tax = Math.round(discountedSubtotal * TAX_RATE);
  const total = discountedSubtotal + tax;

  const handleApplyCoupon = () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) {
      toast.error("Please enter a coupon code");
      return;
    }
    const rate = VALID_COUPONS[code];
    if (rate !== undefined) {
      setAppliedCoupon(code);
      setDiscountRate(rate);
      toast.success(
        `Coupon applied! ${Math.round(rate * 100)}% discount unlocked.`,
      );
    } else {
      setAppliedCoupon(null);
      setDiscountRate(0);
      toast.error("Invalid coupon code. Try SAVE10, WELCOME20, or DEAL30.");
    }
  };

  const orderMutation = useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("Not connected");
      const order = await actor.createOrder(appliedCoupon ?? null);
      return order;
    },
    onSuccess: (order) => {
      queryClient.invalidateQueries({ queryKey: ["cart"] });
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      queryClient.invalidateQueries({ queryKey: ["credit-insights"] });
      if (order) {
        setPlaced(order);
        toast.success(`Order #${order.id} placed successfully!`);
        setTimeout(() => navigate({ to: "/orders" }), 2500);
      }
    },
    onError: () => toast.error("Failed to place order. Please try again."),
  });

  // Format card number with spaces every 4 digits
  const handleCardNumberChange = (val: string) => {
    const digits = val.replace(/\D/g, "").slice(0, 16);
    const formatted = digits.replace(/(\d{4})(?=\d)/g, "$1 ");
    setCardNumber(formatted);
  };

  // Format expiry as MM/YY
  const handleExpiryChange = (val: string) => {
    const digits = val.replace(/\D/g, "").slice(0, 4);
    const formatted =
      digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
    setCardExpiry(formatted);
  };

  // Success screen
  if (placed) {
    return (
      <Layout>
        <div
          className="max-w-lg mx-auto px-4 sm:px-6 py-24 text-center"
          data-ocid="checkout.success_state"
        >
          <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-6">
            <CheckCircle2 className="w-10 h-10 text-primary" />
          </div>
          <h1 className="font-display text-3xl font-bold text-foreground mb-3">
            Order Confirmed!
          </h1>
          <p className="text-muted-foreground text-lg mb-2">
            Thank you for your purchase.
          </p>
          <p className="text-sm text-muted-foreground mb-8">
            Order{" "}
            <span className="font-semibold text-foreground">
              #{placed.id.toString()}
            </span>{" "}
            has been placed.
          </p>
          <p className="text-xs text-muted-foreground mb-6 flex items-center justify-center gap-1">
            <Loader2 className="w-3 h-3 animate-spin" />
            Redirecting to your orders…
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-3">
            <Button
              onClick={() => navigate({ to: "/orders" })}
              data-ocid="checkout.view_orders_button"
            >
              View My Orders
            </Button>
            <Button
              variant="outline"
              onClick={() =>
                navigate({ to: "/products", search: { category: undefined } })
              }
              data-ocid="checkout.continue_shopping_button"
            >
              Continue Shopping
            </Button>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div
        className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10"
        data-ocid="checkout.page"
      >
        <div className="mb-8">
          <h1 className="font-display text-3xl font-bold text-foreground">
            Checkout
          </h1>
          <p className="text-muted-foreground mt-1">
            Review your order and complete your purchase
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-5">
          {/* Left: Payment + Coupon */}
          <div className="lg:col-span-3 space-y-6">
            {/* Payment method */}
            <Card data-ocid="checkout.payment_section">
              <CardHeader className="pb-4">
                <CardTitle className="font-display flex items-center gap-2 text-lg">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                    <CreditCard className="w-4 h-4 text-primary" />
                  </div>
                  Payment Details
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="card-name">Cardholder Name</Label>
                  <Input
                    id="card-name"
                    placeholder="Jane Smith"
                    value={cardName}
                    onChange={(e) => setCardName(e.target.value)}
                    data-ocid="checkout.card_name_input"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="card-number">Card Number</Label>
                  <div className="relative">
                    <Input
                      id="card-number"
                      placeholder="1234 5678 9012 3456"
                      value={cardNumber}
                      onChange={(e) => handleCardNumberChange(e.target.value)}
                      className="pr-10 font-mono tracking-wider"
                      data-ocid="checkout.card_number_input"
                    />
                    <CreditCard className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="card-expiry">Expiry Date</Label>
                    <Input
                      id="card-expiry"
                      placeholder="MM/YY"
                      value={cardExpiry}
                      onChange={(e) => handleExpiryChange(e.target.value)}
                      className="font-mono"
                      data-ocid="checkout.card_expiry_input"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="card-cvv">CVV</Label>
                    <Input
                      id="card-cvv"
                      placeholder="123"
                      type="password"
                      maxLength={4}
                      value={cardCvv}
                      onChange={(e) =>
                        setCardCvv(
                          e.target.value.replace(/\D/g, "").slice(0, 4),
                        )
                      }
                      className="font-mono"
                      data-ocid="checkout.card_cvv_input"
                    />
                  </div>
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <div className="flex gap-1.5">
                    {["VISA", "MC", "AMEX"].map((brand) => (
                      <span
                        key={brand}
                        className="text-xs font-semibold px-2 py-0.5 rounded bg-muted text-muted-foreground border border-border"
                      >
                        {brand}
                      </span>
                    ))}
                  </div>
                  <span className="text-xs text-muted-foreground">
                    Secured with 256-bit encryption
                  </span>
                </div>
              </CardContent>
            </Card>

            {/* Coupon code */}
            <Card data-ocid="checkout.coupon_section">
              <CardHeader className="pb-4">
                <CardTitle className="font-display flex items-center gap-2 text-lg">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                    <Tag className="w-4 h-4 text-primary" />
                  </div>
                  Coupon Code
                </CardTitle>
              </CardHeader>
              <CardContent>
                {appliedCoupon ? (
                  <div className="flex items-center justify-between p-3 rounded-lg bg-primary/5 border border-primary/20">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-primary" />
                      <span className="font-semibold text-foreground font-mono">
                        {appliedCoupon}
                      </span>
                      <Badge variant="secondary" className="text-xs">
                        {Math.round(discountRate * 100)}% off
                      </Badge>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      type="button"
                      onClick={() => {
                        setAppliedCoupon(null);
                        setDiscountRate(0);
                        setCouponInput("");
                      }}
                      className="text-muted-foreground hover:text-destructive h-auto py-1 text-xs"
                      data-ocid="checkout.remove_coupon_button"
                    >
                      Remove
                    </Button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <Input
                      placeholder="Enter coupon code (e.g. SAVE10)"
                      value={couponInput}
                      onChange={(e) =>
                        setCouponInput(e.target.value.toUpperCase())
                      }
                      onKeyDown={(e) =>
                        e.key === "Enter" && handleApplyCoupon()
                      }
                      className="font-mono uppercase"
                      data-ocid="checkout.coupon_input"
                    />
                    <Button
                      variant="outline"
                      type="button"
                      onClick={handleApplyCoupon}
                      data-ocid="checkout.apply_coupon_button"
                    >
                      Apply
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right: Order summary */}
          <div className="lg:col-span-2">
            <Card className="sticky top-24" data-ocid="checkout.order_summary">
              <CardHeader className="pb-4">
                <CardTitle className="font-display text-lg flex items-center gap-2">
                  <Package className="w-4 h-4 text-muted-foreground" />
                  Order Summary
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Items list */}
                <div className="space-y-3 max-h-64 overflow-y-auto">
                  {items.map((item) => (
                    <div
                      key={item.productId.toString()}
                      className="flex items-start justify-between gap-3 text-sm"
                    >
                      <div className="flex items-start gap-2 min-w-0">
                        <div className="w-8 h-8 rounded bg-muted flex items-center justify-center shrink-0 overflow-hidden">
                          {item.product?.imageUrl ? (
                            <img
                              src={item.product.imageUrl}
                              alt={item.product.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <Package className="w-4 h-4 text-muted-foreground" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-foreground truncate">
                            {item.product?.name ?? `#${item.productId}`}
                          </p>
                          <p className="text-muted-foreground text-xs">
                            Qty: {item.quantity.toString()}
                          </p>
                        </div>
                      </div>
                      <p className="font-medium text-foreground shrink-0">
                        $
                        {formatPrice(
                          Number(item.product?.price ?? 0n) *
                            Number(item.quantity),
                        )}
                      </p>
                    </div>
                  ))}
                </div>

                <Separator />

                {/* Pricing breakdown */}
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span className="font-medium">
                      ${formatPrice(subtotal)}
                    </span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-primary">
                      <span>Discount ({Math.round(discountRate * 100)}%)</span>
                      <span className="font-medium">
                        -${formatPrice(discount)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">
                      Estimated Tax (8%)
                    </span>
                    <span className="font-medium">${formatPrice(tax)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Shipping</span>
                    <span className="font-medium text-primary">Free</span>
                  </div>
                </div>

                <Separator />

                <div className="flex justify-between font-display font-bold">
                  <span className="text-foreground">Total</span>
                  <span className="text-foreground text-xl">
                    ${formatPrice(total)}
                  </span>
                </div>

                <Button
                  className="w-full gap-2"
                  size="lg"
                  type="button"
                  onClick={() => orderMutation.mutate()}
                  disabled={orderMutation.isPending || items.length === 0}
                  data-ocid="checkout.place_order_button"
                >
                  {orderMutation.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Placing Order…
                    </>
                  ) : (
                    "Place Order"
                  )}
                </Button>

                {orderMutation.isPending && (
                  <p
                    className="text-xs text-muted-foreground text-center"
                    data-ocid="checkout.loading_state"
                  >
                    Processing your order securely…
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </Layout>
  );
}
