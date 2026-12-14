"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import {
  BarChart3,
  Boxes,
  Building2,
  CreditCard,
  ExternalLink,
  FileText,
  FolderTree,
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareQuote,
  Package,
  Palette,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sliders,
  Tag,
  Truck,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import type { PermissionCode, RoleCode } from "@/modules/auth/rbac";
import type { StoreBrandingData } from "@/modules/branding/service";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  permission?: PermissionCode;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: "Overview",
    items: [
      { href: "/admin", label: "Dashboard", icon: LayoutDashboard, permission: "dashboard:read" },
    ],
  },
  {
    title: "Catalogue",
    items: [
      { href: "/admin/products", label: "Products", icon: Package, permission: "products:read" },
      { href: "/admin/categories", label: "Categories", icon: FolderTree, permission: "catalogue:read" },
      { href: "/admin/attributes", label: "Attributes", icon: Sliders, permission: "products:read" },
      { href: "/admin/pricing", label: "Pricing & Coupons", icon: Tag, permission: "catalogue:read" },
      { href: "/admin/inventory", label: "Inventory", icon: Boxes, permission: "inventory:read" },
    ],
  },
  {
    title: "Sales & Ops",
    items: [
      { href: "/admin/orders", label: "Orders", icon: ShoppingBag, permission: "orders:read" },
      { href: "/admin/customers", label: "Customers", icon: Users, permission: "orders:read" },
      { href: "/admin/payments", label: "Payments", icon: CreditCard, permission: "payments:read" },
      { href: "/admin/shipping", label: "Shipping", icon: Truck, permission: "orders:read" },
      { href: "/admin/bulk-enquiries", label: "Bulk Enquiries", icon: Building2, permission: "enquiries:read" },
    ],
  },
  {
    title: "Content & Brand",
    items: [
      { href: "/admin/cms", label: "CMS & Pages", icon: FileText, permission: "branding:read" },
      { href: "/admin/reviews", label: "Reviews", icon: MessageSquareQuote, permission: "catalogue:read" },
      { href: "/admin/appearance", label: "Appearance", icon: Palette, permission: "branding:read" },
    ],
  },
  {
    title: "Analytics & System",
    items: [
      { href: "/admin/reports", label: "Reports", icon: BarChart3, permission: "reports:read" },
      { href: "/admin/settings", label: "Settings", icon: Settings, permission: "settings:read" },
      { href: "/admin/users", label: "Users & RBAC", icon: ShieldCheck, permission: "rbac:manage" },
    ],
  },
];

export interface AdminShellProps {
  title: string;
  subtitle?: string;
  branding: StoreBrandingData;
  user: {
    id: string;
    name: string;
    email: string;
    roles: RoleCode[];
    permissions: PermissionCode[];
  } | null;
  dbOffline?: boolean;
  authorized?: boolean;
  children: ReactNode;
}

export function AdminShell({
  title,
  subtitle,
  branding,
  user,
  dbOffline = false,
  authorized = false,
  children,
}: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drawerOpen]);

  const isNavVisible = (item: NavItem) => {
    if (!user) return true; // Preview mode when DB offline
    if (!item.permission) return true;
    if (user.roles.includes("OWNER")) return true;
    return user.permissions.includes(item.permission);
  };

  const isActive = (href: string) => {
    if (href === "/admin") return pathname === "/admin";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/admin/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  const renderNavLinks = (onNavigate?: () => void) => (
    <div className="space-y-4 lg:space-y-2.5">
      {NAV_GROUPS.map((group) => {
        const visibleItems = group.items.filter(isNavVisible);
        if (visibleItems.length === 0) return null;
        return (
          <div key={group.title}>
            <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-brand-muted">
              {group.title}
            </p>
            <ul className="mt-1 space-y-0.5">
              {visibleItems.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      className={`flex min-h-[44px] items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition lg:min-h-[38px] lg:text-[14px] ${
                        active
                          ? "bg-brand-primary font-semibold text-white shadow-sm"
                          : "text-brand-text hover:bg-brand-mint hover:text-brand-primary"
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="flex min-h-screen w-full overflow-x-clip bg-brand-bg font-[family-name:var(--font-inter)] text-[15px] leading-relaxed text-brand-text antialiased">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-brand-border lg:bg-white">
        <div className="flex h-16 items-center gap-3 border-b border-brand-border px-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/logo-dark.png"
            alt={branding.storeName}
            className="h-10 w-auto shrink-0 object-contain"
          />
          <div className="min-w-0">
            <p className="truncate text-[11px] font-semibold uppercase tracking-wider text-brand-muted">
              Admin Console
            </p>
          </div>
        </div>
        <nav aria-label="Admin Navigation" className="flex-1 overflow-y-auto px-3 py-4">
          {renderNavLinks()}
        </nav>
        <div className="border-t border-brand-border p-3">
          <Link
            href="/"
            className="flex min-h-[44px] items-center justify-between rounded-xl border border-brand-border px-3 py-2 text-xs font-semibold text-brand-primary transition hover:bg-brand-mint"
          >
            <span>View Storefront</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </aside>

      {/* Mobile / Tablet Slide-over Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-sm"
            aria-hidden="true"
            onClick={() => setDrawerOpen(false)}
          />
          <aside
            data-testid="admin-mobile-drawer"
            aria-label="Mobile Admin Navigation"
            className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col bg-white shadow-2xl"
          >
            <div className="flex h-16 items-center justify-between border-b border-brand-border px-4">
              <div className="flex min-w-0 items-center gap-2.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/logo-dark.png"
                  alt={branding.storeName}
                  className="h-9 w-auto shrink-0 object-contain"
                />
                <p className="truncate text-[11px] font-semibold uppercase tracking-wider text-brand-muted">
                  Admin
                </p>
              </div>
              <button
                type="button"
                data-testid="admin-mobile-menu-close"
                aria-label="Close admin menu"
                onClick={() => setDrawerOpen(false)}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-brand-border text-brand-primary hover:bg-brand-mint"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4">
              {renderNavLinks(() => setDrawerOpen(false))}
            </nav>
            <div className="border-t border-brand-border p-3">
              <Link
                href="/"
                onClick={() => setDrawerOpen(false)}
                className="flex min-h-[44px] items-center justify-between rounded-xl border border-brand-border px-3 py-2 text-xs font-semibold text-brand-primary"
              >
                <span>View Storefront</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-30 border-b border-brand-border bg-white shadow-xs">
          <div className="flex min-h-[64px] items-center justify-between gap-3 px-4 py-2 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                data-testid="admin-mobile-menu-toggle"
                aria-label="Open admin menu"
                aria-expanded={drawerOpen}
                onClick={() => setDrawerOpen(true)}
                className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full border border-brand-border bg-white text-brand-primary transition hover:bg-brand-mint lg:hidden"
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
              </button>
              <div className="min-w-0">
                <h1 className="truncate font-heading text-lg font-bold text-brand-primary sm:text-xl">
                  {title}
                </h1>
                {subtitle && (
                  <p className="hidden truncate text-xs text-brand-muted sm:block">{subtitle}</p>
                )}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {user ? (
                <>
                  <div className="hidden text-right sm:block">
                    <p className="text-xs font-semibold text-brand-primary">{user.name}</p>
                    <p className="text-[11px] text-brand-muted">
                      {user.roles.join(", ") || "STAFF"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    disabled={signingOut}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-brand-border px-3.5 text-xs font-semibold text-brand-primary transition hover:bg-brand-mint disabled:opacity-50"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    <span className="hidden sm:inline">Sign Out</span>
                  </button>
                </>
              ) : (
                <Link
                  href="/admin/login"
                  className="inline-flex min-h-[44px] items-center rounded-full bg-brand-primary-button px-4 text-xs font-semibold text-brand-button-text"
                >
                  Staff Sign In
                </Link>
              )}
            </div>
          </div>
        </header>

        <main className="min-w-0 flex-1 p-4 sm:p-6">
          {dbOffline && (
            <div className="mb-4 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900">
              <strong className="font-semibold">Database Offline:</strong> Showing responsive admin
              preview shell. Configure <code className="font-mono">DATABASE_URL</code> and sign in
              to manage live store data.
            </div>
          )}

          {!authorized ? (
            <div className="mx-auto max-w-lg rounded-2xl border border-brand-border bg-white p-6 text-center shadow-xs">
              <h2 className="font-heading text-lg font-bold text-brand-primary">
                {dbOffline ? "Authentication Unavailable (503)" : "Access Restricted (403)"}
              </h2>
              <p className="mt-2 text-sm text-brand-muted">
                {dbOffline
                  ? "The database is offline, so staff authentication cannot be verified. Sign in once database connectivity is restored."
                  : "Your current role does not have permission to view this admin module. Contact the store owner if you need elevated access."}
              </p>
              <Link
                href={dbOffline ? "/admin/login" : "/admin"}
                className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-full bg-brand-primary-button px-5 text-xs font-semibold text-brand-button-text"
              >
                {dbOffline ? "Go to Staff Sign In" : "Back to Dashboard"}
              </Link>
            </div>
          ) : (
            children
          )}
        </main>

        <footer className="mt-auto border-t border-brand-border bg-white px-4 py-3 text-center text-xs text-brand-muted sm:px-6">
          <span className="inline-flex flex-wrap items-center justify-center gap-1">
            <span>Created by</span>
            <span>× Digimark with</span>
            <a
              href="https://codozent.com"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-brand-primary underline decoration-brand-primary/30 underline-offset-2 transition hover:text-brand-secondary"
            >
              Codozent
            </a>
            <Heart className="h-3.5 w-3.5 fill-brand-primary text-brand-primary" aria-label="love" />
          </span>
        </footer>
      </div>
    </div>
  );
}
