"use client";

import * as React from "react";
import Link from "next/link";
import { notFound, useParams } from "next/navigation";
import {
  BadgeCheck,
  CalendarDays,
  ChevronRight,
  Clock,
  Loader2,
  Lock,
  Mail,
  MapPin,
  MessageSquareText,
  Minus,
  Package,
  Plus,
  ShieldCheck,
  ShoppingBasket,
  Star,
  Truck,
  Users,
  Weight,
} from "lucide-react";
import { toast } from "sonner";

import { BatchTips } from "@/components/batches/batch-tips";
import { HarvestProgress, getBatchAvailability } from "@/components/batch-card";
import { EmptyState } from "@/components/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { ApiError, apiFetch, getErrorMessage, publicFetch } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import {
  DISTRICTS,
  dashboardPathForRole,
  daysUntil,
  formatBDT,
  formatDate,
  formatNumber,
} from "@/lib/constants";
import type { Batch } from "@/lib/types";
import { cn } from "@/lib/utils";

function Stars({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-0.5", className)}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={cn(
            "size-4",
            i < Math.round(value)
              ? "fill-[#e79a2d] text-[#e79a2d]"
              : "fill-transparent text-muted-foreground/40"
          )}
        />
      ))}
    </span>
  );
}

const READONLY_CLASS =
  "h-10 rounded-xl bg-muted/60 text-muted-foreground disabled:opacity-100";

export function BatchDetailView() {
  const params = useParams<{ id: string }>();
  const batchId = params?.id;
  const { data: session, isPending: sessionPending } = authClient.useSession();

  const user = session?.user as
    | {
        id?: string;
        name?: string | null;
        email?: string | null;
        role?: string | null;
        phone?: string | null;
        district?: string | null;
        address?: string | null;
      }
    | undefined;
  const role = user?.role || null;

  const [batch, setBatch] = React.useState<Batch | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [missing, setMissing] = React.useState(false);
  const [reloadKey, setReloadKey] = React.useState(0);

  // Order form state
  const [phone, setPhone] = React.useState("");
  const [district, setDistrict] = React.useState("");
  const [address, setAddress] = React.useState("");
  const [quantity, setQuantity] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [prefilled, setPrefilled] = React.useState(false);

  React.useEffect(() => {
    if (!batchId) return;
    let active = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true);
    setLoadError(null);
    publicFetch<Batch>(`/batches/${batchId}`)
      .then((data) => {
        if (!active) return;
        setBatch(data);
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof ApiError && err.status === 404) {
          setMissing(true);
        } else {
          setLoadError(getErrorMessage(err));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [batchId, reloadKey]);

  // Prefill the buyer details once both the batch and the session are ready.
  React.useEffect(() => {
    if (prefilled || !batch || !user || role !== "user") return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPhone(user.phone || "");
    setDistrict(user.district || "");
    setAddress(user.address || "");
    setQuantity(String(batch.minOrderKg));
    setPrefilled(true);
  }, [batch, user, role, prefilled]);

  if (missing) {
    notFound();
  }

  if (loading) {
    return <BatchDetailSkeleton />;
  }

  if (loadError || !batch) {
    return (
      <div className="container-shell py-16">
        <EmptyState
          title="Could not load this harvest batch"
          description={loadError || "Something went wrong while loading the batch."}
          action={
            <div className="flex gap-2">
              <Button variant="outline" className="rounded-full" onClick={() => setReloadKey((k) => k + 1)}>
                Try again
              </Button>
              <Button render={<Link href="/batches" />} className="rounded-full">
                Back to batches
              </Button>
            </div>
          }
        />
      </div>
    );
  }

  const { soldOut, harvestPassed, canOrder } = getBatchAvailability(batch);
  const days = daysUntil(batch.harvestDate);
  const soldKg = Math.max(0, batch.totalKg - batch.availableKg);
  const isBuyer = role === "user";
  const callbackUrl = `/batches/${batch._id}`;

  const qtyNum = Number(quantity);
  const qtyValid =
    quantity !== "" &&
    Number.isInteger(qtyNum) &&
    qtyNum >= batch.minOrderKg &&
    qtyNum <= batch.availableKg;
  const subtotal = qtyValid ? qtyNum * batch.pricePerKg : 0;
  const total = qtyValid ? subtotal + batch.deliveryCharge : 0;
  const qtyHint =
    quantity === ""
      ? `Enter a quantity between ${batch.minOrderKg} and ${batch.availableKg} kg`
      : !Number.isInteger(qtyNum)
        ? "Quantity must be a whole number of kilograms"
        : qtyNum < batch.minOrderKg
          ? `Minimum order for this batch is ${batch.minOrderKg} kg`
          : qtyNum > batch.availableKg
            ? `Only ${formatNumber(batch.availableKg)} kg is available`
            : null;

  function stepQuantity(delta: number) {
    const base = Number.isFinite(qtyNum) && qtyNum > 0 ? Math.floor(qtyNum) : batch!.minOrderKg;
    const next = Math.min(batch!.availableKg, Math.max(batch!.minOrderKg, base + delta));
    setQuantity(String(next));
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!batch || submitting) return;
    setFormError(null);

    const cleanPhone = phone.replace(/[\s-]/g, "");
    if (!/^01[3-9]\d{8}$/.test(cleanPhone)) {
      const message = "Enter a valid 11-digit Bangladeshi mobile number (e.g. 01712345678)";
      setFormError(message);
      toast.error(message);
      return;
    }
    if (!DISTRICTS.includes(district as (typeof DISTRICTS)[number])) {
      const message = "Please select your delivery district";
      setFormError(message);
      toast.error(message);
      return;
    }
    if (address.trim().length < 5) {
      const message = "Please enter a complete delivery address";
      setFormError(message);
      toast.error(message);
      return;
    }
    if (!qtyValid) {
      const message = qtyHint || "Please enter a valid quantity";
      setFormError(message);
      toast.error(message);
      return;
    }

    setSubmitting(true);
    try {
      const result = await apiFetch<{
        order: { _id: string; tranId: string; totalAmount: number };
        gatewayUrl: string;
        mode: string;
      }>("/orders", {
        method: "POST",
        body: JSON.stringify({
          batchId: batch._id,
          quantityKg: qtyNum,
          buyerPhone: cleanPhone,
          deliveryDistrict: district,
          deliveryAddress: address.trim(),
        }),
      });

      if (!result?.gatewayUrl) {
        throw new Error("Payment gateway did not return a checkout link");
      }
      toast.success("Order reserved! Redirecting to secure payment...");
      window.location.assign(result.gatewayUrl);
    } catch (err) {
      const message = getErrorMessage(err);
      setFormError(message);
      toast.error(message);
      setSubmitting(false);
    }
  }

  const closedReason =
    batch.status !== "open"
      ? `Pre-orders are closed because this batch is now ${batch.status}.`
      : harvestPassed
        ? "Orders are closed because the harvest date has already passed."
        : null;

  return (
    <div className="container-shell py-6 sm:py-8">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-muted-foreground"
      >
        <Link href="/" className="transition-colors hover:text-primary">
          Home
        </Link>
        <ChevronRight className="size-3.5" />
        <Link href="/batches" className="transition-colors hover:text-primary">
          Harvest Batches
        </Link>
        <ChevronRight className="size-3.5" />
        <span className="max-w-[16rem] truncate text-foreground sm:max-w-none">
          {batch.title}
        </span>
      </nav>

      <div className="mt-5 grid gap-8 lg:grid-cols-[minmax(0,1fr)_400px] xl:grid-cols-[minmax(0,1fr)_430px]">
        {/* ============================ LEFT COLUMN ============================ */}
        <div className="min-w-0 space-y-6">
          {/* Image */}
          <div className="relative overflow-hidden rounded-[1.75rem] border border-border bg-muted shadow-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={batch.image}
              alt={batch.title}
              className="aspect-[16/9] max-h-[28rem] w-full object-cover"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/15" />

            <div className="absolute top-4 left-4 flex flex-wrap gap-2">
              <Badge
                variant="outline"
                className="rounded-full border-white/25 bg-black/40 px-3 py-1 text-xs font-semibold text-white backdrop-blur"
              >
                {batch.category}
              </Badge>
              {batch.status === "open" && !soldOut ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-xs font-bold tracking-wide text-primary uppercase shadow-sm backdrop-blur">
                  <span className="size-1.5 animate-pulse rounded-full bg-leaf" />
                  Open for pre-order
                </span>
              ) : batch.status === "open" ? (
                <span className="rounded-full bg-rose-600 px-3 py-1 text-xs font-bold tracking-wide text-white uppercase shadow-sm">
                  Sold Out
                </span>
              ) : (
                <span className="rounded-full bg-slate-900/85 px-3 py-1 text-xs font-bold tracking-wide text-white uppercase capitalize shadow-sm backdrop-blur">
                  {batch.status}
                </span>
              )}
            </div>

            <div className="absolute bottom-4 left-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-semibold text-white drop-shadow">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="size-4" />
                {batch.district}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Users className="size-4" />
                {batch.farmName}
              </span>
            </div>
          </div>

          {/* Title block */}
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold tracking-[0.14em] text-primary uppercase">
                {batch.cropName}
              </span>
              {batch.rating ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400">
                  <Stars value={batch.rating} className="[&_svg]:size-3.5" />
                  {batch.rating} ({batch.reviewCount}{" "}
                  {batch.reviewCount === 1 ? "review" : "reviews"})
                </span>
              ) : (
                <span className="text-xs text-muted-foreground">
                  No reviews yet
                </span>
              )}
            </div>
            <h1 className="mt-2 font-heading text-2xl leading-tight font-semibold tracking-tight text-balance text-foreground sm:text-3xl lg:text-4xl">
              {batch.title}
            </h1>
          </div>

          {/* Quick facts */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Fact
              icon={<CalendarDays className="size-4.5" />}
              label="Harvest date"
              value={formatDate(batch.harvestDate)}
              hint={
                harvestPassed
                  ? "Harvest date passed"
                  : days === 1
                    ? "Tomorrow"
                    : `In ${days} days`
              }
              accent
            />
            <Fact
              icon={<MapPin className="size-4.5" />}
              label="From district"
              value={batch.district}
              hint="Delivered nationwide"
            />
            <Fact
              icon={<Weight className="size-4.5" />}
              label="Available now"
              value={`${formatNumber(batch.availableKg)} kg`}
              hint={`of ${formatNumber(batch.totalKg)} kg batch`}
            />
            <Fact
              icon={<Package className="size-4.5" />}
              label="Minimum order"
              value={`${formatNumber(batch.minOrderKg)} kg`}
              hint={`Delivery ${formatBDT(batch.deliveryCharge)}`}
            />
          </div>

          {/* Description */}
          <section className="rounded-3xl border border-border bg-card p-5 sm:p-6">
            <h2 className="font-heading text-xl font-semibold text-foreground">
              About this harvest
            </h2>
            <p className="mt-3 text-sm leading-relaxed whitespace-pre-line text-muted-foreground sm:text-[0.95rem]">
              {batch.description}
            </p>

            <div className="mt-6 rounded-2xl bg-muted/50 p-4">
              <HarvestProgress
                totalKg={batch.totalKg}
                availableKg={batch.availableKg}
              />
              <div className="mt-3 grid grid-cols-3 gap-3 text-center text-xs">
                <div className="rounded-xl bg-card px-2 py-2.5 ring-1 ring-border">
                  <p className="font-heading text-base font-bold text-foreground">
                    {formatNumber(batch.totalKg)} kg
                  </p>
                  <p className="mt-0.5 text-muted-foreground">Total harvest</p>
                </div>
                <div className="rounded-xl bg-card px-2 py-2.5 ring-1 ring-border">
                  <p className="font-heading text-base font-bold text-primary">
                    {formatNumber(soldKg)} kg
                  </p>
                  <p className="mt-0.5 text-muted-foreground">Pre-ordered</p>
                </div>
                <div className="rounded-xl bg-card px-2 py-2.5 ring-1 ring-border">
                  <p className="font-heading text-base font-bold text-[#b0670f] dark:text-amber-300">
                    {formatNumber(batch.availableKg)} kg
                  </p>
                  <p className="mt-0.5 text-muted-foreground">Still available</p>
                </div>
              </div>
            </div>
          </section>

          {/* Reviews */}
          <section className="rounded-3xl border border-border bg-card p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 font-heading text-xl font-semibold text-foreground">
                <MessageSquareText className="size-5 text-primary" />
                Buyer reviews
              </h2>
              {batch.rating ? (
                <span className="text-sm text-muted-foreground">
                  <span className="font-bold text-foreground">{batch.rating}</span>{" "}
                  average from {batch.reviewCount}{" "}
                  {batch.reviewCount === 1 ? "buyer" : "buyers"}
                </span>
              ) : null}
            </div>

            {!batch.reviews || batch.reviews.length === 0 ? (
              <div className="mt-4 rounded-2xl border border-dashed border-border bg-muted/30 px-4 py-8 text-center">
                <p className="text-sm font-medium text-foreground">
                  No reviews yet for this batch
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Reviews are written by buyers after their harvest is delivered.
                </p>
              </div>
            ) : (
              <ul className="mt-4 space-y-4">
                {batch.reviews.map((review) => (
                  <li
                    key={review._id}
                    className="rounded-2xl border border-border bg-background/60 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="flex size-8 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                          {(review.buyerName || "B").charAt(0).toUpperCase()}
                        </span>
                        <div>
                          <p className="text-sm font-semibold text-foreground">
                            {review.buyerName}
                          </p>
                          <p className="text-[0.7rem] text-muted-foreground">
                            Verified buyer · {formatDate(review.createdAt)}
                          </p>
                        </div>
                      </div>
                      <Stars value={review.rating} />
                    </div>
                    {review.review && (
                      <p className="mt-3 text-sm leading-relaxed text-foreground/85">
                        “{review.review}”
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* AI tips */}
          <BatchTips
            batchId={batch._id}
            role={role}
            isLoggedIn={Boolean(user)}
            isSessionPending={sessionPending}
          />
        </div>

        {/* ============================ RIGHT COLUMN =========================== */}
        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          {/* Order card */}
          <section
            id="pre-order"
            className="scroll-mt-24 overflow-hidden rounded-3xl border border-border bg-card shadow-lg shadow-primary/5"
          >
            <div className="bg-gradient-to-br from-primary to-[#17492b] px-5 py-5 text-primary-foreground">
              <div className="flex items-end justify-between gap-3">
                <div>
                  <p className="text-[0.68rem] font-bold tracking-[0.16em] text-primary-foreground/70 uppercase">
                    Farm-gate price
                  </p>
                  <p className="mt-1 font-heading text-3xl leading-none font-bold">
                    {formatBDT(batch.pricePerKg)}
                    <span className="ml-1 font-sans text-sm font-medium opacity-80">
                      / kg
                    </span>
                  </p>
                </div>
                <div className="text-right text-xs text-primary-foreground/80">
                  <p>+ Delivery {formatBDT(batch.deliveryCharge)}</p>
                  <p className="mt-0.5">Min. {formatNumber(batch.minOrderKg)} kg</p>
                </div>
              </div>
            </div>

            <div className="p-5">
              {/* State 1: sold out */}
              {batch.status === "open" && soldOut ? (
                <UnavailablePanel
                  icon={<Lock className="size-5" />}
                  title="This batch is sold out"
                  description="Every kilogram of this harvest has already been pre-ordered. Explore other open batches for fresh harvests."
                />
              ) : closedReason ? (
                /* State 2: not open / harvest passed */
                <UnavailablePanel
                  icon={<Clock className="size-5" />}
                  title={
                    harvestPassed && batch.status === "open"
                      ? "Orders are closed"
                      : `Batch ${batch.status}`
                  }
                  description={closedReason}
                />
              ) : !canOrder ? (
                <UnavailablePanel
                  icon={<Lock className="size-5" />}
                  title="Pre-orders are unavailable"
                  description="This harvest batch cannot be pre-ordered right now."
                />
              ) : sessionPending ? (
                <div className="flex items-center gap-2 py-4 text-sm text-muted-foreground">
                  <Loader2 className="size-4 animate-spin" />
                  Checking your account...
                </div>
              ) : !user ? (
                /* State 3: logged out */
                <div className="space-y-4">
                  <div className="rounded-2xl bg-leaf-soft/70 p-4">
                    <p className="flex items-center gap-2 text-sm font-semibold text-primary">
                      <ShoppingBasket className="size-4" />
                      Login to pre-order this harvest
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                      Create a free buyer account or sign in to reserve your
                      kilograms. You&apos;ll be taken straight to secure payment.
                    </p>
                  </div>
                  <Button
                    render={
                      <Link
                        href={`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`}
                      />
                    }
                    size="xl"
                    className="h-11 w-full rounded-xl shadow-sm shadow-primary/20"
                  >
                    Login to Pre-order
                  </Button>
                  <p className="text-center text-xs text-muted-foreground">
                    New to KrishiHaat?{" "}
                    <Link
                      href={`/register?callbackUrl=${encodeURIComponent(callbackUrl)}`}
                      className="font-semibold text-primary underline-offset-4 hover:underline"
                    >
                      Create a buyer account
                    </Link>
                  </p>
                </div>
              ) : !isBuyer ? (
                /* State 4: operator / admin */
                <div className="space-y-4">
                  <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-500/25 dark:bg-amber-500/10">
                    <p className="flex items-center gap-2 text-sm font-semibold text-amber-900 dark:text-amber-200">
                      <ShieldCheck className="size-4" />
                      Only buyers can place orders.
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-amber-800/80 dark:text-amber-100/70">
                      You are signed in as {role === "admin" ? "an admin" : "an operator"}.
                      Pre-orders can only be placed from a buyer account.
                    </p>
                  </div>
                  <Button
                    render={<Link href={dashboardPathForRole(role)} />}
                    variant="outline"
                    size="xl"
                    className="h-11 w-full rounded-xl"
                  >
                    Go to my dashboard
                  </Button>
                </div>
              ) : (
                /* State 5: buyer order form */
                <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                  <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="buyer-name">Full name</Label>
                      <Input
                        id="buyer-name"
                        value={user.name || ""}
                        readOnly
                        disabled
                        aria-readonly="true"
                        className={READONLY_CLASS}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="buyer-email">Email</Label>
                      <Input
                        id="buyer-email"
                        type="email"
                        value={user.email || ""}
                        readOnly
                        disabled
                        aria-readonly="true"
                        className={cn(READONLY_CLASS, "truncate")}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="buyer-phone">
                      Phone number <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="buyer-phone"
                      type="tel"
                      inputMode="numeric"
                      placeholder="01XXXXXXXXX"
                      value={phone}
                      onChange={(event) => setPhone(event.target.value)}
                      disabled={submitting}
                      className="h-10 rounded-xl"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="delivery-district">
                      Delivery district <span className="text-destructive">*</span>
                    </Label>
                    <select
                      id="delivery-district"
                      value={district}
                      onChange={(event) => setDistrict(event.target.value)}
                      disabled={submitting}
                      required
                      className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40 disabled:opacity-60"
                    >
                      <option value="">Select your district</option>
                      {DISTRICTS.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="delivery-address">
                      Full delivery address <span className="text-destructive">*</span>
                    </Label>
                    <Textarea
                      id="delivery-address"
                      placeholder="House / road / area, landmark..."
                      value={address}
                      onChange={(event) => setAddress(event.target.value)}
                      disabled={submitting}
                      rows={2}
                      className="min-h-[4.25rem] rounded-xl"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="quantity">
                      Quantity (kg) <span className="text-destructive">*</span>
                    </Label>
                    <div className="flex items-stretch gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={() => stepQuantity(-1)}
                        disabled={submitting || qtyNum <= batch.minOrderKg}
                        aria-label="Decrease quantity by 1 kg"
                        className="size-10 rounded-xl"
                      >
                        <Minus className="size-4" />
                      </Button>
                      <Input
                        id="quantity"
                        type="number"
                        inputMode="numeric"
                        min={batch.minOrderKg}
                        max={batch.availableKg}
                        step={1}
                        value={quantity}
                        onChange={(event) => setQuantity(event.target.value)}
                        disabled={submitting}
                        className="h-10 rounded-xl text-center font-semibold"
                        required
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={() => stepQuantity(1)}
                        disabled={submitting || qtyNum >= batch.availableKg}
                        aria-label="Increase quantity by 1 kg"
                        className="size-10 rounded-xl"
                      >
                        <Plus className="size-4" />
                      </Button>
                    </div>
                    {qtyHint ? (
                      <p className="text-xs text-muted-foreground">{qtyHint}</p>
                    ) : (
                      <p className="text-xs font-medium text-leaf">
                        {formatNumber(qtyNum)} kg selected — available now.
                      </p>
                    )}
                  </div>

                  {/* Live price summary */}
                  <div className="space-y-2 rounded-2xl bg-muted/60 p-4 text-sm">
                    <div className="flex items-center justify-between text-muted-foreground">
                      <span>
                        {qtyValid ? formatNumber(qtyNum) : "—"} kg ×{" "}
                        {formatBDT(batch.pricePerKg)}
                      </span>
                      <span className="font-medium text-foreground">
                        {formatBDT(subtotal)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5">
                        <Truck className="size-3.5" />
                        Delivery charge
                      </span>
                      <span className="font-medium text-foreground">
                        {formatBDT(batch.deliveryCharge)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between border-t border-dashed border-border pt-2.5">
                      <span className="font-semibold text-foreground">
                        Total payable
                      </span>
                      <span className="font-heading text-xl font-bold text-primary">
                        {formatBDT(total)}
                      </span>
                    </div>
                  </div>

                  {formError && (
                    <div
                      role="alert"
                      className="rounded-xl border border-destructive/25 bg-destructive/5 px-3.5 py-2.5 text-xs font-medium text-destructive"
                    >
                      {formError}
                    </div>
                  )}

                  <Button
                    type="submit"
                    size="xl"
                    disabled={submitting || !qtyValid}
                    className="h-12 w-full rounded-xl text-[0.95rem] shadow-lg shadow-primary/20"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="size-4.5 animate-spin" />
                        Starting secure payment...
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="size-4.5" />
                        Proceed to Payment
                        {qtyValid ? ` · ${formatBDT(total)}` : ""}
                      </>
                    )}
                  </Button>
                  <p className="text-center text-[0.7rem] leading-relaxed text-muted-foreground">
                    Your order is reserved instantly. The total is calculated
                    securely on the server at checkout.
                  </p>
                </form>
              )}
            </div>
          </section>

          {/* Operator summary */}
          <section className="rounded-3xl border border-border bg-card p-5">
            <p className="text-[0.68rem] font-bold tracking-[0.16em] text-muted-foreground uppercase">
              Sold by
            </p>
            <div className="mt-3 flex items-center gap-3">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary font-heading text-lg font-bold text-primary-foreground">
                {(batch.farmName || batch.operatorName || "K").charAt(0).toUpperCase()}
              </span>
              <div className="min-w-0">
                <p className="truncate font-heading text-lg leading-tight font-semibold text-foreground">
                  {batch.farmName}
                </p>
                <p className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-leaf">
                  <BadgeCheck className="size-3.5" />
                  Verified farmer group
                </p>
              </div>
            </div>

            <dl className="mt-4 space-y-2.5 border-t border-dashed border-border pt-4 text-sm">
              <div className="flex items-center justify-between gap-3">
                <dt className="flex items-center gap-2 text-muted-foreground">
                  <Users className="size-4" />
                  Operator
                </dt>
                <dd className="font-medium text-foreground">{batch.operatorName}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="flex items-center gap-2 text-muted-foreground">
                  <MapPin className="size-4" />
                  Location
                </dt>
                <dd className="font-medium text-foreground">{batch.district}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="flex items-center gap-2 text-muted-foreground">
                  <Star className="size-4" />
                  Farm rating
                </dt>
                <dd className="font-medium text-foreground">
                  {batch.farmRating ? (
                    <span className="inline-flex items-center gap-1.5">
                      <Star className="size-3.5 fill-[#e79a2d] text-[#e79a2d]" />
                      {batch.farmRating}
                      <span className="font-normal text-muted-foreground">
                        ({batch.farmReviewCount}{" "}
                        {batch.farmReviewCount === 1 ? "review" : "reviews"})
                      </span>
                    </span>
                  ) : (
                    <span className="text-muted-foreground">New on KrishiHaat</span>
                  )}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="flex items-center gap-2 text-muted-foreground">
                  <Mail className="size-4" />
                  Contact
                </dt>
                <dd className="truncate text-xs font-medium text-foreground">
                  {batch.operatorEmail}
                </dd>
              </div>
            </dl>

            <div className="mt-4 flex items-start gap-2 rounded-2xl bg-leaf-soft/70 p-3 text-xs leading-relaxed text-primary">
              <ShieldCheck className="mt-0.5 size-4 shrink-0" />
              <p>
                This farm was verified by the KrishiHaat admin team. Payments
                are held securely and tracked for every order.
              </p>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}

function Fact({
  icon,
  label,
  value,
  hint,
  accent = false,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  hint?: string;
  accent?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-border bg-card p-3.5",
        accent && "border-[#ecd4ac] bg-[#fff8ec] dark:border-amber-500/20 dark:bg-amber-500/5"
      )}
    >
      <div
        className={cn(
          "flex items-center gap-1.5 text-[0.68rem] font-bold tracking-wide uppercase",
          accent ? "text-[#b0670f] dark:text-amber-300" : "text-muted-foreground"
        )}
      >
        {icon}
        {label}
      </div>
      <p className="mt-2 text-sm leading-tight font-bold text-foreground">{value}</p>
      {hint && <p className="mt-1 text-[0.7rem] text-muted-foreground">{hint}</p>}
    </div>
  );
}

function UnavailablePanel({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-border bg-muted/50 p-4">
        <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
          {icon}
          {title}
        </p>
        <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
          {description}
        </p>
      </div>
      <Button
        render={<Link href="/batches" />}
        variant="outline"
        size="xl"
        className="h-11 w-full rounded-xl"
      >
        Browse other open batches
      </Button>
    </div>
  );
}

export function BatchDetailSkeleton() {
  return (
    <div className="container-shell py-6 sm:py-8">
      <Skeleton className="h-3.5 w-64" />
      <div className="mt-5 grid gap-8 lg:grid-cols-[minmax(0,1fr)_400px] xl:grid-cols-[minmax(0,1fr)_430px]">
        <div className="space-y-6">
          <Skeleton className="aspect-[16/9] max-h-[28rem] w-full rounded-[1.75rem]" />
          <div className="space-y-2.5">
            <Skeleton className="h-3.5 w-40" />
            <Skeleton className="h-9 w-4/5" />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-24 rounded-2xl" />
            ))}
          </div>
          <Skeleton className="h-56 w-full rounded-3xl" />
          <Skeleton className="h-64 w-full rounded-3xl" />
        </div>
        <div className="space-y-5">
          <Skeleton className="h-[30rem] w-full rounded-3xl" />
          <Skeleton className="h-64 w-full rounded-3xl" />
        </div>
      </div>
    </div>
  );
}
