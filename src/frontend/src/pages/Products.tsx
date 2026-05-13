import type { Product, ProductsPage } from "@/backend";
import { Layout } from "@/components/Layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/use-auth";
import { useLaravelActor } from "@/hooks/use-laravel-actor";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowDownUp,
  ChevronLeft,
  ChevronRight,
  Filter,
  Package,
  Search,
  ShoppingCart,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

const PAGE_SIZE = 12;

const CATEGORIES = [
  "All",
  "Electronics",
  "Clothing",
  "Home",
  "Sports",
  "Books",
];

const SORT_OPTIONS = [
  { value: "default", label: "Default" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
  { value: "newest", label: "Newest First" },
] as const;

type SortOption = (typeof SORT_OPTIONS)[number]["value"];

function ProductCardSkeleton() {
  return (
    <Card className="overflow-hidden">
      <Skeleton className="h-52 w-full rounded-none" />
      <CardContent className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-5 w-16 rounded-full" />
        </div>
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-2/3" />
        <div className="flex items-center justify-between pt-1">
          <Skeleton className="h-6 w-20" />
          <Skeleton className="h-3 w-16" />
        </div>
        <Skeleton className="h-9 w-full mt-1" />
      </CardContent>
    </Card>
  );
}

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

// Deterministic image from picsum based on product id
function productImage(id: bigint, w = 400, h = 300): string {
  const seed = Number(id % 1000n);
  return `https://picsum.photos/seed/${seed}/${w}/${h}`;
}

export default function Products() {
  const { actor, isFetching } = useLaravelActor();
  const { isAuthenticated, login } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  // Read category from URL search param
  const searchParams =
    typeof window !== "undefined"
      ? new URLSearchParams(window.location.search)
      : new URLSearchParams();
  const urlCategory = searchParams.get("category") ?? "All";

  const [page, setPage] = useState(1n);
  const [searchInput, setSearchInput] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>(
    CATEGORIES.includes(urlCategory) ? urlCategory : "All",
  );
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [sort, setSort] = useState<SortOption>("default");
  const [showFilters, setShowFilters] = useState(false);

  const debouncedSearch = useDebounce(searchInput, 300);

  // Sync URL category param on mount
  const didSyncRef = useRef(false);
  useEffect(() => {
    if (didSyncRef.current) return;
    didSyncRef.current = true;
    const param = new URLSearchParams(window.location.search).get("category");
    if (param && CATEGORIES.includes(param)) {
      setSelectedCategory(param);
    }
  }, []);

  // Paginated products
  const { data: productsPage, isLoading: pageLoading } = useQuery<ProductsPage>(
    {
      queryKey: ["products", "page", page],
      queryFn: async () => {
        if (!actor)
          return {
            items: [],
            total: 0n,
            page: 1n,
            pageSize: BigInt(PAGE_SIZE),
          };
        return actor.getProducts(page, BigInt(PAGE_SIZE));
      },
      enabled: !!actor && !isFetching,
    },
  );

  // Search query — debounced
  const { data: searchResults, isFetching: searching } = useQuery<Product[]>({
    queryKey: ["products", "search", debouncedSearch],
    queryFn: async () => {
      if (!actor || !debouncedSearch.trim()) return [];
      return actor.searchProducts(debouncedSearch.trim());
    },
    enabled: !!actor && !isFetching && debouncedSearch.trim().length > 1,
  });

  // Category query
  const { data: categoryResults, isFetching: catFetching } = useQuery<
    Product[]
  >({
    queryKey: ["products", "category", selectedCategory],
    queryFn: async () => {
      if (!actor || selectedCategory === "All") return [];
      return actor.getProductsByCategory(selectedCategory);
    },
    enabled: !!actor && !isFetching && selectedCategory !== "All",
  });

  // Add to cart mutation
  const addToCartMutation = useMutation({
    mutationFn: async (productId: bigint) => {
      if (!actor) throw new Error("Not connected");
      return actor.addToCart(productId, 1n);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cart"] });
      toast.success("Added to cart");
    },
    onError: () => {
      toast.error("Failed to add to cart");
    },
  });

  const rawProducts: Product[] = useMemo(() => {
    if (debouncedSearch.trim().length > 1) return searchResults ?? [];
    if (selectedCategory !== "All") return categoryResults ?? [];
    return productsPage?.items ?? [];
  }, [
    debouncedSearch,
    searchResults,
    selectedCategory,
    categoryResults,
    productsPage,
  ]);

  // Apply price filter + sort
  const displayProducts = useMemo(() => {
    let items = [...rawProducts];
    const min = minPrice ? Number.parseFloat(minPrice) * 100 : null;
    const max = maxPrice ? Number.parseFloat(maxPrice) * 100 : null;
    if (min !== null) items = items.filter((p) => Number(p.price) >= min);
    if (max !== null) items = items.filter((p) => Number(p.price) <= max);
    if (sort === "price_asc")
      items.sort((a, b) => Number(a.price) - Number(b.price));
    else if (sort === "price_desc")
      items.sort((a, b) => Number(b.price) - Number(a.price));
    else if (sort === "newest")
      items.sort((a, b) => Number(b.createdAt) - Number(a.createdAt));
    return items;
  }, [rawProducts, minPrice, maxPrice, sort]);

  const isFiltered =
    debouncedSearch.trim().length > 1 || selectedCategory !== "All";
  const totalPages = productsPage
    ? Math.ceil(Number(productsPage.total) / PAGE_SIZE)
    : 1;
  const isLoading =
    pageLoading ||
    (debouncedSearch.trim().length > 1 && searching) ||
    (selectedCategory !== "All" && catFetching);

  function handleCategoryChange(cat: string) {
    setSelectedCategory(cat);
    setPage(1n);
    // Sync URL
    const params = new URLSearchParams(window.location.search);
    if (cat === "All") params.delete("category");
    else params.set("category", cat);
    const newUrl = `${window.location.pathname}${params.toString() ? `?${params.toString()}` : ""}`;
    window.history.replaceState(null, "", newUrl);
  }

  function handleAddToCart(e: React.MouseEvent, product: Product) {
    e.stopPropagation();
    if (!isAuthenticated) {
      toast.info("Sign in to add items to your cart", {
        action: { label: "Sign In", onClick: login },
      });
      return;
    }
    addToCartMutation.mutate(product.id);
  }

  const hasActiveFilters =
    selectedCategory !== "All" ||
    searchInput.trim().length > 0 ||
    minPrice !== "" ||
    maxPrice !== "";

  function clearFilters() {
    setSearchInput("");
    setSelectedCategory("All");
    setMinPrice("");
    setMaxPrice("");
    setSort("default");
    window.history.replaceState(null, "", window.location.pathname);
  }

  return (
    <Layout>
      <div className="bg-card border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <h1 className="font-display text-3xl font-bold text-foreground">
            Product Catalog
          </h1>
          <p className="text-muted-foreground mt-1">
            Discover products available with your credit profile
          </p>
        </div>
      </div>

      <div
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8"
        data-ocid="products.page"
      >
        {/* Search + Sort bar */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
            {searching && debouncedSearch.trim().length > 1 ? (
              <span className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            ) : searchInput ? (
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                onClick={() => setSearchInput("")}
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            ) : null}
            <Input
              placeholder="Search products…"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPage(1n);
              }}
              className="pl-9 pr-9"
              data-ocid="products.search_input"
            />
          </div>

          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-2 h-10 px-4"
              onClick={() => setShowFilters((v) => !v)}
              data-ocid="products.filter_toggle"
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span className="hidden sm:inline">Filters</span>
              {hasActiveFilters && (
                <span className="w-1.5 h-1.5 rounded-full bg-primary" />
              )}
            </Button>

            <div className="relative">
              <ArrowDownUp className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as SortOption)}
                className="h-10 pl-9 pr-3 text-sm bg-card border border-input rounded-md text-foreground focus:outline-none focus:ring-2 focus:ring-ring appearance-none cursor-pointer"
                data-ocid="products.sort_select"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Category tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-4 scrollbar-hide">
          <Filter className="w-3.5 h-3.5 text-muted-foreground shrink-0 mr-1" />
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => handleCategoryChange(cat)}
              className={`px-3.5 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors duration-200 ${
                selectedCategory === cat
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "bg-muted text-muted-foreground hover:text-foreground hover:bg-secondary"
              }`}
              data-ocid={`products.category_filter.${cat.toLowerCase()}`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Expandable filter panel */}
        {showFilters && (
          <div
            className="bg-card border border-border rounded-xl p-5 mb-6 grid sm:grid-cols-2 gap-5"
            data-ocid="products.filter_panel"
          >
            <div className="space-y-2">
              <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Price Range
              </Label>
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">
                    $
                  </span>
                  <Input
                    type="number"
                    placeholder="Min"
                    value={minPrice}
                    onChange={(e) => setMinPrice(e.target.value)}
                    className="pl-6"
                    min="0"
                    data-ocid="products.price_min_input"
                  />
                </div>
                <span className="text-muted-foreground text-sm">–</span>
                <div className="relative flex-1">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">
                    $
                  </span>
                  <Input
                    type="number"
                    placeholder="Max"
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    className="pl-6"
                    min="0"
                    data-ocid="products.price_max_input"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-end">
              {hasActiveFilters && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={clearFilters}
                  className="gap-1.5 text-muted-foreground hover:text-destructive"
                  data-ocid="products.clear_filters_button"
                >
                  <X className="w-3.5 h-3.5" />
                  Clear all filters
                </Button>
              )}
            </div>
          </div>
        )}

        {/* Results count */}
        {!isLoading && (
          <div className="flex items-center justify-between mb-5">
            <p className="text-sm text-muted-foreground">
              {displayProducts.length > 0
                ? `${displayProducts.length} product${displayProducts.length !== 1 ? "s" : ""} found`
                : null}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs text-primary hover:underline"
                data-ocid="products.clear_inline_button"
              >
                Clear filters
              </button>
            )}
          </div>
        )}

        {/* Product Grid */}
        {isLoading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {Array.from({ length: 8 }, (_, i) => i).map((i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: skeleton loading placeholder
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        ) : displayProducts.length === 0 ? (
          <div
            className="flex flex-col items-center justify-center py-28 gap-4 bg-card rounded-2xl border border-border"
            data-ocid="products.empty_state"
          >
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center">
              <Package className="w-8 h-8 text-muted-foreground" />
            </div>
            <div className="text-center">
              <p className="text-lg font-semibold text-foreground">
                No products found
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                Try adjusting your search or filters
              </p>
            </div>
            {hasActiveFilters && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={clearFilters}
                data-ocid="products.empty_state_clear_button"
              >
                Clear filters
              </Button>
            )}
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {displayProducts.map((product, i) => (
              <Card
                key={product.id.toString()}
                className="overflow-hidden hover:shadow-md transition-all duration-200 cursor-pointer group border border-border bg-card"
                data-ocid={`products.item.${i + 1}`}
                onClick={() =>
                  navigate({
                    to: "/products/$productId",
                    params: { productId: product.id.toString() },
                  })
                }
              >
                <div className="h-52 overflow-hidden bg-muted">
                  <img
                    src={product.imageUrl || productImage(product.id)}
                    alt={product.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = productImage(
                        product.id,
                      );
                    }}
                  />
                </div>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <h3 className="font-medium text-foreground text-sm line-clamp-2 leading-snug min-w-0">
                      {product.name}
                    </h3>
                    <Badge
                      variant="secondary"
                      className="shrink-0 text-xs font-medium"
                    >
                      {product.category}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-2 mb-3">
                    {product.description}
                  </p>
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-display font-bold text-lg text-foreground">
                      ${(Number(product.price) / 100).toFixed(2)}
                    </span>
                    <span
                      className={`text-xs font-medium ${
                        product.stock > 0n
                          ? "text-muted-foreground"
                          : "text-destructive"
                      }`}
                    >
                      {product.stock > 0n
                        ? `${product.stock} in stock`
                        : "Out of stock"}
                    </span>
                  </div>

                  {isAuthenticated ? (
                    <Button
                      type="button"
                      className="w-full gap-2"
                      size="sm"
                      disabled={
                        product.stock === 0n || addToCartMutation.isPending
                      }
                      onClick={(e) => handleAddToCart(e, product)}
                      data-ocid={`products.add_to_cart_button.${i + 1}`}
                    >
                      <ShoppingCart className="w-3.5 h-3.5" />
                      Add to Cart
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full gap-2"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate({
                          to: "/products/$productId",
                          params: { productId: product.id.toString() },
                        });
                      }}
                      data-ocid={`products.view_details_button.${i + 1}`}
                    >
                      View Details
                    </Button>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Pagination */}
        {!isFiltered && totalPages > 1 && (
          <div className="flex items-center justify-center gap-3 mt-10">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setPage((p) => (p > 1n ? p - 1n : 1n));
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              disabled={page <= 1n}
              data-ocid="products.pagination_prev"
            >
              <ChevronLeft className="w-4 h-4 mr-1" />
              Previous
            </Button>
            <div className="flex items-center gap-1">
              {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
                const p = i + 1;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => {
                      setPage(BigInt(p));
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className={`w-8 h-8 rounded-md text-sm font-medium transition-colors ${
                      Number(page) === p
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:bg-muted"
                    }`}
                    data-ocid={`products.pagination_page.${p}`}
                  >
                    {p}
                  </button>
                );
              })}
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setPage((p) => p + 1n);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              disabled={Number(page) >= totalPages}
              data-ocid="products.pagination_next"
            >
              Next
              <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </div>
        )}
      </div>
    </Layout>
  );
}
