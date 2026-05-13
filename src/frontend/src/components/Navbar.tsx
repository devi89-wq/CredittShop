import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { useCart } from "@/hooks/use-cart";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  CreditCard,
  LogIn,
  LogOut,
  Menu,
  ShoppingCart,
  User,
  X,
} from "lucide-react";
import { useState } from "react";

export function Navbar() {
  const {
    isAuthenticated,
    isInitializing,
    isLoggingIn,
    login,
    logout,
    user,
  } = useAuth();
  const { cartCount } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);
  const routerState = useRouterState();
  const pathname = routerState.location.pathname;

  const isActive = (path: string) =>
    path === "/" ? pathname === "/" : pathname.startsWith(path);

  const navLinkClass = (path: string) =>
    `text-sm font-medium transition-colors duration-200 ${
      isActive(path)
        ? "text-primary"
        : "text-muted-foreground hover:text-foreground"
    }`;

  return (
    <header className="sticky top-0 z-40 bg-card border-b border-border shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link
            to="/"
            className="flex items-center gap-2 group"
            data-ocid="nav.logo_link"
          >
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <CreditCard className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="font-display font-bold text-lg text-foreground tracking-tight">
              CreditShop
            </span>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-8">
            <Link
              to="/"
              className={navLinkClass("/")}
              data-ocid="nav.home_link"
            >
              Home
            </Link>
            <Link
              to="/products"
              search={{ category: undefined }}
              className={navLinkClass("/products")}
              data-ocid="nav.products_link"
            >
              Products
            </Link>
            {isAuthenticated && (
              <>
                <Link
                  to="/orders"
                  className={navLinkClass("/orders")}
                  data-ocid="nav.orders_link"
                >
                  Orders
                </Link>
                <Link
                  to="/profile"
                  className={navLinkClass("/profile")}
                  data-ocid="nav.profile_link"
                >
                  Profile
                </Link>
              </>
            )}
          </nav>

          {/* Right controls */}
          <div className="flex items-center gap-3">
            {/* Cart icon */}
            {isAuthenticated && (
              <Link
                to="/cart"
                className="relative p-2 rounded-lg hover:bg-muted transition-colors duration-200 text-muted-foreground hover:text-foreground"
                data-ocid="nav.cart_link"
              >
                <ShoppingCart className="w-5 h-5" />
                {cartCount > 0 && (
                  <span
                    className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center"
                    data-ocid="nav.cart_count"
                  >
                    {cartCount > 99 ? "99+" : cartCount}
                  </span>
                )}
              </Link>
            )}

            {isAuthenticated && (
              <span className="hidden lg:inline text-xs text-muted-foreground max-w-[140px] truncate">
                {user?.name ?? user?.email ?? "Signed in"}
              </span>
            )}
            {/* Auth button */}
            <Button
              variant={isAuthenticated ? "outline" : "default"}
              size="sm"
              onClick={isAuthenticated ? () => void logout() : login}
              disabled={isInitializing || isLoggingIn}
              className="hidden md:flex items-center gap-2"
              data-ocid="nav.auth_button"
            >
              {isInitializing ? (
                <div className="w-3 h-3 rounded-full border border-current border-t-transparent animate-spin" />
              ) : isAuthenticated ? (
                <>
                  <LogOut className="w-3.5 h-3.5" /> Logout
                </>
              ) : isLoggingIn ? (
                <div className="w-3 h-3 rounded-full border border-current border-t-transparent animate-spin" />
              ) : (
                <>
                  <LogIn className="w-3.5 h-3.5" /> Sign in
                </>
              )}
            </Button>

            {/* Mobile menu toggle */}
            <button
              type="button"
              className="md:hidden p-2 rounded-lg hover:bg-muted transition-colors duration-200"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              data-ocid="nav.mobile_menu_toggle"
            >
              {mobileOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <Menu className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="md:hidden bg-card border-t border-border px-4 py-4 flex flex-col gap-3">
          <Link
            to="/"
            className={navLinkClass("/")}
            onClick={() => setMobileOpen(false)}
            data-ocid="mobile_nav.home_link"
          >
            Home
          </Link>
          <Link
            to="/products"
            search={{ category: undefined }}
            className={navLinkClass("/products")}
            onClick={() => setMobileOpen(false)}
            data-ocid="mobile_nav.products_link"
          >
            Products
          </Link>
          {isAuthenticated && (
            <>
              <Link
                to="/orders"
                className={navLinkClass("/orders")}
                onClick={() => setMobileOpen(false)}
                data-ocid="mobile_nav.orders_link"
              >
                Orders
              </Link>
              <Link
                to="/profile"
                className={navLinkClass("/profile")}
                onClick={() => setMobileOpen(false)}
                data-ocid="mobile_nav.profile_link"
              >
                Profile
              </Link>
            </>
          )}
          <div className="pt-2 border-t border-border">
            {isAuthenticated ? (
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm text-muted-foreground min-w-0">
                  <User className="w-4 h-4 shrink-0" />
                  <span className="truncate">{user?.name ?? user?.email ?? "Signed in"}</span>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    void logout();
                    setMobileOpen(false);
                  }}
                  data-ocid="mobile_nav.logout_button"
                >
                  <LogOut className="w-3.5 h-3.5 mr-1" /> Logout
                </Button>
              </div>
            ) : (
              <Button
                size="sm"
                className="w-full"
                onClick={() => {
                  login();
                  setMobileOpen(false);
                }}
                disabled={isInitializing || isLoggingIn}
                data-ocid="mobile_nav.login_button"
              >
                <LogIn className="w-3.5 h-3.5 mr-1" /> Sign in
              </Button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
