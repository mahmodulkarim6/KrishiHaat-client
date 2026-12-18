"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BadgeCheck,
  CalendarDays,
  CheckCircle2,
  CircleDollarSign,
  ImageIcon,
  Info,
  Leaf,
  Loader2,
  Lock,
  Mail,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Sprout,
  Store,
  TriangleAlert,
  UserRound,
  Wand2,
  Weight,
  Wheat,
} from "lucide-react";
import { toast } from "sonner";

import { ImageUploadButton } from "@/components/image-upload-button";
import { PageHeader, Panel } from "@/components/dashboard/ui";
import { useAsyncData, useDashboardUser } from "@/components/dashboard/use-dashboard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { apiFetch, getErrorMessage, publicFetch } from "@/lib/api";
import { DISTRICTS, formatBDT } from "@/lib/constants";
import type { AppUser, Crop } from "@/lib/types";
import { cn } from "@/lib/utils";

const SELECT_CLASS =
  "h-11 w-full rounded-xl border border-input bg-background px-3.5 text-sm text-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40 disabled:opacity-60";

const READONLY_CLASS =
  "h-11 rounded-xl bg-muted/60 px-3.5 text-muted-foreground disabled:opacity-100";

function tomorrowISO() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

type FormState = {
  cropId: string;
  title: string;
  description: string;
  keywords: string;
  image: string;
  district: string;
  harvestDate: string;
  totalKg: string;
  minOrderKg: string;
  pricePerKg: string;
  deliveryCharge: string;
};

const INITIAL_FORM: FormState = {
  cropId: "",
  title: "",
  description: "",
  keywords: "",
  image: "",
  district: "",
  harvestDate: "",
  totalKg: "",
  minOrderKg: "",
  pricePerKg: "",
  deliveryCharge: "120",
};

export default function AddBatchPage() {
  const router = useRouter();
  const { user } = useDashboardUser();

  const profileQuery = useAsyncData<AppUser & { isVerified?: boolean }>(
    () => apiFetch<AppUser & { isVerified?: boolean }>("/users/profile"),
    []
  );
  const cropsQuery = useAsyncData<Crop[]>(
    () => publicFetch<Crop[]>("/crops?active=true"),
    []
  );

  const isVerified = Boolean(profileQuery.data?.isVerified ?? user?.isVerified);
  const checkDone = !profileQuery.loading;
  const crops = React.useMemo(
    () => (cropsQuery.data ?? []).filter((crop) => crop.isActive !== false),
    [cropsQuery.data]
  );

  const [form, setForm] = React.useState<FormState>(INITIAL_FORM);
  const [errors, setErrors] = React.useState<Partial<Record<keyof FormState, string>>>({});
  const [formError, setFormError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  // AI description writer
  const [writingDescription, setWritingDescription] = React.useState(false);
  const [descriptionAiError, setDescriptionAiError] = React.useState<string | null>(null);

  // AI price suggestion
  const [loadingPrice, setLoadingPrice] = React.useState(false);
  const [priceAiError, setPriceAiError] = React.useState<string | null>(null);
  const [priceResult, setPriceResult] = React.useState<{
    suggestion: string;
    market: {
      avgPrice: number | null;
      minPrice: number | null;
      maxPrice: number | null;
      count: number;
    };
    cropName: string;
  } | null>(null);

  const selectedCrop = crops.find((crop) => crop._id === form.cropId) || null;
  const minDate = tomorrowISO();

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
    if (key === "cropId") {
      setPriceResult(null);
      setPriceAiError(null);
      const crop = crops.find((item) => item._id === value);
      if (crop) {
        setForm((prev) => ({
          ...prev,
          image: prev.image || crop.image || "",
          title:
            prev.title ||
            `${crop.name}${prev.district ? ` from ${prev.district}` : ""}`,
        }));
      }
    }
  }

  function handleCropChange(cropId: string) {
    const crop = crops.find((item) => item._id === cropId);
    setForm((prev) => ({
      ...prev,
      cropId,
      image: crop && (!prev.image || crops.some((c) => c.image === prev.image))
        ? crop.image || ""
        : prev.image,
      title:
        crop && (!prev.title || / from /.test(prev.title) || prev.title.trim() === "")
          ? `${crop.name}${prev.district ? ` from ${prev.district}` : ""}`
          : prev.title,
    }));
    setErrors((prev) => {
      const copy = { ...prev };
      delete copy.cropId;
      delete copy.title;
      delete copy.image;
      return copy;
    });
    setPriceResult(null);
    setPriceAiError(null);
  }

  function validate(): Partial<Record<keyof FormState, string>> {
    const next: Partial<Record<keyof FormState, string>> = {};
    if (!form.cropId) next.cropId = "Please select an active crop.";
    if (form.title.trim().length < 3) next.title = "Title must be at least 3 characters.";
    if (form.title.trim().length > 120) next.title = "Title must be at most 120 characters.";
    if (form.description.trim().length > 2000) next.description = "Description is too long.";
    if (!form.district) next.district = "Please select the harvest district.";
    if (!form.harvestDate) {
      next.harvestDate = "Please choose a harvest date.";
    } else {
      const chosen = new Date(`${form.harvestDate}T00:00:00`);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (Number.isNaN(chosen.getTime()) || chosen.getTime() <= today.getTime()) {
        next.harvestDate = "Harvest date must be a future date.";
      }
    }

    const totalKg = Number(form.totalKg);
    if (!form.totalKg || !Number.isInteger(totalKg) || totalKg < 1) {
      next.totalKg = "Total kg must be a whole number of at least 1.";
    }

    const minOrderKg = Number(form.minOrderKg);
    if (!form.minOrderKg || !Number.isInteger(minOrderKg) || minOrderKg < 1) {
      next.minOrderKg = "Minimum order must be a whole number of at least 1 kg.";
    } else if (form.totalKg && Number.isFinite(totalKg) && minOrderKg > totalKg) {
      next.minOrderKg = "Minimum order cannot be greater than total kg.";
    }

    const price = Number(form.pricePerKg);
    if (!form.pricePerKg || !Number.isFinite(price) || price <= 0) {
      next.pricePerKg = "Price per kg must be greater than 0.";
    }

    const delivery = Number(form.deliveryCharge);
    if (form.deliveryCharge === "" || !Number.isFinite(delivery) || delivery < 0) {
      next.deliveryCharge = "Delivery charge cannot be negative.";
    }

    if (form.image.trim() && !/^https?:\/\/\S+$/i.test(form.image.trim())) {
      next.image = "Image must be a valid URL starting with http:// or https://";
    }
    return next;
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setFormError(null);

    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      const message = "Please fix the highlighted fields before publishing your batch.";
      setFormError(message);
      toast.error(message);
      return;
    }

    setSubmitting(true);
    try {
      await apiFetch("/batches", {
        method: "POST",
        body: JSON.stringify({
          cropId: form.cropId,
          title: form.title.trim(),
          description: form.description.trim(),
          image: form.image.trim(),
          district: form.district,
          harvestDate: new Date(`${form.harvestDate}T12:00:00`).toISOString(),
          totalKg: Number(form.totalKg),
          minOrderKg: Number(form.minOrderKg),
          pricePerKg: Number(form.pricePerKg),
          deliveryCharge: Number(form.deliveryCharge),
        }),
      });
      toast.success("Harvest batch published! Buyers can now pre-order.");
      router.push("/dashboard/operator/my-batches");
    } catch (err) {
      const message = getErrorMessage(err);
      setFormError(message);
      toast.error(message);
      setSubmitting(false);
    }
  }

  async function handleWriteDescription() {
    if (writingDescription) return;
    setDescriptionAiError(null);
    if (!selectedCrop) {
      setDescriptionAiError("Select a crop first so the AI knows what to describe.");
      return;
    }
    setWritingDescription(true);
    try {
      const result = await apiFetch<{ description: string }>("/ai/description-writer", {
        method: "POST",
        body: JSON.stringify({
          cropName: selectedCrop.name,
          district: form.district,
          keywords: form.keywords,
          title: form.title,
          farmName: profileQuery.data?.farmName || user?.farmName || "",
        }),
      });
      setForm((prev) => ({ ...prev, description: result.description }));
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy.description;
        return copy;
      });
      toast.success("AI drafted a description — feel free to edit it.");
    } catch (err) {
      setDescriptionAiError(getErrorMessage(err));
    } finally {
      setWritingDescription(false);
    }
  }

  async function handleSuggestPrice() {
    if (loadingPrice) return;
    setPriceAiError(null);
    if (!selectedCrop) {
      setPriceAiError("Select a crop first to get a price suggestion.");
      return;
    }
    setLoadingPrice(true);
    try {
      const result = await apiFetch<{
        suggestion: string;
        market: {
          avgPrice: number | null;
          minPrice: number | null;
          maxPrice: number | null;
          count: number;
        };
        cropName: string;
      }>("/ai/price-suggestion", {
        method: "POST",
        body: JSON.stringify({ cropId: selectedCrop._id, district: form.district }),
      });
      setPriceResult(result);
    } catch (err) {
      setPriceAiError(getErrorMessage(err));
    } finally {
      setLoadingPrice(false);
    }
  }

  /* ------------------------------ Loading state ----------------------------- */
  if (!checkDone) {
    return (
      <div>
        <PageHeader
          eyebrow="Operator Dashboard"
          title="Add Harvest Batch"
          description="List an upcoming harvest for buyers to pre-order."
        />
        <Panel className="flex items-center gap-3 p-8 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
          Checking your operator verification status...
        </Panel>
      </div>
    );
  }

  /* --------------------------- Not verified screen -------------------------- */
  if (!isVerified) {
    return (
      <div>
        <PageHeader
          eyebrow="Operator Dashboard"
          title="Add Harvest Batch"
          description="List an upcoming harvest for buyers to pre-order."
        />
        <div className="mx-auto max-w-xl rounded-3xl border border-amber-300 bg-gradient-to-br from-amber-50 to-card p-7 text-center shadow-sm dark:border-amber-500/30 dark:from-amber-500/10">
          <span className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
            <Lock className="size-8" />
          </span>
          <span className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-amber-200/70 px-3 py-1 text-[0.68rem] font-bold tracking-wide text-amber-900 uppercase dark:bg-amber-500/20 dark:text-amber-200">
            <ShieldAlert className="size-3" />
            Verification required
          </span>
          <h2 className="mt-3 font-heading text-2xl font-semibold text-foreground">
            Adding batches unlocks after admin verification
          </h2>
          <p className="mx-auto mt-2.5 max-w-md text-sm leading-relaxed text-muted-foreground">
            Only verified operators can publish harvest batches. Our admin team
            reviews every new farm or farmer group before their listings go live.
            Your account is already in the queue — once verified, this page will
            open automatically.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-2.5 sm:flex-row">
            <Button
              onClick={() => {
                profileQuery.reload();
                toast.message("Checking verification status...");
              }}
              disabled={profileQuery.loading}
              className="rounded-full px-5"
            >
              <RefreshCw
                className={cn("size-4", profileQuery.loading && "animate-spin")}
              />
              Check verification status
            </Button>
            <Button
              render={<Link href="/dashboard/operator" />}
              variant="outline"
              className="rounded-full px-5"
            >
              <ArrowLeft className="size-4" />
              Back to overview
            </Button>
          </div>
          <p className="mt-5 text-xs text-muted-foreground">
            Signed in as{" "}
            <span className="font-semibold text-foreground">
              {profileQuery.data?.email || user?.email}
            </span>{" "}
            · Need help? Contact{" "}
            <a
              href="mailto:support@krishihaat.com"
              className="font-semibold text-primary underline-offset-4 hover:underline"
            >
              support@krishihaat.com
            </a>
          </p>
        </div>
      </div>
    );
  }

  const minOrderNum = Number(form.minOrderKg);
  const priceNum = Number(form.pricePerKg);
  const deliveryNum = Number(form.deliveryCharge);
  const previewTotal =
    minOrderNum > 0 && priceNum > 0
      ? minOrderNum * priceNum + (Number.isFinite(deliveryNum) ? Math.max(0, deliveryNum) : 0)
      : null;

  return (
    <div>
      <PageHeader
        eyebrow="Operator Dashboard"
        title="Add Harvest Batch"
        description="List an upcoming harvest with a real harvest date, transparent pricing and live availability. Your batch goes live immediately as open for pre-orders."
        actions={
          <Button
            render={<Link href="/dashboard/operator/my-batches" />}
            variant="outline"
            className="rounded-full"
          >
            <ArrowLeft className="size-4" />
            My Batches
          </Button>
        }
      />

      <form onSubmit={handleSubmit} noValidate className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_330px]">
        {/* ============================ MAIN COLUMN ============================ */}
        <div className="min-w-0 space-y-6">
          {/* Crop & listing details */}
          <Panel className="p-5 sm:p-6">
            <div className="flex items-center gap-2.5">
              <span className="flex size-9 items-center justify-center rounded-xl bg-leaf-soft text-primary">
                <Sprout className="size-4.5" />
              </span>
              <div>
                <h3 className="font-heading text-lg font-semibold text-foreground">
                  Harvest details
                </h3>
                <p className="text-xs text-muted-foreground">
                  What are you harvesting and where does it come from?
                </p>
              </div>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="batch-crop">
                  Crop <span className="text-destructive">*</span>
                </Label>
                <select
                  id="batch-crop"
                  value={form.cropId}
                  onChange={(event) => handleCropChange(event.target.value)}
                  disabled={submitting || cropsQuery.loading}
                  aria-invalid={Boolean(errors.cropId)}
                  className={SELECT_CLASS}
                  required
                >
                  <option value="">
                    {cropsQuery.loading ? "Loading crops..." : "Select an active crop"}
                  </option>
                  {crops.map((crop) => (
                    <option key={crop._id} value={crop._id}>
                      {crop.name} · {crop.category}
                    </option>
                  ))}
                </select>
                {cropsQuery.error ? (
                  <p className="text-xs font-medium text-destructive">
                    Could not load crops: {cropsQuery.error}.{" "}
                    <button
                      type="button"
                      onClick={cropsQuery.reload}
                      className="underline underline-offset-2"
                    >
                      Retry
                    </button>
                  </p>
                ) : errors.cropId ? (
                  <p className="text-xs font-medium text-destructive">{errors.cropId}</p>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Only active crops from the catalog can be listed.
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="batch-district">
                  Harvest district <span className="text-destructive">*</span>
                </Label>
                <select
                  id="batch-district"
                  value={form.district}
                  onChange={(event) => update("district", event.target.value)}
                  disabled={submitting}
                  aria-invalid={Boolean(errors.district)}
                  className={SELECT_CLASS}
                  required
                >
                  <option value="">Select district</option>
                  {DISTRICTS.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
                {errors.district && (
                  <p className="text-xs font-medium text-destructive">{errors.district}</p>
                )}
              </div>
            </div>

            <div className="mt-4 space-y-1.5">
              <Label htmlFor="batch-title">
                Batch title <span className="text-destructive">*</span>
              </Label>
              <Input
                id="batch-title"
                placeholder="e.g. Premium Gopalbhog Mangoes — Rajshahi"
                value={form.title}
                onChange={(event) => update("title", event.target.value)}
                disabled={submitting}
                maxLength={120}
                aria-invalid={Boolean(errors.title)}
                className="h-11 rounded-xl px-3.5 text-sm"
                required
              />
              {errors.title ? (
                <p className="text-xs font-medium text-destructive">{errors.title}</p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  A clear, descriptive title helps buyers find your harvest.
                </p>
              )}
            </div>

            <div className="mt-4 space-y-1.5">
              <Label htmlFor="batch-image">Cover image URL</Label>
              <div className="flex gap-2">
                <div className="relative min-w-0 flex-1">
                  <ImageIcon className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="batch-image"
                    type="url"
                    placeholder="https://... (defaults to the crop image)"
                    value={form.image}
                    onChange={(event) => update("image", event.target.value)}
                    disabled={submitting}
                    aria-invalid={Boolean(errors.image)}
                    className="h-11 rounded-xl pr-3.5 pl-10 text-sm"
                  />
                </div>
                <ImageUploadButton
                  onUploaded={(url) => update("image", url)}
                  disabled={submitting}
                  label="Upload"
                  className="h-11 shrink-0 rounded-xl px-3.5"
                />
              </div>
              {errors.image ? (
                <p className="text-xs font-medium text-destructive">{errors.image}</p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Upload a direct image (JPG, PNG, WEBP, GIF up to 5 MB) or paste a
                  direct link of your produce. Leave as-is to use the selected
                  crop&apos;s photo.
                </p>
              )}
              {form.image.trim() && !errors.image && (
                <div className="mt-2 overflow-hidden rounded-2xl border border-border bg-muted">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={form.image.trim()}
                    alt="Batch cover preview"
                    className="aspect-[16/9] max-h-64 w-full object-cover"
                    onError={(event) => {
                      (event.currentTarget as HTMLImageElement).style.display = "none";
                    }}
                  />
                </div>
              )}
            </div>
          </Panel>

          {/* Description with AI writer */}
          <Panel className="p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex size-9 items-center justify-center rounded-xl bg-[#fbe9cd] text-[#b0670f] dark:bg-amber-500/15 dark:text-amber-300">
                  <Sparkles className="size-4.5" />
                </span>
                <div>
                  <h3 className="font-heading text-lg font-semibold text-foreground">
                    Description
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Tell buyers about the variety, taste, growing method and harvest.
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#fbe9cd]/70 px-2.5 py-1 text-[0.65rem] font-bold tracking-wide text-[#8a4b08] uppercase dark:bg-amber-500/15 dark:text-amber-300">
                <Sparkles className="size-3" />
                AI writer
              </span>
            </div>

            <div className="mt-4 space-y-1.5">
              <Label htmlFor="batch-keywords">
                Keywords for AI <span className="font-normal text-muted-foreground">(optional)</span>
              </Label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input
                  id="batch-keywords"
                  placeholder="e.g. fibreless, sweet, organic, hand-picked, tree-ripened"
                  value={form.keywords}
                  onChange={(event) => update("keywords", event.target.value)}
                  disabled={submitting || writingDescription}
                  className="h-11 flex-1 rounded-xl px-3.5 text-sm"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleWriteDescription}
                  disabled={submitting || writingDescription || !selectedCrop}
                  className="h-11 shrink-0 rounded-xl border-[#ecd4ac] bg-[#fff8ec] px-4 text-[#8a4b08] hover:bg-[#fbe9cd] dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-200 dark:hover:bg-amber-500/20"
                >
                  {writingDescription ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      Writing...
                    </>
                  ) : (
                    <>
                      <Wand2 className="size-4" />
                      Write with AI
                    </>
                  )}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                The AI uses your selected crop, district, title and keywords to draft
                an honest, buyer-friendly description you can edit.
              </p>
            </div>

            {descriptionAiError && (
              <div
                role="alert"
                className="mt-3 flex items-start gap-2.5 rounded-xl border border-destructive/25 bg-destructive/5 px-3.5 py-2.5 text-xs font-medium text-destructive"
              >
                <TriangleAlert className="mt-0.5 size-4 shrink-0" />
                <div className="flex-1">
                  <p>{descriptionAiError}</p>
                  <button
                    type="button"
                    onClick={handleWriteDescription}
                    disabled={writingDescription}
                    className="mt-1 inline-flex items-center gap-1 font-semibold underline underline-offset-2"
                  >
                    <RefreshCw className="size-3" />
                    Try again
                  </button>
                </div>
              </div>
            )}

            <div className="mt-4 space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="batch-description">Full description</Label>
                <span className="text-[0.68rem] text-muted-foreground">
                  {form.description.length}/2000
                </span>
              </div>
              <Textarea
                id="batch-description"
                rows={6}
                maxLength={2000}
                placeholder="Describe your harvest: variety, how it was grown, taste, packaging, and anything buyers should know..."
                value={form.description}
                onChange={(event) => update("description", event.target.value)}
                disabled={submitting}
                aria-invalid={Boolean(errors.description)}
                className="min-h-[9rem] rounded-xl text-sm leading-relaxed"
              />
              {errors.description && (
                <p className="text-xs font-medium text-destructive">{errors.description}</p>
              )}
            </div>
          </Panel>

          {/* Quantity, price & date */}
          <Panel className="p-5 sm:p-6">
            <div className="flex items-center gap-2.5">
              <span className="flex size-9 items-center justify-center rounded-xl bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300">
                <Weight className="size-4.5" />
              </span>
              <div>
                <h3 className="font-heading text-lg font-semibold text-foreground">
                  Quantity, price &amp; harvest date
                </h3>
                <p className="text-xs text-muted-foreground">
                  Set your harvest window and farm-gate pricing.
                </p>
              </div>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="batch-harvest-date">
                  Harvest date <span className="text-destructive">*</span>
                </Label>
                <div className="relative">
                  <CalendarDays className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="batch-harvest-date"
                    type="date"
                    min={minDate}
                    value={form.harvestDate}
                    onChange={(event) => update("harvestDate", event.target.value)}
                    disabled={submitting}
                    aria-invalid={Boolean(errors.harvestDate)}
                    className="h-11 rounded-xl pr-3.5 pl-10 text-sm"
                    required
                  />
                </div>
                {errors.harvestDate ? (
                  <p className="text-xs font-medium text-destructive">{errors.harvestDate}</p>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Must be a future date. Orders close once this date passes.
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="batch-delivery">Delivery charge (BDT)</Label>
                <Input
                  id="batch-delivery"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1}
                  placeholder="120"
                  value={form.deliveryCharge}
                  onChange={(event) => update("deliveryCharge", event.target.value)}
                  disabled={submitting}
                  aria-invalid={Boolean(errors.deliveryCharge)}
                  className="h-11 rounded-xl px-3.5 text-sm"
                />
                {errors.deliveryCharge ? (
                  <p className="text-xs font-medium text-destructive">{errors.deliveryCharge}</p>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Flat delivery fee added to each order. Use 0 for free delivery.
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="batch-total-kg">
                  Total harvest (kg) <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="batch-total-kg"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  step={1}
                  placeholder="e.g. 250"
                  value={form.totalKg}
                  onChange={(event) => update("totalKg", event.target.value)}
                  disabled={submitting}
                  aria-invalid={Boolean(errors.totalKg)}
                  className="h-11 rounded-xl px-3.5 text-sm"
                  required
                />
                {errors.totalKg ? (
                  <p className="text-xs font-medium text-destructive">{errors.totalKg}</p>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Whole kilograms available for pre-order. All of it becomes available
                    immediately.
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="batch-min-order">
                  Minimum order (kg) <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="batch-min-order"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  step={1}
                  placeholder="e.g. 5"
                  value={form.minOrderKg}
                  onChange={(event) => update("minOrderKg", event.target.value)}
                  disabled={submitting}
                  aria-invalid={Boolean(errors.minOrderKg)}
                  className="h-11 rounded-xl px-3.5 text-sm"
                  required
                />
                {errors.minOrderKg ? (
                  <p className="text-xs font-medium text-destructive">{errors.minOrderKg}</p>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    The smallest quantity a buyer can pre-order. Cannot exceed total kg.
                  </p>
                )}
              </div>
            </div>

            {/* Price per kg with AI suggestion */}
            <div className="mt-4 space-y-1.5">
              <Label htmlFor="batch-price">
                Price per kg (BDT) <span className="text-destructive">*</span>
              </Label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="relative flex-1">
                  <CircleDollarSign className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="batch-price"
                    type="number"
                    inputMode="decimal"
                    min={1}
                    step="any"
                    placeholder="e.g. 120"
                    value={form.pricePerKg}
                    onChange={(event) => update("pricePerKg", event.target.value)}
                    disabled={submitting}
                    aria-invalid={Boolean(errors.pricePerKg)}
                    className="h-11 rounded-xl pr-3.5 pl-10 text-sm"
                    required
                  />
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleSuggestPrice}
                  disabled={submitting || loadingPrice || !selectedCrop}
                  className="h-11 shrink-0 rounded-xl border-[#ecd4ac] bg-[#fff8ec] px-4 text-[#8a4b08] hover:bg-[#fbe9cd] dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-200 dark:hover:bg-amber-500/20"
                >
                  {loadingPrice ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      Checking market...
                    </>
                  ) : (
                    <>
                      <Sparkles className="size-4" />
                      AI price suggestion
                    </>
                  )}
                </Button>
              </div>
              {errors.pricePerKg ? (
                <p className="text-xs font-medium text-destructive">{errors.pricePerKg}</p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Buyers pay this farm-gate price per kilogram. The AI advisor looks at
                  live open-batch prices for the same crop.
                </p>
              )}
            </div>

            {priceAiError && (
              <div
                role="alert"
                className="mt-3 flex items-start gap-2.5 rounded-xl border border-destructive/25 bg-destructive/5 px-3.5 py-2.5 text-xs font-medium text-destructive"
              >
                <TriangleAlert className="mt-0.5 size-4 shrink-0" />
                <div className="flex-1">
                  <p>{priceAiError}</p>
                  <button
                    type="button"
                    onClick={handleSuggestPrice}
                    disabled={loadingPrice}
                    className="mt-1 inline-flex items-center gap-1 font-semibold underline underline-offset-2"
                  >
                    <RefreshCw className="size-3" />
                    Try again
                  </button>
                </div>
              </div>
            )}

            {priceResult && (
              <div className="mt-4 rounded-2xl border border-[#ecd4ac] bg-gradient-to-br from-[#fff8ec] to-[#f3f8f0] p-4 dark:border-amber-500/20 dark:from-[#251f12] dark:to-[#15261b]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-[#8a4b08] uppercase dark:text-amber-300">
                    <Sparkles className="size-3.5" />
                    AI price advisor · {priceResult.cropName}
                  </p>
                  {priceResult.market.count > 0 && (
                    <span className="rounded-full bg-card px-2.5 py-1 text-[0.68rem] font-semibold text-muted-foreground ring-1 ring-border">
                      {priceResult.market.count} open batch
                      {priceResult.market.count === 1 ? "" : "es"} ·{" "}
                      {formatBDT(priceResult.market.minPrice)} –{" "}
                      {formatBDT(priceResult.market.maxPrice)} / kg
                    </span>
                  )}
                </div>
                <p className="mt-2.5 text-sm leading-relaxed whitespace-pre-line text-foreground/85">
                  {priceResult.suggestion}
                </p>
                {priceResult.market.avgPrice && (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span className="text-xs text-muted-foreground">
                      Live average for {priceResult.cropName}:{" "}
                      <span className="font-bold text-foreground">
                        {formatBDT(priceResult.market.avgPrice)}/kg
                      </span>
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => update("pricePerKg", String(priceResult.market.avgPrice))}
                      className="rounded-full bg-background"
                    >
                      Use average price
                    </Button>
                  </div>
                )}
                <p className="mt-3 text-[0.68rem] leading-relaxed text-muted-foreground">
                  AI suggestions are guidance only — you always choose the final price.
                </p>
              </div>
            )}
          </Panel>
        </div>

        {/* ============================ SIDE COLUMN ============================ */}
        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          {/* Operator info (read-only) */}
          <Panel className="p-5">
            <p className="text-[0.68rem] font-bold tracking-[0.16em] text-muted-foreground uppercase">
              Listing as
            </p>
            <div className="mt-3 flex items-center gap-3">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary font-heading text-lg font-bold text-primary-foreground">
                {(profileQuery.data?.farmName || user?.farmName || user?.name || "K")
                  .charAt(0)
                  .toUpperCase()}
              </span>
              <div className="min-w-0">
                <p className="truncate font-heading text-base leading-tight font-semibold text-foreground">
                  {profileQuery.data?.farmName || user?.farmName || "—"}
                </p>
                <p className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-leaf">
                  <BadgeCheck className="size-3.5" />
                  Verified operator
                </p>
              </div>
            </div>

            <dl className="mt-4 space-y-3 border-t border-dashed border-border pt-4 text-sm">
              <div>
                <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <UserRound className="size-3.5" />
                  Operator name
                </dt>
                <dd className="mt-1">
                  <Input
                    value={profileQuery.data?.name || user?.name || ""}
                    readOnly
                    disabled
                    aria-label="Operator name (read-only)"
                    className={READONLY_CLASS}
                  />
                </dd>
              </div>
              <div>
                <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Mail className="size-3.5" />
                  Operator email
                </dt>
                <dd className="mt-1">
                  <Input
                    value={profileQuery.data?.email || user?.email || ""}
                    readOnly
                    disabled
                    aria-label="Operator email (read-only)"
                    className={cn(READONLY_CLASS, "truncate")}
                  />
                </dd>
              </div>
              <div>
                <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Store className="size-3.5" />
                  Farm / group name
                </dt>
                <dd className="mt-1">
                  <Input
                    value={profileQuery.data?.farmName || user?.farmName || ""}
                    readOnly
                    disabled
                    aria-label="Farm name (read-only)"
                    className={READONLY_CLASS}
                  />
                </dd>
              </div>
            </dl>
            <p className="mt-3 flex items-start gap-1.5 text-[0.68rem] leading-relaxed text-muted-foreground">
              <Info className="mt-0.5 size-3.5 shrink-0" />
              These details are read-only here. You can update them anytime from
              your profile page.
            </p>
          </Panel>

          {/* Live preview */}
          <Panel className="p-5">
            <p className="text-[0.68rem] font-bold tracking-[0.16em] text-muted-foreground uppercase">
              Batch summary
            </p>
            <dl className="mt-3 space-y-2.5 text-sm">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">Initial status</dt>
                <dd>
                  <span className="inline-flex items-center gap-1 rounded-full bg-leaf-soft px-2.5 py-0.5 text-[0.68rem] font-bold tracking-wide text-primary uppercase">
                    <Leaf className="size-3" />
                    Open
                  </span>
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">Available kg</dt>
                <dd className="font-semibold text-foreground">
                  {form.totalKg && Number(form.totalKg) > 0
                    ? `${Number(form.totalKg).toLocaleString("en-US")} kg`
                    : "—"}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">Price / kg</dt>
                <dd className="font-semibold text-foreground">
                  {priceNum > 0 ? formatBDT(priceNum) : "—"}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">Delivery charge</dt>
                <dd className="font-semibold text-foreground">
                  {Number.isFinite(deliveryNum) && deliveryNum >= 0
                    ? formatBDT(deliveryNum)
                    : "—"}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-dashed border-border pt-2.5">
                <dt className="text-muted-foreground">Min. order total</dt>
                <dd className="font-heading text-base font-bold text-primary">
                  {previewTotal !== null ? formatBDT(previewTotal) : "—"}
                </dd>
              </div>
            </dl>

            <div className="mt-4 rounded-xl bg-muted/50 p-3 text-[0.7rem] leading-relaxed text-muted-foreground">
              <p className="flex items-start gap-1.5">
                <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-leaf" />
                Available kg starts equal to total harvest. Stock is only reduced after
                a buyer&apos;s payment is validated.
              </p>
            </div>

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
              disabled={submitting}
              className="mt-4 h-12 w-full rounded-xl text-[0.95rem] shadow-lg shadow-primary/20"
            >
              {submitting ? (
                <>
                  <Loader2 className="size-4.5 animate-spin" />
                  Publishing batch...
                </>
              ) : (
                <>
                  <Wheat className="size-4.5" />
                  Publish Harvest Batch
                </>
              )}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setForm(INITIAL_FORM);
                setErrors({});
                setFormError(null);
                setPriceResult(null);
                setPriceAiError(null);
                setDescriptionAiError(null);
              }}
              disabled={submitting}
              className="mt-2 w-full rounded-xl"
            >
              Clear form
            </Button>
            <p className="mt-2 text-center text-[0.68rem] text-muted-foreground">
              Harvest date must be in the future · Fields marked * are required
            </p>
          </Panel>
        </aside>
      </form>
    </div>
  );
}
