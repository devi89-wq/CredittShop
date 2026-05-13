import { Link } from "@tanstack/react-router";
export function Footer() {
  const year = new Date().getFullYear();
  const utm = encodeURIComponent(window.location.hostname);

  return (
    <footer className="bg-card border-t border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-display font-semibold text-foreground">
              CreditShop
            </span>
            <span className="text-muted-foreground text-sm">
              — Credit profiles for e-commerce customers (demo storefront)
            </span>
          </div>

          <nav className="flex items-center gap-6 text-sm text-muted-foreground">
            <Link
              to="/products"
              search={{ category: undefined }}
              className="hover:text-foreground transition-colors duration-200"
            >
              Products
            </Link>
            <Link
              to="/orders"
              className="hover:text-foreground transition-colors duration-200"
            >
              Orders
            </Link>
            <Link
              to="/profile"
              className="hover:text-foreground transition-colors duration-200"
            >
              Profile
            </Link>
          </nav>
        </div>

        <div className="mt-6 pt-6 border-t border-border/50 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>
            © {year}. Built with love using{" "}
            <a
              href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${utm}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline"
            >
              caffeine.ai
            </a>
          </span>
          <span className="text-muted-foreground/60">
            Educational credit modeling — not a lender or credit bureau
          </span>
        </div>
      </div>
    </footer>
  );
}
