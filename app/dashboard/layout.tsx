"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CreditCard,
  Home,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  PlusCircle,
  ReceiptText,
  ShieldAlert,
  ShoppingBag,
  Sprout,
  UserRound,
  Users,
  Wheat,
} from "lucide-react";
import { toast } from "sonner";

import { LogoMark } from "@/components/logo";
import { RoleBadge, UserAvatar } from "@/components/site-header";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { authClient, signOut } from "@/lib/auth-client";
import { dashboardPathForRole, roleLabel } from "@/lib/constants";
import { cn } from "@/lib/utils";

type MenuItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  exact?: boolean;
};

const ROLE_MENUS: Record<string, { heading: string; items: MenuItem[] }> = {
  user: {
    heading: "Buyer Menu",
    items: [
      { href: "/dashboard/user", label: "Overview", icon: LayoutDashboard, exact: true },
      { href: "/dashboard/user/orders", label: "My Orders", icon: ShoppingBag },
      { href: "/dashboard/user/payments", label: "Payment History", icon: CreditCard },
    ],
  },
  operator: {
    heading: "Operator Menu",
    items: [
      { href: "/dashboard/operator", label: "Overview", icon: LayoutDashboard, exact: true },
      { href: "/dashboard/operator/add-batch", label: "Add Batch", icon: PlusCircle },
      { href: "/dashboard/operator/my-batches", label: "My Batches", icon: Wheat },
    ],
  },
  admin: {
    heading: "Admin Menu",
    items: [
      { href: "/dashboard/admin", label: "Overview", icon: LayoutDashboard, exact: true },
      { href: "/dashboard/admin/crops", label: "Crop Management", icon: Sprout },
      { href: "/dashboard/admin/users", label: "Users & Operators", icon: Users },
      { href: "/dashboard/admin/batches", label: "All Batches", icon: Wheat },
      { href: "/dashboard/admin/transactions", label: "Transactions", icon: ReceiptText },
    ],
  },
};

const ACCOUNT_MENU: MenuItem[] = [
  { href: "/dashboard/profile", label: "My Profile", icon: UserRound },
];

function isActive(pathname: string, item: MenuItem) {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  const [collapsed, setCollapsed] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [loggingOut, setLoggingOut] = React.useState(false);

  // Remember sidebar collapsed state across reloads. Reading localStorage in a
  // lazy initializer would break SSR hydration, so restore it after mount.
  React.useEffect(() => {
    try {
      const stored = window.localStorage.getItem("kh-sidebar-collapsed");
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (stored === "1") setCollapsed(true);
    } catch {
      // ignore storage errors
    }
  }, []);

  function toggleCollapsed() {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem("kh-sidebar-collapsed", next ? "1" : "0");
      } catch {
        // ignore
      }
      return next;
    });
  }

  const user = session?.user as
    | {
        name?: string | null;
        email?: string | null;
        image?: string | null;
        role?: string | null;
        phone?: string | null;
        district?: string | null;
        address?: string | null;
        farmName?: string | null;
        isVerified?: boolean;
      }
    | undefined;
  const role = user?.role || "user";
  const redirecting = !isPending && !user;

  // Redirect logged-out visitors to login with a callback back to this page.
  React.useEffect(() => {
    if (isPending || user) return;
    const callback = pathname && pathname !== "/dashboard" ? pathname : "/dashboard";
    router.replace(`/login?callbackUrl=${encodeURIComponent(callback)}`);
  }, [isPending, user, pathname, router]);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await signOut();
      toast.success("You have been logged out");
      // Full navigation clears every guard cleanly without the dashboard
      // redirect effect racing the logout and adding a stale callbackUrl.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/login");
    } catch {
      toast.error("Could not log out. Please try again.");
    } finally {
      setLoggingOut(false);
    }
  }

  /* ------------------------------ Loading state ----------------------------- */
  if (isPending || !user) {
    return (
      <div className="flex min-h-svh flex-col items-center justify-center gap-4 bg-background">
        <LogoMark className="size-12 animate-pulse" />
        <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
          {redirecting ? "Redirecting to login..." : "Loading your dashboard..."}
        </p>
      </div>
    );
  }

  // Narrowed non-null alias that closures below (e.g. renderNav) can capture.
  const currentUser = user;

  /* --------------------------- Role route protection ------------------------ */
  const section = pathname?.split("/")[2] || ""; // user | operator | admin | profile | ""
  const isRoleSection = ["user", "operator", "admin"].includes(section);
  const forbidden = isRoleSection && section !== role;

  const menu = ROLE_MENUS[role] || ROLE_MENUS.user;
  const allNav = [...menu.items, ...ACCOUNT_MENU];
  const activeItem = allNav.find((item) => isActive(pathname || "", item));
  const pageTitle = activeItem?.label || (section === "profile" ? "My Profile" : "Dashboard");

  function renderNav(onNavigate?: () => void, isCollapsed = false) {
    return (
      <nav className="flex flex-1 flex-col gap-6 overflow-y-auto px-3 py-4" aria-label="Dashboard">
        <div>
          {!isCollapsed && (
            <p className="px-3 pb-2 text-[0.65rem] font-bold tracking-[0.16em] text-sidebar-foreground/45 uppercase">
              {menu.heading}
            </p>
          )}
          <ul className="space-y-1">
            {menu.items.map((item) => {
              const Icon = item.icon;
              const active = isActive(pathname || "", item);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    title={isCollapsed ? item.label : undefined}
                    className={cn(
                      "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                      active
                        ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-sm"
                        : "text-sidebar-foreground/70 hover:bg-white/5 hover:text-sidebar-foreground",
                      isCollapsed && "justify-center px-0"
                    )}
                    aria-current={active ? "page" : undefined}
                  >
                    {active && (
                      <span className="absolute top-1/2 left-0 h-5 w-1 -translate-y-1/2 rounded-r-full bg-sidebar-primary" />
                    )}
                    <Icon
                      className={cn(
                        "size-[1.15rem] shrink-0",
                        active ? "text-sidebar-primary" : "text-sidebar-foreground/55 group-hover:text-sidebar-foreground"
                      )}
                    />
                    {!isCollapsed && <span className="truncate">{item.label}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        <div>
          {!isCollapsed && (
            <p className="px-3 pb-2 text-[0.65rem] font-bold tracking-[0.16em] text-sidebar-foreground/45 uppercase">
              Account
            </p>
          )}
          <ul className="space-y-1">
            {ACCOUNT_MENU.map((item) => {
              const Icon = item.icon;
              const active = isActive(pathname || "", item);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    title={isCollapsed ? item.label : undefined}
                    className={cn(
                      "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                      active
                        ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-sm"
                        : "text-sidebar-foreground/70 hover:bg-white/5 hover:text-sidebar-foreground",
                      isCollapsed && "justify-center px-0"
                    )}
                  >
                    {active && (
                      <span className="absolute top-1/2 left-0 h-5 w-1 -translate-y-1/2 rounded-r-full bg-sidebar-primary" />
                    )}
                    <Icon
                      className={cn(
                        "size-[1.15rem] shrink-0",
                        active ? "text-sidebar-primary" : "text-sidebar-foreground/55 group-hover:text-sidebar-foreground"
                      )}
                    />
                    {!isCollapsed && <span className="truncate">{item.label}</span>}
                  </Link>
                </li>
              );
            })}
            <li>
              <Link
                href="/"
                onClick={onNavigate}
                title={isCollapsed ? "Back to Home" : undefined}
                className={cn(
                  "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-sidebar-foreground/70 transition-colors hover:bg-white/5 hover:text-sidebar-foreground",
                  isCollapsed && "justify-center px-0"
                )}
              >
                <Home className="size-[1.15rem] shrink-0 text-sidebar-foreground/55 group-hover:text-sidebar-foreground" />
                {!isCollapsed && <span className="truncate">Back to Home</span>}
              </Link>
            </li>
          </ul>
        </div>

        {/* Sidebar user card */}
        <div className="mt-auto">
          {isCollapsed ? (
            <div className="flex flex-col items-center gap-2 border-t border-sidebar-border pt-4">
              <UserAvatar name={currentUser.name} image={currentUser.image} className="size-9 ring-0" />
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={handleLogout}
                disabled={loggingOut}
                title="Logout"
                aria-label="Logout"
                className="text-sidebar-foreground/60 hover:bg-white/10 hover:text-sidebar-foreground"
              >
                <LogOut className="size-4" />
              </Button>
            </div>
          ) : (
            <div className="rounded-2xl border border-sidebar-border bg-white/[0.06] p-3">
              <div className="flex items-center gap-2.5">
                <UserAvatar name={currentUser.name} image={currentUser.image} className="size-9 ring-0" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-sidebar-foreground">
                    {currentUser.name}
                  </p>
                  <p className="truncate text-[0.68rem] text-sidebar-foreground/55">
                    {currentUser.email}
                  </p>
                </div>
              </div>
              <div className="mt-2.5 flex items-center justify-between gap-2">
                <span className="rounded-full bg-sidebar-primary/20 px-2 py-0.5 text-[0.65rem] font-bold tracking-wide text-sidebar-primary uppercase">
                  {roleLabel(role)}
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold text-sidebar-foreground/65 transition-colors hover:bg-white/10 hover:text-sidebar-foreground"
                >
                  <LogOut className="size-3.5" />
                  {loggingOut ? "..." : "Logout"}
                </button>
              </div>
            </div>
          )}
        </div>
      </nav>
    );
  }

  return (
    <div className="min-h-svh bg-background">
      {/* ============================ DESKTOP SIDEBAR ============================ */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-30 hidden flex-col bg-sidebar text-sidebar-foreground shadow-xl shadow-black/10 transition-[width] duration-300 lg:flex",
          collapsed ? "w-[78px]" : "w-[266px]"
        )}
      >
        <div
          className={cn(
            "flex h-16 shrink-0 items-center border-b border-sidebar-border px-4",
            collapsed ? "justify-center px-0" : "justify-between"
          )}
        >
          {collapsed ? (
            <Link href="/dashboard" aria-label="KrishiHaat dashboard">
              <LogoMark />
            </Link>
          ) : (
            <Link href="/dashboard" className="inline-flex items-center gap-2.5" aria-label="KrishiHaat dashboard">
              <LogoMark />
              <span className="flex flex-col leading-none">
                <span className="font-heading text-[1.3rem] font-semibold tracking-tight text-white">
                  Krishi<span className="text-[#f0a63a]">Haat</span>
                </span>
                <span className="mt-0.5 text-[0.6rem] font-semibold tracking-[0.18em] text-sidebar-foreground/50 uppercase">
                  {roleLabel(role)} Dashboard
                </span>
              </span>
            </Link>
          )}
        </div>
        {renderNav(undefined, collapsed)}
      </aside>

      {/* ============================== MAIN COLUMN ============================== */}
      <div
        className={cn(
          "flex min-h-svh flex-col transition-[padding] duration-300",
          collapsed ? "lg:pl-[78px]" : "lg:pl-[266px]"
        )}
      >
        {/* Top bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-border/70 bg-background/85 px-4 backdrop-blur-xl sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            {/* Mobile drawer trigger */}
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon"
                    className="rounded-full lg:hidden"
                    aria-label="Open dashboard menu"
                  />
                }
              >
                <Menu className="size-5" />
              </SheetTrigger>
              <SheetContent side="left" className="w-[82%] max-w-[290px] gap-0 border-none bg-sidebar p-0 text-sidebar-foreground">
                <SheetHeader className="flex h-16 shrink-0 flex-row items-center border-b border-sidebar-border px-4 py-0">
                  <SheetTitle className="flex items-center">
                    <Link href="/dashboard" onClick={() => setMobileOpen(false)} className="inline-flex items-center gap-2.5">
                      <LogoMark />
                      <span className="font-heading text-[1.3rem] font-semibold tracking-tight text-white">
                        Krishi<span className="text-[#f0a63a]">Haat</span>
                      </span>
                    </Link>
                  </SheetTitle>
                </SheetHeader>
                {renderNav(() => setMobileOpen(false), false)}
              </SheetContent>
            </Sheet>

            {/* Desktop collapse toggle */}
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleCollapsed}
              className="hidden rounded-full lg:inline-flex"
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {collapsed ? (
                <PanelLeftOpen className="size-5" />
              ) : (
                <PanelLeftClose className="size-5" />
              )}
            </Button>

            <div className="min-w-0">
              <p className="hidden text-[0.65rem] font-bold tracking-[0.16em] text-muted-foreground uppercase sm:block">
                {menu.heading.replace(" Menu", "")} Dashboard
              </p>
              <h1 className="truncate font-heading text-lg leading-tight font-semibold text-foreground sm:text-xl">
                {forbidden ? "Access restricted" : pageTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <ThemeToggle />
            <Button
              render={<Link href="/" />}
              variant="outline"
              size="lg"
              className="hidden h-9 rounded-full border-border bg-card px-3.5 sm:inline-flex"
            >
              <Home className="size-4" />
              Home
            </Button>
            <Button
              render={<Link href="/" />}
              variant="ghost"
              size="icon"
              className="rounded-full sm:hidden"
              aria-label="Go to Home"
            >
              <Home className="size-5" />
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger
                className="flex cursor-pointer items-center gap-2 rounded-full border border-border bg-card py-1 pr-2 pl-1 transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                aria-label="Account menu"
              >
                <UserAvatar name={currentUser.name} image={currentUser.image} className="size-7 ring-0" />
                <span className="hidden max-w-[8.5rem] flex-col items-start leading-tight sm:flex">
                  <span className="truncate text-xs font-semibold">{currentUser.name}</span>
                  <span className="text-[0.62rem] font-medium text-muted-foreground">
                    {roleLabel(role)}
                  </span>
                </span>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60">
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="flex items-center gap-2.5 py-2">
                    <UserAvatar name={currentUser.name} image={currentUser.image} className="size-9" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">{currentUser.name}</p>
                      <p className="truncate text-xs font-normal text-muted-foreground">{currentUser.email}</p>
                      <RoleBadge role={role} className="mt-1" />
                    </div>
                  </DropdownMenuLabel>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  render={<Link href="/dashboard/profile" />}
                  className="cursor-pointer gap-2 py-1.5"
                >
                  <UserRound className="size-4" />
                  My Profile
                </DropdownMenuItem>
                <DropdownMenuItem
                  render={<Link href={dashboardPathForRole(role)} />}
                  className="cursor-pointer gap-2 py-1.5"
                >
                  <LayoutDashboard className="size-4" />
                  My Dashboard
                </DropdownMenuItem>
                <DropdownMenuItem
                  render={<Link href="/" />}
                  className="cursor-pointer gap-2 py-1.5"
                >
                  <Home className="size-4" />
                  Back to Home
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant="destructive"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="cursor-pointer gap-2 py-1.5"
                >
                  <LogOut className="size-4" />
                  {loggingOut ? "Logging out..." : "Logout"}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mx-auto w-full max-w-7xl">
            {forbidden ? (
              <div className="mx-auto flex max-w-lg flex-col items-center rounded-3xl border border-border bg-card px-6 py-14 text-center shadow-sm">
                <span className="flex size-16 items-center justify-center rounded-2xl bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
                  <ShieldAlert className="size-8" />
                </span>
                <h2 className="mt-5 font-heading text-2xl font-semibold text-foreground">
                  You don&apos;t have access to this page
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  This area is reserved for{" "}
                  <span className="font-semibold capitalize">{section}</span>{" "}
                  accounts. You are signed in with the{" "}
                  <span className="font-semibold">{roleLabel(role).toLowerCase()}</span>{" "}
                  role.
                </p>
                <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
                  <Button
                    render={<Link href={dashboardPathForRole(role)} />}
                    className="rounded-full px-5"
                  >
                    Go to my dashboard
                  </Button>
                  <Button
                    render={<Link href="/" />}
                    variant="outline"
                    className="rounded-full px-5"
                  >
                    Back to Home
                  </Button>
                </div>
              </div>
            ) : (
              children
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
