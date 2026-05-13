import { createActor } from "@/backend";
import type {
  CreateProductRequest,
  Order,
  Product,
  UpdateProductRequest,
} from "@/backend";
import { OrderStatus } from "@/backend";
import { Layout } from "@/components/Layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/use-auth";
import { useLaravelActor } from "@/hooks/use-laravel-actor";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Package,
  Pencil,
  Plus,
  ShieldAlert,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

const STATUS_OPTIONS: OrderStatus[] = [
  OrderStatus.pending,
  OrderStatus.processing,
  OrderStatus.shipped,
  OrderStatus.delivered,
  OrderStatus.cancelled,
  OrderStatus.paid,
];

const STATUS_COLORS: Record<OrderStatus, string> = {
  [OrderStatus.pending]: "bg-yellow-100 text-yellow-800 border-yellow-200",
  [OrderStatus.processing]: "bg-blue-100 text-blue-800 border-blue-200",
  [OrderStatus.shipped]: "bg-purple-100 text-purple-800 border-purple-200",
  [OrderStatus.delivered]: "bg-green-100 text-green-800 border-green-200",
  [OrderStatus.cancelled]: "bg-red-100 text-red-800 border-red-200",
  [OrderStatus.paid]: "bg-teal-100 text-teal-800 border-teal-200",
};

const EMPTY_CREATE: CreateProductRequest = {
  name: "",
  description: "",
  price: 0n,
  stock: 0n,
  imageUrl: "",
  category: "",
};

function truncatePrincipal(p: string): string {
  if (p.length <= 16) return p;
  return `${p.slice(0, 8)}…${p.slice(-6)}`;
}

function formatDate(ns: bigint): string {
  const ms = Number(ns / 1_000_000n);
  return new Date(ms).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

// ---- Product Form (shared between create & edit) ----
interface ProductFormProps {
  values: CreateProductRequest & { isActive?: boolean };
  onChange: (v: CreateProductRequest & { isActive?: boolean }) => void;
  prefix: string;
}
function ProductForm({ values, onChange, prefix }: ProductFormProps) {
  return (
    <div className="space-y-4">
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="space-y-1">
          <Label>Name</Label>
          <Input
            value={values.name}
            onChange={(e) => onChange({ ...values, name: e.target.value })}
            placeholder="Product name"
            data-ocid={`${prefix}.name_input`}
          />
        </div>
        <div className="space-y-1">
          <Label>Category</Label>
          <Input
            value={values.category}
            onChange={(e) => onChange({ ...values, category: e.target.value })}
            placeholder="Electronics, Fashion…"
            data-ocid={`${prefix}.category_input`}
          />
        </div>
        <div className="space-y-1">
          <Label>Price (cents)</Label>
          <Input
            type="number"
            value={values.price.toString()}
            onChange={(e) =>
              onChange({ ...values, price: BigInt(e.target.value || "0") })
            }
            placeholder="1999 = $19.99"
            data-ocid={`${prefix}.price_input`}
          />
        </div>
        <div className="space-y-1">
          <Label>Stock</Label>
          <Input
            type="number"
            value={values.stock.toString()}
            onChange={(e) =>
              onChange({ ...values, stock: BigInt(e.target.value || "0") })
            }
            placeholder="100"
            data-ocid={`${prefix}.stock_input`}
          />
        </div>
      </div>
      <div className="space-y-1">
        <Label>Description</Label>
        <Input
          value={values.description}
          onChange={(e) => onChange({ ...values, description: e.target.value })}
          placeholder="Short product description"
          data-ocid={`${prefix}.description_input`}
        />
      </div>
      <div className="space-y-1">
        <Label>Image URL</Label>
        <Input
          value={values.imageUrl}
          onChange={(e) => onChange({ ...values, imageUrl: e.target.value })}
          placeholder="https://…"
          data-ocid={`${prefix}.image_input`}
        />
      </div>
      {values.isActive !== undefined && (
        <div className="flex items-center gap-3">
          <Switch
            checked={values.isActive}
            onCheckedChange={(checked) =>
              onChange({ ...values, isActive: checked })
            }
            data-ocid={`${prefix}.active_switch`}
          />
          <Label>Active</Label>
        </div>
      )}
    </div>
  );
}

// ---- Products Management ----
function ProductsTab({
  actor,
  enabled,
}: {
  actor: ReturnType<typeof createActor> | null;
  enabled: boolean;
}) {
  const queryClient = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Product | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  const [createForm, setCreateForm] =
    useState<CreateProductRequest>(EMPTY_CREATE);
  const [editForm, setEditForm] = useState<
    UpdateProductRequest & { isActive: boolean }
  >({
    id: 0n,
    name: "",
    description: "",
    price: 0n,
    stock: 0n,
    imageUrl: "",
    category: "",
    isActive: true,
  });

  const { data: products = [], isLoading } = useQuery<Product[]>({
    queryKey: ["admin", "products"],
    queryFn: async () => {
      if (!actor) return [];
      const page = await actor.getProducts(1n, 100n);
      return page.items;
    },
    enabled,
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("Not connected");
      return actor.createProduct(createForm);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "products"] });
      toast.success("Product created!");
      setCreateForm(EMPTY_CREATE);
      setCreateOpen(false);
    },
    onError: () => toast.error("Failed to create product"),
  });

  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("Not connected");
      return actor.updateProduct(editForm);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "products"] });
      toast.success("Product updated!");
      setEditTarget(null);
    },
    onError: () => toast.error("Failed to update product"),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: bigint) => {
      if (!actor) throw new Error("Not connected");
      return actor.deleteProduct(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "products"] });
      toast.success("Product deleted");
      setDeleteTarget(null);
    },
    onError: () => toast.error("Failed to delete product"),
  });

  function openEdit(product: Product) {
    setEditForm({
      id: product.id,
      name: product.name,
      description: product.description,
      price: product.price,
      stock: product.stock,
      imageUrl: product.imageUrl,
      category: product.category,
      isActive: product.isActive,
    });
    setEditTarget(product);
  }

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="font-display flex items-center gap-2">
            <Package className="w-5 h-5" /> Products
          </CardTitle>
          <Button
            size="sm"
            className="gap-1"
            onClick={() => setCreateOpen(true)}
            data-ocid="admin.add_product_button"
          >
            <Plus className="w-4 h-4" /> Add Product
          </Button>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <p
              className="text-muted-foreground text-center py-12"
              data-ocid="admin.products_empty_state"
            >
              No products yet. Add your first product.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-3 px-2 text-muted-foreground font-medium">
                      Image
                    </th>
                    <th className="text-left py-3 px-2 text-muted-foreground font-medium">
                      Name
                    </th>
                    <th className="text-left py-3 px-2 text-muted-foreground font-medium hidden md:table-cell">
                      Category
                    </th>
                    <th className="text-right py-3 px-2 text-muted-foreground font-medium">
                      Price
                    </th>
                    <th className="text-right py-3 px-2 text-muted-foreground font-medium hidden sm:table-cell">
                      Stock
                    </th>
                    <th className="text-center py-3 px-2 text-muted-foreground font-medium hidden sm:table-cell">
                      Status
                    </th>
                    <th className="text-right py-3 px-2 text-muted-foreground font-medium">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((product, i) => (
                    <tr
                      key={product.id.toString()}
                      className="border-b border-border/60 hover:bg-muted/30 transition-colors"
                      data-ocid={`admin.product_item.${i + 1}`}
                    >
                      <td className="py-3 px-2">
                        <div className="w-10 h-10 rounded-md bg-muted overflow-hidden flex-shrink-0">
                          {product.imageUrl ? (
                            <img
                              src={product.imageUrl}
                              alt={product.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                              <Package className="w-4 h-4" />
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-2">
                        <p className="font-medium text-foreground truncate max-w-[160px]">
                          {product.name}
                        </p>
                      </td>
                      <td className="py-3 px-2 hidden md:table-cell">
                        <span className="text-muted-foreground">
                          {product.category}
                        </span>
                      </td>
                      <td className="py-3 px-2 text-right font-mono text-foreground">
                        ${(Number(product.price) / 100).toFixed(2)}
                      </td>
                      <td className="py-3 px-2 text-right text-foreground hidden sm:table-cell">
                        {product.stock.toString()}
                      </td>
                      <td className="py-3 px-2 text-center hidden sm:table-cell">
                        <Badge
                          variant="outline"
                          className={
                            product.isActive
                              ? "bg-green-50 text-green-700 border-green-200"
                              : "bg-muted text-muted-foreground"
                          }
                        >
                          {product.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </td>
                      <td className="py-3 px-2">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-foreground"
                            onClick={() => openEdit(product)}
                            data-ocid={`admin.product_edit_button.${i + 1}`}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-destructive"
                            onClick={() => setDeleteTarget(product)}
                            data-ocid={`admin.product_delete_button.${i + 1}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent
          className="max-w-lg"
          data-ocid="admin.create_product_dialog"
        >
          <DialogHeader>
            <DialogTitle className="font-display">Add Product</DialogTitle>
          </DialogHeader>
          <ProductForm
            values={createForm}
            onChange={setCreateForm}
            prefix="admin.create_product"
          />
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setCreateOpen(false)}
              data-ocid="admin.create_product_cancel_button"
            >
              Cancel
            </Button>
            <Button
              onClick={() => createMutation.mutate()}
              disabled={createMutation.isPending || !createForm.name}
              data-ocid="admin.create_product_submit_button"
            >
              {createMutation.isPending ? "Saving…" : "Create Product"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={!!editTarget} onOpenChange={() => setEditTarget(null)}>
        <DialogContent
          className="max-w-lg"
          data-ocid="admin.edit_product_dialog"
        >
          <DialogHeader>
            <DialogTitle className="font-display">Edit Product</DialogTitle>
          </DialogHeader>
          <ProductForm
            values={editForm}
            onChange={(v) =>
              setEditForm({
                ...v,
                id: editForm.id,
                isActive: v.isActive ?? true,
              })
            }
            prefix="admin.edit_product"
          />
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setEditTarget(null)}
              data-ocid="admin.edit_product_cancel_button"
            >
              Cancel
            </Button>
            <Button
              onClick={() => updateMutation.mutate()}
              disabled={updateMutation.isPending || !editForm.name}
              data-ocid="admin.edit_product_submit_button"
            >
              {updateMutation.isPending ? "Saving…" : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm Dialog */}
      <Dialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
        <DialogContent
          className="max-w-sm"
          data-ocid="admin.delete_product_dialog"
        >
          <DialogHeader>
            <DialogTitle className="font-display">Delete Product</DialogTitle>
          </DialogHeader>
          <p className="text-muted-foreground text-sm">
            Are you sure you want to delete{" "}
            <span className="font-semibold text-foreground">
              {deleteTarget?.name}
            </span>
            ? This action cannot be undone.
          </p>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              data-ocid="admin.delete_product_cancel_button"
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() =>
                deleteTarget && deleteMutation.mutate(deleteTarget.id)
              }
              disabled={deleteMutation.isPending}
              data-ocid="admin.delete_product_confirm_button"
            >
              {deleteMutation.isPending ? "Deleting…" : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

// ---- Orders Management ----
function OrdersTab({
  actor,
  enabled,
}: {
  actor: ReturnType<typeof createActor> | null;
  enabled: boolean;
}) {
  const queryClient = useQueryClient();

  const { data: allOrders = [], isLoading } = useQuery<Order[]>({
    queryKey: ["admin", "orders"],
    queryFn: async () => (actor ? actor.getAllOrders() : []),
    enabled,
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({
      orderId,
      status,
    }: { orderId: bigint; status: OrderStatus }) => {
      if (!actor) throw new Error("Not connected");
      return actor.updateOrderStatus(orderId, status);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "orders"] });
      toast.success("Order status updated");
    },
    onError: () => toast.error("Failed to update status"),
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-display flex items-center gap-2">
          <ShoppingBag className="w-5 h-5" /> All Orders
        </CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        ) : allOrders.length === 0 ? (
          <p
            className="text-muted-foreground text-center py-12"
            data-ocid="admin.orders_empty_state"
          >
            No orders yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">
                    Order ID
                  </th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium hidden md:table-cell">
                    User
                  </th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium hidden sm:table-cell">
                    Date
                  </th>
                  <th className="text-right py-3 px-2 text-muted-foreground font-medium">
                    Total
                  </th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium hidden sm:table-cell">
                    Current Status
                  </th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">
                    Update Status
                  </th>
                </tr>
              </thead>
              <tbody>
                {allOrders.map((order, i) => (
                  <tr
                    key={order.id.toString()}
                    className="border-b border-border/60 hover:bg-muted/30 transition-colors"
                    data-ocid={`admin.order_item.${i + 1}`}
                  >
                    <td className="py-3 px-2">
                      <span className="font-mono text-foreground font-medium">
                        #{order.id.toString()}
                      </span>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {order.items.length} item
                        {order.items.length !== 1 ? "s" : ""}
                      </p>
                    </td>
                    <td className="py-3 px-2 hidden md:table-cell">
                      <span
                        className="font-mono text-xs text-muted-foreground"
                        title={order.userId.toString()}
                      >
                        {truncatePrincipal(order.userId.toString())}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-muted-foreground hidden sm:table-cell">
                      {formatDate(order.createdAt)}
                    </td>
                    <td className="py-3 px-2 text-right font-mono text-foreground font-medium">
                      ${(Number(order.total) / 100).toFixed(2)}
                    </td>
                    <td className="py-3 px-2 hidden sm:table-cell">
                      <Badge
                        variant="outline"
                        className={`capitalize text-xs ${STATUS_COLORS[order.status]}`}
                      >
                        {order.status}
                      </Badge>
                    </td>
                    <td className="py-3 px-2">
                      <Select
                        defaultValue={order.status}
                        onValueChange={(val) =>
                          updateStatusMutation.mutate({
                            orderId: order.id,
                            status: val as OrderStatus,
                          })
                        }
                      >
                        <SelectTrigger
                          className="w-36 h-8 text-xs"
                          data-ocid={`admin.order_status_select.${i + 1}`}
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {STATUS_OPTIONS.map((s) => (
                            <SelectItem
                              key={s}
                              value={s}
                              className="capitalize text-xs"
                            >
                              {s}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ---- Main Admin Page ----
export default function Admin() {
  const { actor, isFetching } = useLaravelActor();
  const { isAuthenticated } = useAuth();

  const { data: isAdminUser, isLoading: adminLoading } = useQuery<boolean>({
    queryKey: ["isAdmin"],
    queryFn: async () => (actor ? actor.isAdmin() : false),
    enabled: !!actor && !isFetching && isAuthenticated,
  });

  if (adminLoading || (!isAdminUser && isFetching)) {
    return (
      <Layout>
        <div className="max-w-6xl mx-auto px-4 py-16 space-y-4">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-10 w-80" />
          <Skeleton className="h-96 w-full" />
        </div>
      </Layout>
    );
  }

  if (!isAdminUser) {
    return (
      <Layout>
        <div
          className="flex flex-col items-center justify-center py-32 gap-4"
          data-ocid="admin.access_denied"
        >
          <div className="w-20 h-20 rounded-2xl bg-destructive/10 flex items-center justify-center">
            <ShieldAlert className="w-10 h-10 text-destructive" />
          </div>
          <h2 className="font-display text-2xl font-bold text-foreground">
            Access Denied
          </h2>
          <p className="text-muted-foreground text-center max-w-xs">
            You don&apos;t have admin privileges to access this area.
          </p>
        </div>
      </Layout>
    );
  }

  const tabEnabled = !!actor && !isFetching && !!isAdminUser;

  return (
    <Layout>
      <div
        className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10"
        data-ocid="admin.page"
      >
        {/* Header */}
        <div className="mb-8">
          <h1 className="font-display text-3xl font-bold text-foreground">
            Admin Dashboard
          </h1>
          <p className="text-muted-foreground mt-1">
            Manage your store&apos;s products and orders
          </p>
        </div>

        <Tabs defaultValue="products">
          <TabsList className="mb-6">
            <TabsTrigger
              value="products"
              className="gap-2"
              data-ocid="admin.products_tab"
            >
              <Package className="w-4 h-4" /> Products
            </TabsTrigger>
            <TabsTrigger
              value="orders"
              className="gap-2"
              data-ocid="admin.orders_tab"
            >
              <ShoppingBag className="w-4 h-4" /> Orders
            </TabsTrigger>
          </TabsList>

          <TabsContent value="products">
            <ProductsTab actor={actor} enabled={tabEnabled} />
          </TabsContent>

          <TabsContent value="orders">
            <OrdersTab actor={actor} enabled={tabEnabled} />
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}
