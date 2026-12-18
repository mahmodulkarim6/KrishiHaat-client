"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Home,
  Info,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  Sparkles,
  Sprout,
  UserRound,
  Wheat,
} from "lucide-react";
import { toast } from "sonner";

import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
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
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { authClient, signOut } from "@/lib/auth-client";
import { dashboardPathForRole, initialsOf, roleLabel } from "@/lib/constants";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/batches", label: "Harvest Batches", icon: Wheat },
  { href: "/ai-assistant", label: "AI Assistant", icon: Sparkles },
  { href: "/about", label: "About", icon: Info },
];

function isLinkActive(pathname: string | null, href: string) {
  if (!pathname) return false;
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

const ROLE_BADGE: Record<string, string> = {
  admin:
    "bg-amber-100 text-amber-900 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/25",
  operator:
    "bg-leaf-soft text-leaf border-leaf/25 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/25",
  user: "bg-secondary text-secondary-foreground border-border",
};

export function RoleBadge({
  role,
  className,
}: {
  role?: string | null;
  className?: string;
}) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "rounded-full px-2 py-0 text-[0.68rem] font-semibold tracking-wide uppercase",
        ROLE_BADGE[role || "user"] || ROLE_BADGE.user,
        className
      )}
    >
      {roleLabel(role)}
    </Badge>
  );
}

export function UserAvatar({
  name,
  image,
  className,
}: {
  name?: string | null;
  image?: string | null;
  className?: string;
}) {
  const validImage =
    image && (/^https?:\/\//i.test(image) || image.startsWith("/"))
      ? image
      : undefined;
  return (
    <Avatar className={cn("size-9 ring-2 ring-primary/15", className)}>
      {validImage && <AvatarImage src={validImage} alt={name || "User"} />}
      <AvatarFallback className="bg-primary text-xs font-bold text-primary-foreground">
        {initialsOf(name)}
      </AvatarFallback>
    </Avatar>
  );
}

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [loggingOut, setLoggingOut] = React.useState(false);

  const user = session?.user as
    | {
        name?: string | null;
        email?: string | null;
        image?: string | null;
        role?: string | null;
      }
    | undefined;

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await signOut();
      toast.success("You have been logged out");
      router.push("/");
      router.refresh();
    } catch {
      toast.error("Could not log out. Please try again.");
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/70 bg-background/85 backdrop-blur-xl supports-[backdrop-filter]:bg-background/70">
      <div className="container-shell flex h-16 items-center justify-between gap-4 lg:h-[4.5rem]">
        <Logo />

        {/* Desktop navigation */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {NAV_LINKS.map((link) => {
            const active = isLinkActive(pathname, link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "relative rounded-full px-3.5 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-leaf-soft text-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                {link.label}
                {active && (
                  <span className="absolute inset-x-3.5 -bottom-[1px] h-[2px] rounded-full bg-primary md:hidden" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Right side */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <ThemeToggle />

          {isPending ? (
            <Skeleton className="hidden h-9 w-24 rounded-full sm:block" />
          ) : user ? (
            <DropdownMenu>
              <DropdownMenuTrigger
                className="hidden cursor-pointer items-center gap-2 rounded-full border border-border bg-card py-1 pr-3 pl-1 transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:flex"
                aria-label="Open account menu"
              >
                <UserAvatar name={user.name} image={user.image} className="size-7" />
                <span className="flex max-w-[9rem] flex-col items-start leading-tight">
                  <span className="truncate text-xs font-semibold">
                    {user.name}
                  </span>
                  <span className="text-[0.65rem] font-medium text-muted-foreground">
                    {roleLabel(user.role)}
                  </span>
                </span>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64">
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="flex items-center gap-2.5 py-2">
                    <UserAvatar
                      name={user.name}
                      image={user.image}
                      className="size-9"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {user.name}
                      </p>
                      <p className="truncate text-xs font-normal text-muted-foreground">
                        {user.email}
                      </p>
                      <RoleBadge role={user.role} className="mt-1" />
                    </div>
                  </DropdownMenuLabel>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  render={<Link href={dashboardPathForRole(user.role)} />}
                  className="cursor-pointer gap-2 py-1.5"
                >
                  <LayoutDashboard className="size-4" />
                  Dashboard
                </DropdownMenuItem>
                <DropdownMenuItem
                  render={<Link href="/dashboard/profile" />}
                  className="cursor-pointer gap-2 py-1.5"
                >
                  <UserRound className="size-4" />
                  My Profile
                </DropdownMenuItem>
                <DropdownMenuItem
                  render={<Link href="/batches" />}
                  className="cursor-pointer gap-2 py-1.5"
                >
                  <Wheat className="size-4" />
                  Browse Batches
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant="destructive"
                  disabled={loggingOut}
                  onClick={handleLogout}
                  className="cursor-pointer gap-2 py-1.5"
                >
                  <LogOut className="size-4" />
                  {loggingOut ? "Logging out..." : "Logout"}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Button
                render={<Link href="/login" />}
                variant="ghost"
                size="lg"
                className="rounded-full px-4"
              >
                Login
              </Button>
              <Button
                render={<Link href="/register" />}
                size="lg"
                className="rounded-full px-4 shadow-sm shadow-primary/20"
              >
                <Sprout className="size-4" />
                Register
              </Button>
            </div>
          )}

          {/* Mobile hamburger */}
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-full md:hidden"
                  aria-label="Open navigation menu"
                />
              }
            >
              <Menu className="size-5" />
            </SheetTrigger>
            <SheetContent side="right" className="w-[86%] max-w-sm p-0">
              <SheetHeader className="border-b border-border px-5 py-4">
                <SheetTitle className="flex items-center justify-between">
                  <Logo />
                </SheetTitle>
              </SheetHeader>
              <div className="flex flex-1 flex-col gap-6 overflow-y-auto px-5 py-5">
                <nav className="flex flex-col gap-1" aria-label="Mobile">
                  {NAV_LINKS.map((link) => {
                    const active = isLinkActive(pathname, link.href);
                    const Icon = link.icon;
                    return (
                      <SheetClose
                        key={link.href}
                        render={
                          <Link
                            href={link.href}
                            className={cn(
                              "flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition-colors",
                              active
                                ? "bg-leaf-soft text-primary"
                                : "text-foreground hover:bg-muted"
                            )}
                          />
                        }
                      >
                        <Icon className="size-4.5" />
                        {link.label}
                      </SheetClose>
                    );
                  })}
                </nav>

                <div className="mt-auto rounded-2xl border border-border bg-card p-4">
                  {isPending ? (
                    <Skeleton className="h-20 w-full rounded-xl" />
                  ) : user ? (
                    <div className="flex flex-col gap-3">
                      <div className="flex items-center gap-3">
                        <UserAvatar name={user.name} image={user.image} className="size-10" />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold">{user.name}</p>
                          <p className="truncate text-xs text-muted-foreground">
                            {user.email}
                          </p>
                        </div>
                      </div>
                      <RoleBadge role={user.role} className="w-fit" />
                      <div className="grid grid-cols-2 gap-2">
                        <SheetClose
                          render={
                            <Link
                              href={dashboardPathForRole(user.role)}
                              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-primary text-sm font-medium text-primary-foreground"
                            />
                          }
                        >
                          <LayoutDashboard className="size-4" />
                          Dashboard
                        </SheetClose>
                        <SheetClose
                          render={
                            <Link
                              href="/dashboard/profile"
                              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-border bg-background text-sm font-medium"
                            />
                          }
                        >
                          <UserRound className="size-4" />
                          Profile
                        </SheetClose>
                      </div>
                      <Button
                        variant="destructive"
                        className="w-full"
                        disabled={loggingOut}
                        onClick={async () => {
                          setMobileOpen(false);
                          await handleLogout();
                        }}
                      >
                        <LogOut className="size-4" />
                        {loggingOut ? "Logging out..." : "Logout"}
                      </Button>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-2">
                      <p className="mb-1 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                        <ShieldCheck className="size-3.5" />
                        Join KrishiHaat to pre-order fresh harvests
                      </p>
                      <SheetClose
                        render={
                          <Link
                            href="/login"
                            className="inline-flex h-10 w-full items-center justify-center rounded-lg border border-border bg-background text-sm font-medium"
                          />
                        }
                      >
                        Login
                      </SheetClose>
                      <SheetClose
                        render={
                          <Link
                            href="/register"
                            className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-primary text-sm font-medium text-primary-foreground"
                          />
                        }
                      >
                        <Sprout className="size-4" />
                        Register
                      </SheetClose>
                    </div>
                  )}
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
