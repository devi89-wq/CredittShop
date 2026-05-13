import { OrderStatus } from "@/backend";
import { Layout } from "@/components/Layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useOrders } from "@/hooks/useOrders";
import { Link } from "@tanstack/react-router";
import {
  CalendarDays,
  ChevronRight,
  Hash,
  Package,
  ShoppingBag,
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

export default function Orders() {
  const { data: orders, isLoading } = useOrders();

  return (
    <Layout>
      <div
        className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10"
        data-ocid="orders.page"
      >
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="h-9 w-9 rounded-xl bg-primary/10 flex items-center justify-center">
              <ShoppingBag className="h-5 w-5 text-primary" />
            </div>
            <h1 className="text-2xl font-bold font-display text-foreground">
              Order History
            </h1>
          </div>
          <p className="text-muted-foreground text-sm ml-12">
            Track and manage all your past purchases.
          </p>
        </div>

        <div
          className="bg-card rounded-2xl border border-border shadow-sm overflow-hidden"
          data-ocid="orders.list"
        >
          {isLoading ? (
            <div data-ocid="orders.loading_state">
              {Array.from({ length: 4 }, (_, i) => i).map((i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: skeleton loading placeholder
                <div
                  key={i}
                  className="flex items-center gap-4 p-5 border-b border-border last:border-0"
                >
                  <div className="hidden sm:flex flex-col gap-1.5 flex-1 min-w-0">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                  <Skeleton className="h-4 w-16 flex-1 sm:flex-none" />
                  <Skeleton className="h-4 w-12" />
                  <Skeleton className="h-6 w-20 rounded-full" />
                  <Skeleton className="h-4 w-4" />
                </div>
              ))}
            </div>
          ) : !orders || orders.length === 0 ? (
            <div
              className="flex flex-col items-center justify-center py-20 px-6 text-center"
              data-ocid="orders.empty_state"
            >
              <div className="h-16 w-16 rounded-2xl bg-muted flex items-center justify-center mb-4">
                <Package className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2">
                No orders yet
              </h3>
              <p className="text-muted-foreground text-sm max-w-xs mb-6">
                You haven't placed any orders. Browse our products and make your
                first purchase.
              </p>
              <Link to="/products" search={{ category: undefined }}>
                <Button data-ocid="orders.empty_state.link">
                  Browse Products
                </Button>
              </Link>
            </div>
          ) : (
            <div>
              <div className="hidden md:flex items-center gap-4 px-5 py-3 bg-muted/40 border-b border-border text-xs font-medium text-muted-foreground uppercase tracking-wider">
                <div className="hidden sm:block w-10" />
                <div className="flex-1">Order</div>
                <div className="w-16">Items</div>
                <div className="w-20 text-right">Total</div>
                <div className="w-24 text-center">Status</div>
                <div className="w-4" />
              </div>
              {orders.map((order, index) => {
                const itemCount = order.items.reduce(
                  (sum, item) => sum + Number(item.quantity),
                  0,
                );
                const ms = Number(order.createdAt) / 1_000_000;
                const dateStr = new Intl.DateTimeFormat("en-US", {
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                }).format(new Date(ms));
                const totalStr = new Intl.NumberFormat("en-US", {
                  style: "currency",
                  currency: "USD",
                }).format(Number(order.total) / 100);
                const statusCfg = STATUS_CONFIG[order.status];
                return (
                  <Link
                    key={order.id.toString()}
                    to="/orders/$orderId"
                    params={{ orderId: order.id.toString() }}
                    data-ocid={`orders.item.${index + 1}`}
                    className="flex items-center gap-4 p-5 border-b border-border last:border-0 hover:bg-muted/40 transition-smooth group cursor-pointer"
                  >
                    <div className="hidden sm:flex h-10 w-10 rounded-xl bg-primary/10 items-center justify-center shrink-0">
                      <Package className="h-5 w-5 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <Hash className="h-3.5 w-3.5 text-muted-foreground" />
                        <span className="font-semibold text-foreground font-mono text-sm">
                          {order.id.toString().padStart(6, "0")}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <CalendarDays className="h-3 w-3" />
                        <span>{dateStr}</span>
                      </div>
                    </div>
                    <div className="hidden md:block text-sm text-muted-foreground shrink-0 w-16">
                      {itemCount} {itemCount === 1 ? "item" : "items"}
                    </div>
                    <div className="text-sm font-semibold text-foreground shrink-0 w-20 text-right">
                      {totalStr}
                    </div>
                    <div className="shrink-0 w-24 flex justify-center">
                      <Badge
                        variant="outline"
                        className={`text-xs font-medium px-2.5 py-0.5 border ${statusCfg.className}`}
                      >
                        {statusCfg.label}
                      </Badge>
                    </div>
                    <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-foreground group-hover:translate-x-0.5 transition-smooth shrink-0" />
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
