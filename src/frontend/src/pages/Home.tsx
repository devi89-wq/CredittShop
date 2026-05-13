import type { Product, ProductsPage } from "@/backend";
import { Layout } from "@/components/Layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/use-auth";
import { useLaravelActor } from "@/hooks/use-laravel-actor";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  CreditCard,
  Dumbbell,
  Gift,
  Home as HomeIcon,
  Package,
  ShieldCheck,
  Shirt,
  Smartphone,
  TrendingUp,
} from "lucide-react";

const CATEGORIES = [
  {
    label: "Electronics",
    icon: Smartphone,
    color: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  },
  {
    label: "Clothing",
    icon: Shirt,
    color: "bg-purple-500/10 text-purple-600 dark:text-purple-400",
  },
  {
    label: "Home",
    icon: HomeIcon,
    color: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  },
  {
    label: "Sports",
    icon: Dumbbell,
    color: "bg-green-500/10 text-green-600 dark:text-green-400",
  },
  {
    label: "Books",
    icon: BookOpen,
    color: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
  },
];

const CREDIT_BENEFITS = [
  {
    icon: Award,
    title: "Earn Credit",
    description:
      "Every purchase earns credit rewards. Watch your purchasing power grow with every transaction you make.",
  },
  {
    icon: BarChart3,
    title: "Track Your Score",
    description:
      "Monitor your modeled credit score and read factor-level analysis tied to your real orders in this store.",
  },
  {
    icon: Gift,
    title: "Exclusive Deals",
    description:
      "Higher credit scores unlock exclusive discounts and early access to premium products and limited offers.",
  },
];

const PICSUM_SEEDS = [10, 42, 73, 99];

function ProductCardSkeleton() {
  return (
    <Card className="overflow-hidden">
      <Skeleton className="h-52 w-full rounded-none" />
      <CardContent className="p-5 space-y-3">
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
        <div className="flex items-center justify-between pt-1">
          <Skeleton className="h-6 w-20" />
          <Skeleton className="h-8 w-28" />
        </div>
      </CardContent>
    </Card>
  );
}

export default function Home() {
  const { isAuthenticated, login, isInitializing, isLoggingIn } = useAuth();
  const { actor, isFetching } = useLaravelActor();
  const navigate = useNavigate();

  const { data: productsPage, isLoading } = useQuery<ProductsPage>({
    queryKey: ["home", "featured-products"],
    queryFn: async () => {
      if (!actor) return { items: [], total: 0n, page: 1n, pageSize: 4n };
      return actor.getProducts(1n, 4n);
    },
    enabled: !!actor && !isFetching,
  });

  const featuredProducts: Product[] = productsPage?.items ?? [];

  return (
    <Layout>
      {/* Hero */}
      <section
        id="hero"
        className="relative bg-card border-b border-border overflow-hidden"
        data-ocid="home.hero_section"
      >
        <div className="absolute inset-0 bg-gradient-to-br from-primary/8 via-transparent to-accent/5 pointer-events-none" />
        <div className="absolute top-0 right-0 w-1/2 h-full bg-gradient-to-l from-primary/5 to-transparent pointer-events-none" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 lg:py-36">
          <div className="max-w-3xl">
            <Badge
              variant="secondary"
              className="mb-5 gap-1.5 text-xs font-medium"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              E-commerce credit profiles
            </Badge>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold text-foreground leading-tight mb-6">
              Shop with insight.{" "}
              <span className="text-primary">Shape your credit story.</span>
            </h1>
            <p className="text-lg sm:text-xl text-muted-foreground leading-relaxed mb-10 max-w-2xl">
              CreditShop uses technology to create and analyze a credit profile for each
              customer: checkout behavior updates modeled scores and limits, and your profile
              page explains what drives those signals—supporting fairer, data-aware commerce.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button
                asChild
                size="lg"
                className="gap-2 font-medium"
                data-ocid="home.browse_products_button"
              >
                <Link to="/products" search={{ category: undefined }}>
                  <Package className="w-4 h-4" />
                  Browse Products
                </Link>
              </Button>
              {!isAuthenticated && (
                <Button
                  variant="outline"
                  size="lg"
                  onClick={login}
                  disabled={isInitializing || isLoggingIn}
                  className="gap-2"
                  data-ocid="home.login_button"
                >
                  <CreditCard className="w-4 h-4" />
                  {isLoggingIn ? "Connecting…" : "View My Credit Profile"}
                </Button>
              )}
              {isAuthenticated && (
                <Button
                  variant="outline"
                  size="lg"
                  asChild
                  className="gap-2"
                  data-ocid="home.profile_button"
                >
                  <Link to="/profile">
                    <TrendingUp className="w-4 h-4" />
                    My Credit Profile
                  </Link>
                </Button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section
        id="featured"
        className="bg-background py-20"
        data-ocid="home.featured_section"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between mb-10">
            <div>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-foreground mb-2">
                Featured Products
              </h2>
              <p className="text-muted-foreground">
                Hand-picked items available with your credit profile
              </p>
            </div>
            <Button
              variant="ghost"
              asChild
              className="gap-1.5 hidden sm:flex"
              data-ocid="home.view_all_button"
            >
              <Link to="/products" search={{ category: undefined }}>
                View All <ArrowRight className="w-4 h-4" />
              </Link>
            </Button>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {isLoading
              ? Array.from({ length: 4 }, (_v, i) => i).map((i) => (
                  <ProductCardSkeleton key={i} />
                ))
              : featuredProducts.map((product, i) => {
                  const seed = PICSUM_SEEDS[i % PICSUM_SEEDS.length];
                  const imageUrl =
                    product.imageUrl ||
                    `https://picsum.photos/seed/${seed}/400/300`;
                  return (
                    <Card
                      key={product.id.toString()}
                      className="overflow-hidden hover:shadow-md transition-shadow duration-200 cursor-pointer group"
                      data-ocid={`home.featured_product.${i + 1}`}
                      onClick={() =>
                        navigate({
                          to: "/products/$productId",
                          params: { productId: product.id.toString() },
                        })
                      }
                    >
                      <div className="h-52 bg-muted overflow-hidden relative">
                        <img
                          src={imageUrl}
                          alt={product.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <Badge
                          variant="secondary"
                          className="absolute top-3 left-3 text-xs"
                        >
                          {product.category}
                        </Badge>
                      </div>
                      <CardContent className="p-5">
                        <h3 className="font-medium text-foreground line-clamp-1 leading-snug mb-1">
                          {product.name}
                        </h3>
                        <p className="text-xs text-muted-foreground line-clamp-2 mb-4">
                          {product.description}
                        </p>
                        <div className="flex items-center justify-between">
                          <span className="font-display font-bold text-lg text-foreground">
                            ${(Number(product.price) / 100).toFixed(2)}
                          </span>
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-xs gap-1"
                            data-ocid={`home.view_product_button.${i + 1}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate({
                                to: "/products/$productId",
                                params: { productId: product.id.toString() },
                              });
                            }}
                          >
                            View Details
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
          </div>

          <div className="mt-8 flex justify-center sm:hidden">
            <Button
              variant="outline"
              asChild
              className="gap-2"
              data-ocid="home.view_all_mobile_button"
            >
              <Link to="/products" search={{ category: undefined }}>
                View All Products <ArrowRight className="w-4 h-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section
        id="categories"
        className="bg-muted/30 border-y border-border py-20"
        data-ocid="home.categories_section"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-foreground mb-3">
              Shop by Category
            </h2>
            <p className="text-muted-foreground">
              Browse our curated product collections
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.label}
                type="button"
                onClick={() =>
                  navigate({ to: "/products", search: { category: cat.label } })
                }
                data-ocid={`home.category_tile.${cat.label.toLowerCase()}`}
                className="group flex flex-col items-center gap-4 p-6 rounded-xl bg-card border border-border hover:border-primary/40 hover:shadow-md transition-all duration-200 cursor-pointer w-full text-left"
              >
                <div
                  className={`w-14 h-14 rounded-2xl flex items-center justify-center ${cat.color} group-hover:scale-110 transition-transform duration-200`}
                >
                  <cat.icon className="w-7 h-7" />
                </div>
                <span className="font-medium text-foreground text-sm text-center">
                  {cat.label}
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Credit Benefits */}
      <section
        id="benefits"
        className="bg-background py-20"
        data-ocid="home.benefits_section"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-foreground mb-4">
              Why CreditShop?
            </h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              We combine storefront activity with transparent signals so you can see how
              purchases shape a credit-style profile—not a black box.
            </p>
          </div>
          <div className="grid sm:grid-cols-3 gap-8">
            {CREDIT_BENEFITS.map((benefit) => (
              <div
                key={benefit.title}
                className="flex flex-col items-center text-center gap-5 p-8 rounded-2xl bg-card border border-border hover:border-primary/30 hover:shadow-sm transition-all duration-200"
              >
                <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center">
                  <benefit.icon className="w-7 h-7 text-primary" />
                </div>
                <div>
                  <h3 className="font-display font-semibold text-xl text-foreground mb-3">
                    {benefit.title}
                  </h3>
                  <p className="text-muted-foreground leading-relaxed">
                    {benefit.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section
        className="bg-muted/40 border-t border-border py-20"
        data-ocid="home.cta_section"
      >
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-foreground mb-4">
            Ready to elevate your shopping?
          </h2>
          <p className="text-muted-foreground text-lg mb-10">
            Explore products, sign in, and open your profile to review modeled credit
            analysis after each order.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Button
              asChild
              size="lg"
              className="gap-2"
              data-ocid="home.cta_browse_button"
            >
              <Link to="/products" search={{ category: undefined }}>
                Browse All Products <ArrowRight className="w-4 h-4" />
              </Link>
            </Button>
            {!isAuthenticated && (
              <Button
                variant="outline"
                size="lg"
                onClick={login}
                disabled={isInitializing || isLoggingIn}
                data-ocid="home.cta_login_button"
              >
                Get Started Free
              </Button>
            )}
          </div>
        </div>
      </section>
    </Layout>
  );
}
