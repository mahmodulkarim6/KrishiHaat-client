"use client";

import * as React from "react";
import {
  CalendarDays,
  ImageIcon,
  Info,
  Loader2,
  Pencil,
  TriangleAlert,
} from "lucide-react";
import { toast } from "sonner";

import { ImageUploadButton } from "@/components/image-upload-button";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { apiFetch, getErrorMessage } from "@/lib/api";
import { DISTRICTS, formatNumber } from "@/lib/constants";
import type { Batch } from "@/lib/types";

const SELECT_CLASS =
  "h-11 w-full rounded-xl border border-input bg-background px-3.5 text-sm text-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40 disabled:opacity-60";

function toDateInput(date?: string | Date | null) {
  if (!date) return "";
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return "";
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function tomorrowISO() {
  const d = new Date();
  d.setDate(d.getDate() + 2);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

type EditForm = {
  title: string;
  description: string;
  image: string;
  district: string;
  harvestDate: string;
  totalKg: string;
  minOrderKg: string;
  pricePerKg: string;
  deliveryCharge: string;
};

export function EditBatchDialog({
  batch,
  onOpenChange,
  onSaved,
}: {
  batch: Batch | null;
  onOpenChange: (open: boolean) => void;
  onSaved: (batch: Batch) => void;
}) {
  const [form, setForm] = React.useState<EditForm | null>(null);
  const [errors, setErrors] = React.useState<Partial<Record<keyof EditForm, string>>>({});
  const [formError, setFormError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  const minDate = React.useMemo(() => tomorrowISO(), []);

  React.useEffect(() => {
    if (!batch) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setForm(null);
      return;
    }
    const existingDate = toDateInput(batch.harvestDate);
    setForm({
      title: batch.title || "",
      description: batch.description || "",
      image: batch.image || "",
      district: batch.district || "",
      harvestDate: existingDate >= minDate ? existingDate : "",
      totalKg: String(batch.totalKg),
      minOrderKg: String(batch.minOrderKg),
      pricePerKg: String(batch.pricePerKg),
      deliveryCharge: String(batch.deliveryCharge),
    });
    setErrors({});
    setFormError(null);
  }, [batch, minDate]);

  if (!batch) return null;

  const soldKg = Math.max(0, Number(batch.totalKg) - Number(batch.availableKg));
  const open = Boolean(form);
  const isEditLocked = batch.status !== "open";

  function update<K extends keyof EditForm>(key: K, value: EditForm[K]) {
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
  }

  function validate(data: EditForm): Partial<Record<keyof EditForm, string>> {
    const next: Partial<Record<keyof EditForm, string>> = {};
    if (data.title.trim().length < 3) next.title = "Title must be at least 3 characters.";
    if (data.title.trim().length > 120) next.title = "Title must be at most 120 characters.";
    if (data.description.trim().length > 2000) next.description = "Description is too long.";
    if (!DISTRICTS.includes(data.district as (typeof DISTRICTS)[number])) {
      next.district = "Please select a valid district.";
    }
    if (!data.harvestDate) {
      next.harvestDate = "Please choose a future harvest date.";
    } else {
      const chosen = new Date(`${data.harvestDate}T00:00:00`);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (Number.isNaN(chosen.getTime()) || chosen.getTime() <= today.getTime()) {
        next.harvestDate = "Harvest date must be a future date.";
      }
    }
    const totalKg = Number(data.totalKg);
    if (!data.totalKg || !Number.isInteger(totalKg) || totalKg < 1) {
      next.totalKg = "Total kg must be a whole number of at least 1.";
    } else if (totalKg < soldKg) {
      next.totalKg = `Total kg cannot be less than the ${formatNumber(soldKg)} kg already sold.`;
    }
    const minOrderKg = Number(data.minOrderKg);
    if (!data.minOrderKg || !Number.isInteger(minOrderKg) || minOrderKg < 1) {
      next.minOrderKg = "Minimum order must be a whole number of at least 1 kg.";
    } else if (Number.isFinite(totalKg) && minOrderKg > totalKg) {
      next.minOrderKg = "Minimum order cannot be greater than total kg.";
    }
    const pricePerKg = Number(data.pricePerKg);
    if (!data.pricePerKg || !Number.isFinite(pricePerKg) || pricePerKg <= 0) {
      next.pricePerKg = "Price per kg must be greater than 0.";
    }
    const deliveryCharge = Number(data.deliveryCharge);
    if (data.deliveryCharge === "" || !Number.isFinite(deliveryCharge) || deliveryCharge < 0) {
      next.deliveryCharge = "Delivery charge cannot be negative.";
    }
    if (data.image.trim() && !/^https?:\/\/\S+$/i.test(data.image.trim())) {
      next.image = "Image must be a valid URL starting with http:// or https://";
    }
    return next;
  }

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form || !batch || saving) return;
    setFormError(null);

    const nextErrors = validate(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setFormError("Please fix the highlighted fields and try again.");
      return;
    }

    setSaving(true);
    try {
      const updated = await apiFetch<Batch>(`/batches/${batch._id}`, {
        method: "PATCH",
        body: JSON.stringify({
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
      toast.success("Batch updated successfully.");
      onSaved(updated);
      onOpenChange(false);
    } catch (err) {
      const message = getErrorMessage(err);
      setFormError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  const newTotal = Number(form?.totalKg);
  const newAvailable =
    Number.isFinite(newTotal) && newTotal >= soldKg ? newTotal - soldKg : null;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!saving) onOpenChange(next);
      }}
    >
      <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-heading text-xl font-semibold">
            <Pencil className="size-4.5 text-primary" />
            Edit harvest batch
          </DialogTitle>
          <DialogDescription>
            {batch.title} · {batch.cropName} · {batch.farmName}
            {isEditLocked
              ? ` — this batch is ${batch.status}, so editing is not allowed.`
              : ` — ${formatNumber(soldKg)} kg already sold, so total kg cannot go below that.`}
          </DialogDescription>
        </DialogHeader>

        {form && (
          <form onSubmit={handleSave} noValidate className="space-y-4">
            {isEditLocked && (
              <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100">
                <Info className="mt-0.5 size-4 shrink-0" />
                <p>Only open batches can be edited. Changes are disabled for this batch.</p>
              </div>
            )}

            <fieldset disabled={saving || isEditLocked} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="edit-title">
                  Title <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="edit-title"
                  value={form.title}
                  onChange={(event) => update("title", event.target.value)}
                  maxLength={120}
                  className="h-11 rounded-xl px-3.5 text-sm"
                />
                {errors.title && (
                  <p className="text-xs font-medium text-destructive">{errors.title}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="edit-description">Description</Label>
                <Textarea
                  id="edit-description"
                  rows={4}
                  maxLength={2000}
                  value={form.description}
                  onChange={(event) => update("description", event.target.value)}
                  className="min-h-[6.5rem] rounded-xl text-sm leading-relaxed"
                />
                {errors.description && (
                  <p className="text-xs font-medium text-destructive">{errors.description}</p>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="edit-district">
                    Harvest district <span className="text-destructive">*</span>
                  </Label>
                  <select
                    id="edit-district"
                    value={form.district}
                    onChange={(event) => update("district", event.target.value)}
                    className={SELECT_CLASS}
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

                <div className="space-y-1.5">
                  <Label htmlFor="edit-harvest-date">
                    Harvest date <span className="text-destructive">*</span>
                  </Label>
                  <div className="relative">
                    <CalendarDays className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="edit-harvest-date"
                      type="date"
                      min={minDate}
                      value={form.harvestDate}
                      onChange={(event) => update("harvestDate", event.target.value)}
                      className="h-11 rounded-xl pr-3.5 pl-10 text-sm"
                    />
                  </div>
                  {errors.harvestDate ? (
                    <p className="text-xs font-medium text-destructive">{errors.harvestDate}</p>
                  ) : (
                    <p className="text-xs text-muted-foreground">Must be a future date.</p>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="edit-image">Cover image URL</Label>
                <div className="flex gap-2">
                  <div className="relative min-w-0 flex-1">
                    <ImageIcon className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="edit-image"
                      type="url"
                      value={form.image}
                      onChange={(event) => update("image", event.target.value)}
                      placeholder="https://..."
                      disabled={saving}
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
                {errors.image && (
                  <p className="text-xs font-medium text-destructive">{errors.image}</p>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="edit-total-kg">
                    Total harvest (kg) <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="edit-total-kg"
                    type="number"
                    min={Math.max(1, soldKg)}
                    step={1}
                    value={form.totalKg}
                    onChange={(event) => update("totalKg", event.target.value)}
                    className="h-11 rounded-xl px-3.5 text-sm"
                  />
                  {errors.totalKg ? (
                    <p className="text-xs font-medium text-destructive">{errors.totalKg}</p>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      Already sold: {formatNumber(soldKg)} kg · New available:{" "}
                      <span className="font-semibold text-foreground">
                        {newAvailable !== null ? `${formatNumber(newAvailable)} kg` : "—"}
                      </span>
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="edit-min-order">
                    Minimum order (kg) <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="edit-min-order"
                    type="number"
                    min={1}
                    step={1}
                    value={form.minOrderKg}
                    onChange={(event) => update("minOrderKg", event.target.value)}
                    className="h-11 rounded-xl px-3.5 text-sm"
                  />
                  {errors.minOrderKg && (
                    <p className="text-xs font-medium text-destructive">{errors.minOrderKg}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="edit-price">
                    Price per kg (BDT) <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="edit-price"
                    type="number"
                    min={1}
                    step="any"
                    value={form.pricePerKg}
                    onChange={(event) => update("pricePerKg", event.target.value)}
                    className="h-11 rounded-xl px-3.5 text-sm"
                  />
                  {errors.pricePerKg && (
                    <p className="text-xs font-medium text-destructive">{errors.pricePerKg}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="edit-delivery">Delivery charge (BDT)</Label>
                  <Input
                    id="edit-delivery"
                    type="number"
                    min={0}
                    step={1}
                    value={form.deliveryCharge}
                    onChange={(event) => update("deliveryCharge", event.target.value)}
                    className="h-11 rounded-xl px-3.5 text-sm"
                  />
                  {errors.deliveryCharge && (
                    <p className="text-xs font-medium text-destructive">{errors.deliveryCharge}</p>
                  )}
                </div>
              </div>
            </fieldset>

            {formError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-destructive/25 bg-destructive/5 px-3.5 py-2.5 text-xs font-medium text-destructive"
              >
                <TriangleAlert className="mt-0.5 size-4 shrink-0" />
                <p>{formError}</p>
              </div>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={saving}
                className="rounded-lg"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={saving || isEditLocked}
                className="rounded-lg shadow-sm shadow-primary/20"
              >
                {saving && <Loader2 className="size-4 animate-spin" />}
                Save changes
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
