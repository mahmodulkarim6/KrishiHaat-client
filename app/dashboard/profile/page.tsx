"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BadgeCheck,
  CheckCircle2,
  ImageIcon,
  Info,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Save,
  ShieldCheck,
  ShoppingBag,
  Store,
  Tractor,
  TriangleAlert,
  UserRound,
  Users,
} from "lucide-react";
import { toast } from "sonner";

import { ImageUploadButton } from "@/components/image-upload-button";
import { PageHeader, Panel } from "@/components/dashboard/ui";
import { useAsyncData, useDashboardUser } from "@/components/dashboard/use-dashboard";
import { RoleBadge, UserAvatar } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { authClient } from "@/lib/auth-client";
import { apiFetch } from "@/lib/api";
import { DISTRICTS, dashboardPathForRole, roleLabel } from "@/lib/constants";
import type { AppUser } from "@/lib/types";
import { cn } from "@/lib/utils";

const SELECT_CLASS =
  "h-11 w-full rounded-xl border border-input bg-background px-3.5 text-sm text-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40 disabled:opacity-60";

const READONLY_CLASS =
  "h-11 rounded-xl bg-muted/60 px-3.5 text-muted-foreground disabled:opacity-100";

type ProfileForm = {
  name: string;
  image: string;
  phone: string;
  district: string;
  address: string;
  farmName: string;
};

const EMPTY_FORM: ProfileForm = {
  name: "",
  image: "",
  phone: "",
  district: "",
  address: "",
  farmName: "",
};

function cleanPhone(value: string) {
  return value.replace(/[\s-]/g, "");
}

function isValidPhone(value: string) {
  return /^01[3-9]\d{8}$/.test(cleanPhone(value));
}

function isValidImage(value: string) {
  return /^https?:\/\/\S+$/i.test(value) || value.startsWith("/");
}

export default function ProfilePage() {
  const router = useRouter();
  const { user, refetch } = useDashboardUser();

  const profileQuery = useAsyncData<AppUser & { _id?: string }>(
    () => apiFetch<AppUser & { _id?: string }>("/users/profile"),
    []
  );

  const profile = profileQuery.data;
  const role = (profile?.role || user?.role || "user") as "user" | "operator" | "admin";
  const isOperator = role === "operator";
  const isBuyer = role === "user";
  const email = profile?.email || user?.email || "";
  const isVerified = Boolean(profile?.isVerified ?? user?.isVerified);

  const [form, setForm] = React.useState<ProfileForm>(EMPTY_FORM);
  const [initial, setInitial] = React.useState<ProfileForm>(EMPTY_FORM);
  const [errors, setErrors] = React.useState<Partial<Record<keyof ProfileForm, string>>>({});
  const [formError, setFormError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [hydrated, setHydrated] = React.useState(false);
  const [operatorFarmName, setOperatorFarmName] = React.useState("");
  const [operatorError, setOperatorError] = React.useState<string | null>(null);
  const [becomingOperator, setBecomingOperator] = React.useState(false);

  // Hydrate the form once from live profile data (or session fallback).
  React.useEffect(() => {
    if (hydrated) return;
    const source = profile || user;
    if (!source) return;
    const next: ProfileForm = {
      name: source.name || "",
      image: source.image || "",
      phone: source.phone || "",
      district: source.district || "",
      address: source.address || "",
      farmName: isOperator ? source.farmName || "" : "",
    };
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setForm(next);
    setInitial(next);
    setHydrated(true);
  }, [profile, user, isOperator, hydrated]);

  function update<K extends keyof ProfileForm>(key: K, value: ProfileForm[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
    if (formError) setFormError(null);
  }

  const dirty = React.useMemo(() => {
    return (Object.keys(form) as (keyof ProfileForm)[]).some(
      (key) => form[key].trim() !== initial[key].trim()
    );
  }, [form, initial]);

  function validate(): Partial<Record<keyof ProfileForm, string>> {
    const next: Partial<Record<keyof ProfileForm, string>> = {};
    const name = form.name.trim();
    if (name.length < 2) next.name = "Name must be at least 2 characters.";
    if (name.length > 80) next.name = "Name must be at most 80 characters.";

    const image = form.image.trim();
    if (image && !isValidImage(image)) {
      next.image = "Photo must be a valid URL starting with http:// or https://";
    }

    const phone = form.phone.trim();
    if (phone && !isValidPhone(phone)) {
      next.phone = "Enter a valid 11-digit Bangladeshi mobile number (e.g. 01712345678).";
    }

    if (form.district && !DISTRICTS.includes(form.district as (typeof DISTRICTS)[number])) {
      next.district = "Please select a valid district.";
    }

    if (form.address.trim().length > 300) {
      next.address = "Address must be at most 300 characters.";
    }

    if (isOperator && form.farmName.trim().length > 100) {
      next.farmName = "Farm / group name must be at most 100 characters.";
    }
    return next;
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setFormError(null);

    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      const message = "Please fix the highlighted fields before saving.";
      setFormError(message);
      toast.error(message);
      return;
    }

    const payload = {
      name: form.name.trim(),
      image: form.image.trim(),
      phone: cleanPhone(form.phone.trim()),
      district: form.district,
      address: form.address.trim(),
      ...(isOperator ? { farmName: form.farmName.trim() } : {}),
    };

    setSaving(true);
    try {
      // BetterAuth update-user persists the profile fields on the `users`
      // collection and refreshes the session so the navbar / topbar update
      // instantly, without needing to log out.
      const result = await authClient.updateUser(payload);
      if (result?.error) {
        throw new Error(
          result.error.message || "Could not update your profile. Please try again."
        );
      }
      await refetch();
      profileQuery.reload();
      router.refresh();
      const saved: ProfileForm = {
        ...form,
        name: payload.name,
        image: payload.image,
        phone: payload.phone,
        address: payload.address,
        farmName: payload.farmName ?? "",
      };
      setForm(saved);
      setInitial(saved);
      toast.success("Profile updated — your new details are live.");
    } catch (err) {
      const message =
        err instanceof Error && err.message
          ? err.message
          : "Could not update your profile. Please try again.";
      setFormError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  async function handleBecomeOperator() {
    if (becomingOperator || saving) return;
    const farmName = operatorFarmName.trim();
    if (farmName.length < 2) {
      setOperatorError(
        "Please enter your farm or farmer group name (at least 2 characters)."
      );
      return;
    }
    if (farmName.length > 100) {
      setOperatorError("Farm / group name must be at most 100 characters.");
      return;
    }

    const payload: Record<string, string> = { farmName };
    const cleanPhoneValue = cleanPhone(form.phone.trim());
    if (cleanPhoneValue && isValidPhone(cleanPhoneValue)) {
      payload.phone = cleanPhoneValue;
    }
    if (DISTRICTS.includes(form.district as (typeof DISTRICTS)[number])) {
      payload.district = form.district;
    }
    if (form.address.trim()) payload.address = form.address.trim();

    setOperatorError(null);
    setBecomingOperator(true);
    try {
      await apiFetch<AppUser>("/users/become-operator", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      toast.success(
        "Operator account created! Your farm is now pending admin verification."
      );
      await refetch();
      // Full navigation so the dashboard shell picks up the new role + menus.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/dashboard/operator");
    } catch (err) {
      const message =
        err instanceof Error && err.message
          ? err.message
          : "Could not switch your account to an operator. Please try again.";
      setOperatorError(message);
      toast.error(message);
      setBecomingOperator(false);
    }
  }

  function handleReset() {
    setForm(initial);
    setErrors({});
    setFormError(null);
    toast.message("Unsaved changes discarded.");
  }

  const previewName = form.name.trim() || user?.name || "Your name";
  const previewImage = form.image.trim() && isValidImage(form.image.trim()) ? form.image.trim() : user?.image;
  const loadingProfile = profileQuery.loading && !hydrated;

  return (
    <div>
      <PageHeader
        eyebrow="Account Settings"
        title="My Profile"
        description="Keep your contact and farm details up to date. Your name and photo update across the navbar and dashboard immediately — no logout needed."
        actions={
          <Button
            variant="outline"
            onClick={() => profileQuery.reload()}
            disabled={profileQuery.loading || saving}
            className="rounded-full"
          >
            <RefreshCw
              className={cn("size-4", profileQuery.loading && "animate-spin")}
            />
            Refresh
          </Button>
        }
      />

      {profileQuery.error && (
        <div className="mb-6 flex flex-col gap-2 rounded-2xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-xs font-medium text-destructive sm:flex-row sm:items-center sm:justify-between">
          <span className="flex items-start gap-2">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" />
            Could not load your latest profile ({profileQuery.error}). Showing your
            session details instead.
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={profileQuery.reload}
            className="shrink-0 rounded-full"
          >
            Try again
          </Button>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        noValidate
        className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_330px]"
      >
        {/* ============================ MAIN COLUMN ============================ */}
        <div className="min-w-0 space-y-6">
          {/* Identity card */}
          <Panel className="p-5 sm:p-6">
            <div className="flex items-center gap-2.5">
              <span className="flex size-9 items-center justify-center rounded-xl bg-leaf-soft text-primary">
                <UserRound className="size-4.5" />
              </span>
              <div>
                <h3 className="font-heading text-lg font-semibold text-foreground">
                  Basic information
                </h3>
                <p className="text-xs text-muted-foreground">
                  Your public name and how you appear across KrishiHaat.
                </p>
              </div>
            </div>

            {loadingProfile ? (
              <div className="mt-6 space-y-4">
                <div className="h-11 w-full animate-pulse rounded-xl bg-muted" />
                <div className="h-11 w-full animate-pulse rounded-xl bg-muted" />
                <div className="h-11 w-full animate-pulse rounded-xl bg-muted" />
              </div>
            ) : (
              <>
                {/* Avatar + name */}
                <div className="mt-5 flex flex-col gap-4 rounded-2xl border border-border bg-muted/30 p-4 sm:flex-row sm:items-center">
                  <UserAvatar
                    name={previewName}
                    image={previewImage}
                    className="size-16 text-base ring-4 ring-primary/10"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-heading text-lg leading-tight font-semibold text-foreground">
                      {previewName}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      <RoleBadge role={role} />
                      {isOperator &&
                        (isVerified ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[0.65rem] font-bold text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300">
                            <BadgeCheck className="size-3" />
                            Verified operator
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[0.65rem] font-bold text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
                            Verification pending
                          </span>
                        ))}
                    </div>
                    <p className="mt-1.5 text-xs text-muted-foreground">
                      Member since{" "}
                      {profile?.createdAt
                        ? new Date(profile.createdAt).toLocaleDateString("en-GB", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })
                        : "—"}
                    </p>
                  </div>
                </div>

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="profile-name">
                      Full name <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="profile-name"
                      value={form.name}
                      onChange={(event) => update("name", event.target.value)}
                      disabled={saving}
                      maxLength={80}
                      autoComplete="name"
                      aria-invalid={Boolean(errors.name)}
                      className="h-11 rounded-xl px-3.5 text-sm"
                    />
                    {errors.name ? (
                      <p className="text-xs font-medium text-destructive">{errors.name}</p>
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        This is the name buyers and operators see on orders.
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="profile-image">Photo URL</Label>
                    <div className="flex gap-2">
                      <div className="relative min-w-0 flex-1">
                        <ImageIcon className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          id="profile-image"
                          type="url"
                          placeholder="https://... (leave empty for initials)"
                          value={form.image}
                          onChange={(event) => update("image", event.target.value)}
                          disabled={saving}
                          aria-invalid={Boolean(errors.image)}
                          className="h-11 rounded-xl pr-3.5 pl-10 text-sm"
                        />
                      </div>
                      <ImageUploadButton
                        onUploaded={(url) => update("image", url)}
                        disabled={saving}
                        label="Upload"
                        className="h-11 shrink-0 rounded-xl px-3.5"
                      />
                    </div>
                    {errors.image ? (
                      <p className="text-xs font-medium text-destructive">{errors.image}</p>
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        Upload a square photo (up to 5 MB) or paste a direct link. Leave
                        blank to use your initials.
                      </p>
                    )}
                  </div>
                </div>

                {/* Read-only account fields */}
                <div className="mt-5 grid gap-4 border-t border-dashed border-border pt-5 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="profile-email" className="flex items-center gap-1.5">
                      <Mail className="size-3.5 text-muted-foreground" />
                      Email address
                      <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[0.62rem] font-semibold text-muted-foreground">
                        <Lock className="size-2.5" /> Read-only
                      </span>
                    </Label>
                    <Input
                      id="profile-email"
                      value={email}
                      readOnly
                      disabled
                      className={cn(READONLY_CLASS, "truncate")}
                    />
                    <p className="text-xs text-muted-foreground">
                      Your email is used to sign in and can&apos;t be changed here.
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="profile-role" className="flex items-center gap-1.5">
                      <ShieldCheck className="size-3.5 text-muted-foreground" />
                      Account role
                      <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[0.62rem] font-semibold text-muted-foreground">
                        <Lock className="size-2.5" /> Read-only
                      </span>
                    </Label>
                    <Input
                      id="profile-role"
                      value={roleLabel(role)}
                      readOnly
                      disabled
                      className={READONLY_CLASS}
                    />
                    <p className="text-xs text-muted-foreground">
                      Buyers can switch to an operator account from this page.
                      Admins review and verify every farm.
                    </p>
                  </div>
                </div>
              </>
            )}
          </Panel>

          {/* Contact & location */}
          <Panel className="p-5 sm:p-6">
            <div className="flex items-center gap-2.5">
              <span className="flex size-9 items-center justify-center rounded-xl bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300">
                <MapPin className="size-4.5" />
              </span>
              <div>
                <h3 className="font-heading text-lg font-semibold text-foreground">
                  Contact &amp; location
                </h3>
                <p className="text-xs text-muted-foreground">
                  Used to pre-fill your delivery details when you place pre-orders.
                </p>
              </div>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="profile-phone" className="flex items-center gap-1.5">
                  <Phone className="size-3.5 text-muted-foreground" />
                  Phone number
                </Label>
                <Input
                  id="profile-phone"
                  type="tel"
                  inputMode="tel"
                  placeholder="01XXXXXXXXX"
                  value={form.phone}
                  onChange={(event) => update("phone", event.target.value)}
                  disabled={saving || loadingProfile}
                  aria-invalid={Boolean(errors.phone)}
                  className="h-11 rounded-xl px-3.5 text-sm"
                />
                {errors.phone ? (
                  <p className="text-xs font-medium text-destructive">{errors.phone}</p>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    11-digit Bangladeshi mobile number, e.g. 01712345678.
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="profile-district">District</Label>
                <select
                  id="profile-district"
                  value={form.district}
                  onChange={(event) => update("district", event.target.value)}
                  disabled={saving || loadingProfile}
                  aria-invalid={Boolean(errors.district)}
                  className={SELECT_CLASS}
                >
                  <option value="">Select your district</option>
                  {DISTRICTS.map((district) => (
                    <option key={district} value={district}>
                      {district}
                    </option>
                  ))}
                </select>
                {errors.district ? (
                  <p className="text-xs font-medium text-destructive">{errors.district}</p>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Pick the district where you receive deliveries.
                  </p>
                )}
              </div>
            </div>

            <div className="mt-4 space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="profile-address">Delivery address</Label>
                <span className="text-[0.68rem] text-muted-foreground">
                  {form.address.length}/300
                </span>
              </div>
              <Textarea
                id="profile-address"
                rows={3}
                maxLength={300}
                placeholder="House / road / village, area, upazila..."
                value={form.address}
                onChange={(event) => update("address", event.target.value)}
                disabled={saving || loadingProfile}
                aria-invalid={Boolean(errors.address)}
                className="min-h-[5.5rem] rounded-xl text-sm leading-relaxed"
              />
              {errors.address ? (
                <p className="text-xs font-medium text-destructive">{errors.address}</p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  We&apos;ll pre-fill this in the order form on every harvest batch. You
                  can still edit it per order.
                </p>
              )}
            </div>

            {isOperator && (
              <div className="mt-5 space-y-1.5 border-t border-dashed border-border pt-5">
                <Label htmlFor="profile-farm" className="flex items-center gap-1.5">
                  <Store className="size-3.5 text-muted-foreground" />
                  Farm / farmer group name
                </Label>
                <Input
                  id="profile-farm"
                  placeholder="e.g. Green Delta Agro Farm"
                  value={form.farmName}
                  onChange={(event) => update("farmName", event.target.value)}
                  disabled={saving || loadingProfile}
                  maxLength={100}
                  aria-invalid={Boolean(errors.farmName)}
                  className="h-11 rounded-xl px-3.5 text-sm"
                />
                {errors.farmName ? (
                  <p className="text-xs font-medium text-destructive">{errors.farmName}</p>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Shown to buyers on every batch and order you fulfil. Only operator
                    accounts can have a farm / group name.
                  </p>
                )}
              </div>
            )}
          </Panel>

          {/* Buyer-only: self-service upgrade to an unverified operator */}
          {isBuyer && (
            <Panel className="p-5 sm:p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-leaf-soft text-primary">
                  <Tractor className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="font-heading text-lg font-semibold text-foreground">
                    Sell your own harvest? Become an operator
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    Switch this buyer account to a farm operator account. This
                    works for email and Google accounts: your profile and past
                    orders stay, and our admin team verifies your farm before
                    batches go live.
                  </p>

                  <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-end">
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <Label htmlFor="become-operator-farm">
                        Farm / farmer group name{" "}
                        <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        id="become-operator-farm"
                        placeholder="e.g. Barind Mango Growers"
                        value={operatorFarmName}
                        onChange={(event) => {
                          setOperatorFarmName(event.target.value);
                          if (operatorError) setOperatorError(null);
                        }}
                        onKeyDown={(event) => {
                          if (event.key === "Enter") {
                            event.preventDefault();
                            void handleBecomeOperator();
                          }
                        }}
                        disabled={becomingOperator || saving}
                        maxLength={100}
                        aria-invalid={Boolean(operatorError)}
                        className="h-11 rounded-xl px-3.5 text-sm"
                      />
                    </div>
                    <Button
                      type="button"
                      onClick={() => void handleBecomeOperator()}
                      disabled={becomingOperator || saving}
                      className="h-11 shrink-0 rounded-xl px-5 shadow-sm shadow-primary/20"
                    >
                      {becomingOperator ? (
                        <>
                          <Loader2 className="size-4 animate-spin" />
                          Switching...
                        </>
                      ) : (
                        <>
                          <Tractor className="size-4" />
                          Become an Operator
                        </>
                      )}
                    </Button>
                  </div>

                  {operatorError ? (
                    <p className="mt-2 text-xs font-medium text-destructive">
                      {operatorError}
                    </p>
                  ) : (
                    <p className="mt-2 text-xs text-muted-foreground">
                      You&apos;ll be switched immediately and taken to the
                      operator dashboard while an admin reviews your farm.
                    </p>
                  )}
                </div>
              </div>
            </Panel>
          )}
        </div>

        {/* ============================ SIDE COLUMN ============================ */}
        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <Panel className="p-5">
            <p className="text-[0.68rem] font-bold tracking-[0.16em] text-muted-foreground uppercase">
              Live preview
            </p>
            <div className="mt-4 flex items-center gap-3">
              <UserAvatar
                name={previewName}
                image={previewImage}
                className="size-12 ring-2 ring-primary/15"
              />
              <div className="min-w-0">
                <p className="truncate font-heading text-base leading-tight font-semibold text-foreground">
                  {previewName}
                </p>
                <div className="mt-1 flex items-center gap-1.5">
                  <RoleBadge role={role} />
                </div>
              </div>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              This is how you&apos;ll appear in the top bar and navbar once you save.
            </p>
          </Panel>

          <Panel className="p-5">
            <p className="text-[0.68rem] font-bold tracking-[0.16em] text-muted-foreground uppercase">
              Account summary
            </p>
            <dl className="mt-3 space-y-2.5 text-sm">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">Email</dt>
                <dd className="max-w-[11rem] truncate text-xs font-semibold text-foreground">
                  {email || "—"}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">Role</dt>
                <dd className="font-semibold text-foreground">{roleLabel(role)}</dd>
              </div>
              {isOperator && (
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted-foreground">Verification</dt>
                  <dd>
                    {isVerified ? (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-primary">
                        <BadgeCheck className="size-3.5" /> Verified
                      </span>
                    ) : (
                      <span className="text-xs font-bold text-amber-700 dark:text-amber-300">
                        Pending review
                      </span>
                    )}
                  </dd>
                </div>
              )}
              <div className="flex items-center justify-between gap-3 border-t border-dashed border-border pt-2.5">
                <dt className="text-muted-foreground">Saved district</dt>
                <dd className="max-w-[11rem] truncate text-xs font-semibold text-foreground">
                  {initial.district || "—"}
                </dd>
              </div>
            </dl>

            {formError && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2 rounded-xl border border-destructive/25 bg-destructive/5 px-3.5 py-2.5 text-xs font-medium text-destructive"
              >
                <TriangleAlert className="mt-0.5 size-4 shrink-0" />
                <p>{formError}</p>
              </div>
            )}

            <Button
              type="submit"
              size="xl"
              disabled={saving || loadingProfile || !dirty}
              className="mt-4 h-12 w-full rounded-xl text-[0.95rem] shadow-lg shadow-primary/20"
            >
              {saving ? (
                <>
                  <Loader2 className="size-4.5 animate-spin" />
                  Saving changes...
                </>
              ) : (
                <>
                  <Save className="size-4.5" />
                  {dirty ? "Save changes" : "All changes saved"}
                </>
              )}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={handleReset}
              disabled={saving || !dirty}
              className="mt-2 w-full rounded-xl"
            >
              Discard changes
            </Button>
            <p className="mt-2 flex items-start justify-center gap-1.5 text-center text-[0.68rem] text-muted-foreground">
              {dirty ? (
                <>
                  <Info className="mt-0.5 size-3 shrink-0 text-amber-600" />
                  You have unsaved changes.
                </>
              ) : (
                <>
                  <CheckCircle2 className="mt-0.5 size-3 shrink-0 text-leaf" />
                  Profile is up to date.
                </>
              )}
            </p>
          </Panel>

          <Panel className="p-5">
            <p className="text-[0.68rem] font-bold tracking-[0.16em] text-muted-foreground uppercase">
              Quick links
            </p>
            <div className="mt-2 space-y-1">
              <Link
                href={dashboardPathForRole(role)}
                className="flex items-center gap-2.5 rounded-xl px-2.5 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted/60"
              >
                <span className="flex size-8 items-center justify-center rounded-lg bg-leaf-soft text-primary">
                  {role === "admin" ? (
                    <ShieldCheck className="size-4" />
                  ) : role === "operator" ? (
                    <Store className="size-4" />
                  ) : (
                    <ShoppingBag className="size-4" />
                  )}
                </span>
                Go to my dashboard
              </Link>
              {role === "admin" && (
                <Link
                  href="/dashboard/admin/users"
                  className="flex items-center gap-2.5 rounded-xl px-2.5 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted/60"
                >
                  <span className="flex size-8 items-center justify-center rounded-lg bg-[#fbe9cd] text-[#b0670f] dark:bg-amber-500/15 dark:text-amber-300">
                    <Users className="size-4" />
                  </span>
                  Manage users &amp; operators
                </Link>
              )}
            </div>
          </Panel>
        </aside>
      </form>
    </div>
  );
}
