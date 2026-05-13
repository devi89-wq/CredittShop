import type { Order } from "@/backend";
import { OrderStatus } from "@/backend";
import { Layout } from "@/components/Layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { useLaravelActor } from "@/hooks/use-laravel-actor";
import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "@tanstack/react-router";
import {
  ArrowLeft,
  CalendarDays,
  Hash,
  MapPin,
  Package,
  Truck,
} from "lucide-react";

const STATUS_CONFIG: Record<OrderStatus, { label: string; className: string }> =
  {
    [OrderStatus.pending]: {
      label: "Pending",
      className: "bg-yellow-100 text-yellow-800 border-yellow-200",
    },
    [OrderStatus.processing]: {
      label: "Processing",
      className: "bg-blue-100 text-blue-800 border-blue-200",
    },
    [OrderStatus.shipped]: {
      label: "Shipped",
      className: "bg-purple-100 text-purple-800 border-purple-200",
    },
    [OrderStatus.delivered]: {
      label: "Delivered",
      className: "bg-green-100 text-green-800 border-green-200",
    },
    [OrderStatus.cancelled]: {
      label: "Cancelled",
      className: "bg-red-100 text-red-800 border-red-200",
    },
    [OrderStatus.paid]: {
      label: "Paid",
      className: "bg-teal-100 text-teal-800 border-teal-200",
    },
  };

export default function OrderDetail() {
  const { orderId } = useParams({ from: "/orders/$orderId" });
  const { actor, isFetching } = useLaravelActor();

  const { data: order, isLoading } = useQuery<Order | null>({
    queryKey: ["orders", orderId],
    queryFn: async () => (actor ? actor.getOrder(BigInt(orderId)) : null),
    enabled: !!actor && !isFetching,
  });

  const subtotal =
    order?.items.reduce((sum, item) => sum + item.price * item.quantity, 0n) ??
    0n;
  const discount =
    order && subtotal > order.total ? subtotal - order.total : 0n;

  const formatCurrency = (v: bigint) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(Number(v) / 100);

  const formatDate = (ns: bigint) =>
    new Intl.DateTimeFormat("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(Number(ns) / 1_000_000));

  return (
    <Layout>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <Link
          to="/orders"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-smooth mb-6"
          data-ocid="order-detail.back_link"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Orders
        </Link>

        {isLoading ? (
          <div className="space-y-5" data-ocid="order-detail.loading_state">
            <div className="bg-card rounded-2xl border border-border p-6 space-y-4">
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-5 w-24 rounded-full" />
            </div>
            <div className="bg-card rounded-2xl border border-border p-6 space-y-4">
              {Array.from({ length: 3 }).map((_, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: skeleton
                <div key={i} className="flex items-center gap-4">
                  <Skeleton className="h-10 w-10 rounded-xl" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-48" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                  <Skeleton className="h-4 w-20" />
                </div>
              ))}
            </div>
          </div>
        ) : !order ? (
          <div
            className="bg-card rounded-2xl border border-border p-12 text-center"
            data-ocid="order-detail.error_state"
          >
            <div className="h-16 w-16 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-4">
              <Package className="h-8 w-8 text-muted-foreground" />
            </div>
            <h2 className="text-xl font-bold font-display text-foreground mb-2">
              Order not found
            </h2>
            <p className="text-muted-foreground text-sm mb-6">
              We couldn't find order #{orderId}. It may have been removed or you
              may not have access.
            </p>
            <Link to="/orders">
              <Button data-ocid="order-detail.back_button">
                View All Orders
              </Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-5">
            <nav
              className="flex items-center gap-1.5 text-sm text-muted-foreground"
              aria-label="Breadcrumb"
              data-ocid="order-detail.breadcrumb"
            >
              <Link
                to="/orders"
                className="hover:text-foreground transition-smooth"
              >
                Orders
              </Link>
              <span>/</span>
              <span className="text-foreground font-medium">
                Order #{order.id.toString().padStart(6, "0")}
              </span>
            </nav>

            <div
              className="bg-card rounded-2xl border border-border p-6"
              data-ocid="order-detail.header"
            >
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <Hash className="h-4 w-4 text-muted-foreground" />
                    <h1 className="text-xl font-bold font-display text-foreground">
                      Order {order.id.toString().padStart(6, "0")}
                    </h1>
                  </div>
                  <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    <CalendarDays className="h-3.5 w-3.5" />
                    <span>Placed on {formatDate(order.createdAt)}</span>
                  </div>
                </div>
                <Badge
                  variant="outline"
                  className={`text-xs font-medium px-2.5 py-0.5 border ${STATUS_CONFIG[order.status].className}`}
                >
                  {STATUS_CONFIG[order.status].label}
                </Badge>
              </div>
            </div>

            <div
              className="bg-card rounded-2xl border border-border overflow-hidden"
              data-ocid="order-detail.items_table"
            >
              <div className="px-6 py-4 border-b border-border bg-muted/30">
                <h2 className="font-semibold text-foreground text-sm">
                  Items Ordered
                </h2>
              </div>
              <div className="px-6">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="py-3 pr-4 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                        Product
                      </th>
                      <th className="py-3 pr-4 text-right text-xs font-medium text-muted-foreground uppercase tracking-wider">
                        Unit Price
                      </th>
                      <th className="py-3 pr-4 text-right text-xs font-medium text-muted-foreground uppercase tracking-wider">
                        Qty
                      </th>
                      <th className="py-3 text-right text-xs font-medium text-muted-foreground uppercase tracking-wider">
                        Total
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {order.items.map((item, index) => (
                      <tr
                        key={item.productId.toString()}
                        className="border-b border-border last:border-0 hover:bg-muted/30 transition-smooth"
                        data-ocid={`order-detail.item.${index + 1}`}
                      >
                        <td className="py-4 pr-4">
                          <div className="flex items-center gap-3">
                            <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                              <Package className="h-4 w-4 text-primary" />
                            </div>
                            <span className="font-medium text-foreground text-sm">
                              {item.productName}
                            </span>
                          </div>
                        </td>
                        <td className="py-4 pr-4 text-sm text-muted-foreground text-right">
                          {formatCurrency(item.price)}
                        </td>
                        <td className="py-4 pr-4 text-sm text-muted-foreground text-right">
                          ×{Number(item.quantity)}
                        </td>
                        <td className="py-4 text-sm font-semibold text-foreground text-right">
                          {formatCurrency(item.price * item.quantity)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div
              className="bg-card rounded-2xl border border-border p-6"
              data-ocid="order-detail.summary"
            >
              <h2 className="font-semibold text-foreground text-sm mb-4">
                Order Summary
              </h2>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="text-foreground">
                    {formatCurrency(subtotal)}
                  </span>
                </div>
                {discount > 0n && (
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">
                      Discount applied
                    </span>
                    <span className="text-green-600 font-medium">
                      -{formatCurrency(discount)}
                    </span>
                  </div>
                )}
                <Separator className="my-2" />
                <div className="flex justify-between">
                  <span className="font-semibold text-foreground">Total</span>
                  <span className="font-bold text-lg text-foreground">
                    {formatCurrency(order.total)}
                  </span>
                </div>
              </div>
            </div>

            <div
              className="bg-card rounded-2xl border border-border p-6"
              data-ocid="order-detail.shipping"
            >
              <div className="flex items-center gap-2 mb-4">
                <Truck className="h-4 w-4 text-muted-foreground" />
                <h2 className="font-semibold text-foreground text-sm">
                  Shipping Information
                </h2>
              </div>
              <div className="flex items-start gap-3 rounded-xl bg-muted/40 p-4">
                <MapPin className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                <div className="text-sm text-muted-foreground">
                  <p className="font-medium text-foreground mb-0.5">
                    Delivery address
                  </p>
                  <p>Shipping details will appear here once confirmed.</p>
                  {(order.status === OrderStatus.shipped ||
                    order.status === OrderStatus.delivered) && (
                    <p className="mt-1 text-primary font-medium">
                      Your package is on its way!
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
