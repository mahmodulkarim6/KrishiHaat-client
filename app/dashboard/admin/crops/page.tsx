"use client";

import * as React from "react";
import {
  Ban,
  CircleCheck,
  ImageIcon,
  Layers,
  Leaf,
  Loader2,
  Pencil,
  PlusCircle,
  Power,
  RefreshCw,
  Search,
  Sprout,
  Trash2,
  TriangleAlert,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { EmptyState } from "@/components/empty-state";
import { ImageUploadButton } from "@/components/image-upload-button";
import { ConfirmDialog, PageHeader, Panel, TableSkeleton } from "@/components/dashboard/ui";
import { useAsyncData } from "@/components/dashboard/use-dashboard";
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
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { apiFetch, getErrorMessage, publicFetch } from "@/lib/api";
import { CROP_CATEGORIES, formatDate, formatNumber } from "@/lib/constants";
import type { Batch, Crop } from "@/lib/types";
import { cn } from "@/lib/utils";

const SELECT_CLASS =
  "h-11 w-full rounded-xl border border-input bg-background px-3.5 text-sm text-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40 disabled:opacity-60";

type CropForm = {
  name: string;
  category: string;
  season: string;
  image: string;
  description: string;
  isActive: boolean;
};

const EMPTY_FORM: CropForm = {
  name: "",
  category: "",
  season: "",
  image: "",
  description: "",
  isActive: true,
};

type StatusFilter = "all" | "active" | "inactive";

export default function AdminCropsPage() {
  const { data, loading, error, reload, setData } = useAsyncData<{
    crops: Crop[];
    batches: Batch[];
  }>(async () => {
    const [crops, batches] = await Promise.all([
      publicFetch<Crop[]>("/crops"),
      apiFetch<Batch[]>("/admin/batches"),
    ]);
    return { crops, batches };
  }, []);

  const crops = React.useMemo(() => data?.crops ?? [], [data]);
  const batches = React.useMemo(() => data?.batches ?? [], [data]);

  const usageByCrop = React.useMemo(() => {
    const map = new Map<string, number>();
    batches.forEach((batch) => {
      const key = String(batch.cropId);
      map.set(key, (map.get(key) || 0) + 1);
    });
    return map;
  }, [batches]);

  // Filters
  const [search, setSearch] = React.useState("");
  const [categoryFilter, setCategoryFilter] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>("all");

  // Form dialog state
  const [formOpen, setFormOpen] = React.useState(false);
  const [editingCrop, setEditingCrop] = React.useState<Crop | null>(null);
  const [form, setForm] = React.useState<CropForm>(EMPTY_FORM);
  const [formErrors, setFormErrors] = React.useState<Partial<Record<keyof CropForm, string>>>({});
  const [formError, setFormError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  // Row busy + delete state
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<Crop | null>(null);
  const [deleting, setDeleting] = React.useState(false);
  const [deactivatingFromDelete, setDeactivatingFromDelete] = React.useState(false);

  const filtered = React.useMemo(() => {
    const term = search.trim().toLowerCase();
    return crops.filter((crop) => {
      if (term && !`${crop.name} ${crop.season} ${crop.description}`.toLowerCase().includes(term)) {
        return false;
      }
      if (categoryFilter && crop.category !== categoryFilter) return false;
      if (statusFilter === "active" && !crop.isActive) return false;
      if (statusFilter === "inactive" && crop.isActive) return false;
      return true;
    });
  }, [crops, search, categoryFilter, statusFilter]);

  const activeCount = crops.filter((crop) => crop.isActive).length;
  const inactiveCount = crops.length - activeCount;

  function openCreate() {
    setEditingCrop(null);
    setForm(EMPTY_FORM);
    setFormErrors({});
    setFormError(null);
    setFormOpen(true);
  }

  function openEdit(crop: Crop) {
    setEditingCrop(crop);
    setForm({
      name: crop.name || "",
      category: crop.category || "",
      season: crop.season || "",
      image: crop.image || "",
      description: crop.description || "",
      isActive: crop.isActive !== false,
    });
    setFormErrors({});
    setFormError(null);
    setFormOpen(true);
  }

  function updateForm<K extends keyof CropForm>(key: K, value: CropForm[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setFormErrors((prev) => {
      if (!prev[key]) return prev;
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
  }

  function validateForm(): Partial<Record<keyof CropForm, string>> {
    const next: Partial<Record<keyof CropForm, string>> = {};
    if (form.name.trim().length < 2) next.name = "Crop name must be at least 2 characters.";
    if (form.name.trim().length > 80) next.name = "Crop name is too long.";
    if (!CROP_CATEGORIES.includes(form.category as (typeof CROP_CATEGORIES)[number])) {
      next.category = "Please select a category.";
    }
    if (form.image.trim() && !/^https?:\/\/\S+$/i.test(form.image.trim()) && !form.image.trim().startsWith("/")) {
      next.image = "Image must be a valid URL (http:// or https://) or a local path.";
    }
    return next;
  }

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setFormError(null);

    const nextErrors = validateForm();
    setFormErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setFormError("Please fix the highlighted fields and try again.");
      return;
    }

    const payload = {
      name: form.name.trim(),
      category: form.category,
      season: form.season.trim(),
      image: form.image.trim(),
      description: form.description.trim(),
      isActive: form.isActive,
    };

    setSaving(true);
    try {
      if (editingCrop) {
        const updated = await apiFetch<Crop>(`/crops/${editingCrop._id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        toast.success(`"${updated.name}" updated.`);
        setData((prev) =>
          prev
            ? {
                ...prev,
                crops: prev.crops.map((crop) =>
                  crop._id === updated._id ? updated : crop
                ),
              }
            : prev
        );
      } else {
        const created = await apiFetch<Crop>("/crops", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        toast.success(`"${created.name}" added to the crop catalog.`);
        setData((prev) =>
          prev ? { ...prev, crops: [...prev.crops, created] } : prev
        );
      }
      setFormOpen(false);
    } catch (err) {
      const message = getErrorMessage(err);
      setFormError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(crop: Crop) {
    if (busyId) return;
    setBusyId(crop._id);
    const nextValue = !crop.isActive;
    try {
      const updated = await apiFetch<Crop>(`/crops/${crop._id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: nextValue }),
      });
      setData((prev) =>
        prev
          ? {
              ...prev,
              crops: prev.crops.map((item) =>
                item._id === updated._id ? updated : item
              ),
            }
          : prev
      );
      toast.success(
        nextValue
          ? `"${crop.name}" is now active and available for new batches.`
          : `"${crop.name}" was deactivated. Existing batches are unaffected.`
      );
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete() {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await apiFetch(`/crops/${deleteTarget._id}`, { method: "DELETE" });
      toast.success(`"${deleteTarget.name}" deleted from the crop catalog.`);
      setData((prev) =>
        prev
          ? { ...prev, crops: prev.crops.filter((crop) => crop._id !== deleteTarget._id) }
          : prev
      );
      setDeleteTarget(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  }

  async function handleDeactivateFromDelete() {
    if (!deleteTarget || deactivatingFromDelete) return;
    setDeactivatingFromDelete(true);
    const crop = deleteTarget;
    try {
      const updated = await apiFetch<Crop>(`/crops/${crop._id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: false }),
      });
      setData((prev) =>
        prev
          ? {
              ...prev,
              crops: prev.crops.map((item) =>
                item._id === updated._id ? updated : item
              ),
            }
          : prev
      );
      toast.success(`"${crop.name}" has been deactivated instead of deleted.`);
      setDeleteTarget(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeactivatingFromDelete(false);
    }
  }

  const deleteUsage = deleteTarget ? usageByCrop.get(String(deleteTarget._id)) || 0 : 0;

  return (
    <div>
      <PageHeader
        eyebrow="Admin Dashboard"
        title="Crop Management"
        description="Manage the crop catalog that operators choose from when listing harvest batches. Crops used by any batch can be deactivated but never deleted."
        actions={
          <>
            <Button variant="outline" onClick={reload} disabled={loading} className="rounded-full">
              <RefreshCw className={cn("size-4", loading && "animate-spin")} />
              Refresh
            </Button>
            <Button onClick={openCreate} className="rounded-full shadow-sm shadow-primary/20">
              <PlusCircle className="size-4" />
              Add Crop
            </Button>
          </>
        }
      />

      {/* Mini stats */}
      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <div className="flex items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3.5 shadow-sm">
          <span className="flex size-10 items-center justify-center rounded-xl bg-leaf-soft text-primary">
            <Sprout className="size-5" />
          </span>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Total crops</p>
            <p className="font-heading text-xl font-bold text-foreground">
              {loading ? "—" : formatNumber(crops.length)}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3.5 shadow-sm">
          <span className="flex size-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
            <CircleCheck className="size-5" />
          </span>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Active crops</p>
            <p className="font-heading text-xl font-bold text-foreground">
              {loading ? "—" : formatNumber(activeCount)}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3.5 shadow-sm">
          <span className="flex size-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700 dark:bg-slate-500/15 dark:text-slate-300">
            <Ban className="size-5" />
          </span>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Inactive crops</p>
            <p className="font-heading text-xl font-bold text-foreground">
              {loading ? "—" : formatNumber(inactiveCount)}
            </p>
          </div>
        </div>
      </div>

      <Panel className="overflow-hidden">
        {/* Filter bar */}
        <div className="flex flex-col gap-3 border-b border-border bg-muted/25 px-4 py-3.5 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search crops by name, season or description..."
              aria-label="Search crops"
              className="h-10 rounded-xl bg-background pr-9 pl-10 text-sm"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
              aria-label="Filter by category"
              className="h-10 w-auto min-w-[9.5rem] rounded-xl border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40"
            >
              <option value="">All categories</option>
              {CROP_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
            <div className="flex items-center gap-1 rounded-xl bg-background p-1 ring-1 ring-border">
              {(
                [
                  { value: "all", label: "All" },
                  { value: "active", label: "Active" },
                  { value: "inactive", label: "Inactive" },
                ] as { value: StatusFilter; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => setStatusFilter(tab.value)}
                  aria-pressed={statusFilter === tab.value}
                  className={cn(
                    "rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                    statusFilter === tab.value
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {loading ? (
          <TableSkeleton rows={6} cols={5} />
        ) : error ? (
          <div className="p-5">
            <EmptyState
              icon={<Sprout className="size-6" />}
              title="Could not load crops"
              description={error}
              action={
                <Button variant="outline" onClick={reload} className="rounded-full">
                  Try again
                </Button>
              }
              className="border-0 bg-transparent py-8 shadow-none"
            />
          </div>
        ) : crops.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={<Sprout className="size-6" />}
              title="No crops in the catalog yet"
              description="Add your first crop so operators have something to list when they create harvest batches."
              action={
                <Button onClick={openCreate} className="rounded-full">
                  <PlusCircle className="size-4" />
                  Add first crop
                </Button>
              }
              className="border-0 bg-transparent py-10 shadow-none"
            />
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={<Leaf className="size-6" />}
              title="No crops match your filters"
              description="Try a different search term, category or status filter."
              action={
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearch("");
                    setCategoryFilter("");
                    setStatusFilter("all");
                  }}
                  className="rounded-full"
                >
                  Clear filters
                </Button>
              }
              className="border-0 bg-transparent py-10 shadow-none"
            />
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden lg:block">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="pl-5">Crop</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Season</TableHead>
                    <TableHead>Used in batches</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="pr-5 text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((crop) => {
                    const usage = usageByCrop.get(String(crop._id)) || 0;
                    const busy = busyId === crop._id;
                    return (
                      <TableRow key={crop._id} className="align-middle">
                        <TableCell className="max-w-[20rem] py-3.5 pl-5">
                          <div className="flex items-center gap-3">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={crop.image || "https://placehold.co/80x80/1e5b36/ffffff?text=Crop"}
                              alt={crop.name}
                              className="size-12 shrink-0 rounded-xl bg-muted object-cover"
                            />
                            <div className="min-w-0">
                              <p className="font-semibold text-foreground">{crop.name}</p>
                              <p className="mt-0.5 line-clamp-1 max-w-[15rem] text-xs text-muted-foreground">
                                {crop.description || "No description"}
                              </p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="inline-flex rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-foreground">
                            {crop.category}
                          </span>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {crop.season || "—"}
                          <p className="mt-0.5 text-[0.65rem]">Added {formatDate(crop.createdAt)}</p>
                        </TableCell>
                        <TableCell>
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold",
                              usage > 0
                                ? "bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300"
                                : "bg-muted text-muted-foreground"
                            )}
                          >
                            <Layers className="size-3" />
                            {usage} batch{usage === 1 ? "" : "es"}
                          </span>
                        </TableCell>
                        <TableCell>
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold",
                              crop.isActive
                                ? "bg-leaf-soft text-primary"
                                : "bg-slate-100 text-slate-600 dark:bg-slate-500/15 dark:text-slate-300"
                            )}
                          >
                            <span
                              className={cn(
                                "size-1.5 rounded-full",
                                crop.isActive ? "bg-leaf" : "bg-slate-400"
                              )}
                            />
                            {crop.isActive ? "Active" : "Inactive"}
                          </span>
                        </TableCell>
                        <TableCell className="pr-5 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => openEdit(crop)}
                              disabled={busy}
                              className="rounded-full"
                            >
                              <Pencil className="size-3.5" />
                              Edit
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => toggleActive(crop)}
                              disabled={busy}
                              title={
                                crop.isActive
                                  ? "Deactivate crop (hidden from new batches)"
                                  : "Activate crop"
                              }
                              className={cn(
                                "rounded-full",
                                crop.isActive
                                  ? "text-muted-foreground"
                                  : "border-leaf/30 text-primary hover:bg-leaf-soft"
                              )}
                            >
                              {busy ? (
                                <Loader2 className="size-3.5 animate-spin" />
                              ) : (
                                <Power className="size-3.5" />
                              )}
                              {crop.isActive ? "Deactivate" : "Activate"}
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => setDeleteTarget(crop)}
                              disabled={busy}
                              title={
                                usage > 0
                                  ? "Used by batches — deactivate instead"
                                  : "Delete crop"
                              }
                              className="rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                            >
                              <Trash2 className="size-3.5" />
                              Delete
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>

            {/* Mobile cards */}
            <ul className="divide-y divide-border/70 lg:hidden">
              {filtered.map((crop) => {
                const usage = usageByCrop.get(String(crop._id)) || 0;
                const busy = busyId === crop._id;
                return (
                  <li key={crop._id} className="p-4 sm:p-5">
                    <div className="flex items-start gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={crop.image || "https://placehold.co/80x80/1e5b36/ffffff?text=Crop"}
                        alt={crop.name}
                        className="size-16 shrink-0 rounded-xl bg-muted object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <p className="font-semibold text-foreground">{crop.name}</p>
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[0.68rem] font-bold",
                              crop.isActive
                                ? "bg-leaf-soft text-primary"
                                : "bg-slate-100 text-slate-600 dark:bg-slate-500/15 dark:text-slate-300"
                            )}
                          >
                            <span
                              className={cn(
                                "size-1.5 rounded-full",
                                crop.isActive ? "bg-leaf" : "bg-slate-400"
                              )}
                            />
                            {crop.isActive ? "Active" : "Inactive"}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {crop.category} · {crop.season || "Any season"}
                        </p>
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                          {crop.description || "No description"}
                        </p>
                        <p className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[0.68rem] font-semibold text-muted-foreground">
                          <Layers className="size-3" />
                          Used in {usage} batch{usage === 1 ? "" : "es"}
                        </p>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openEdit(crop)}
                        disabled={busy}
                        className="rounded-full"
                      >
                        <Pencil className="size-3.5" />
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => toggleActive(crop)}
                        disabled={busy}
                        className="rounded-full"
                      >
                        {busy ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : (
                          <Power className="size-3.5" />
                        )}
                        {crop.isActive ? "Deactivate" : "Activate"}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setDeleteTarget(crop)}
                        disabled={busy}
                        className="rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="size-3.5" />
                        Delete
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </Panel>

      {/* Create / Edit dialog */}
      <Dialog
        open={formOpen}
        onOpenChange={(open) => {
          if (!saving) setFormOpen(open);
        }}
      >
        <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-heading text-xl font-semibold">
              {editingCrop ? (
                <>
                  <Pencil className="size-4.5 text-primary" />
                  Edit crop
                </>
              ) : (
                <>
                  <PlusCircle className="size-4.5 text-primary" />
                  Add a new crop
                </>
              )}
            </DialogTitle>
            <DialogDescription>
              {editingCrop
                ? `Update the catalog details for "${editingCrop.name}". Changes apply to future batch listings.`
                : "Crops added here become available to verified operators when they create a new harvest batch."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} noValidate className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="crop-name">
                Crop name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="crop-name"
                placeholder="e.g. Himsagar Mango"
                value={form.name}
                onChange={(event) => updateForm("name", event.target.value)}
                disabled={saving}
                maxLength={80}
                aria-invalid={Boolean(formErrors.name)}
                className="h-11 rounded-xl px-3.5 text-sm"
              />
              {formErrors.name && (
                <p className="text-xs font-medium text-destructive">{formErrors.name}</p>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="crop-category">
                  Category <span className="text-destructive">*</span>
                </Label>
                <select
                  id="crop-category"
                  value={form.category}
                  onChange={(event) => updateForm("category", event.target.value)}
                  disabled={saving}
                  aria-invalid={Boolean(formErrors.category)}
                  className={SELECT_CLASS}
                >
                  <option value="">Select category</option>
                  {CROP_CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
                {formErrors.category && (
                  <p className="text-xs font-medium text-destructive">{formErrors.category}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="crop-season">Season</Label>
                <Input
                  id="crop-season"
                  placeholder="e.g. Summer (May–July)"
                  value={form.season}
                  onChange={(event) => updateForm("season", event.target.value)}
                  disabled={saving}
                  className="h-11 rounded-xl px-3.5 text-sm"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="crop-image">Image URL</Label>
              <div className="flex gap-2">
                <div className="relative min-w-0 flex-1">
                  <ImageIcon className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="crop-image"
                    type="url"
                    placeholder="https://images.unsplash.com/..."
                    value={form.image}
                    onChange={(event) => updateForm("image", event.target.value)}
                    disabled={saving}
                    aria-invalid={Boolean(formErrors.image)}
                    className="h-11 rounded-xl pr-3.5 pl-10 text-sm"
                  />
                </div>
                <ImageUploadButton
                  onUploaded={(url) => updateForm("image", url)}
                  disabled={saving}
                  label="Upload"
                  className="h-11 shrink-0 rounded-xl px-3.5"
                />
              </div>
              {formErrors.image && (
                <p className="text-xs font-medium text-destructive">{formErrors.image}</p>
              )}
              {form.image.trim() && !formErrors.image && (
                <div className="overflow-hidden rounded-2xl border border-border bg-muted">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={form.image.trim()}
                    alt="Crop preview"
                    className="h-32 w-full object-cover"
                    onError={(event) => {
                      (event.currentTarget as HTMLImageElement).style.display = "none";
                    }}
                  />
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="crop-description">Description</Label>
              <Textarea
                id="crop-description"
                rows={3}
                placeholder="Short description of the crop, its taste and typical uses..."
                value={form.description}
                onChange={(event) => updateForm("description", event.target.value)}
                disabled={saving}
                className="rounded-xl text-sm"
              />
            </div>

            <div className="flex items-center justify-between gap-4 rounded-2xl border border-border bg-muted/40 px-4 py-3">
              <div>
                <p className="text-sm font-semibold text-foreground">Active crop</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Active crops appear in the operator&apos;s Add Batch dropdown.
                </p>
              </div>
              <Switch
                checked={form.isActive}
                onCheckedChange={(checked) => updateForm("isActive", checked)}
                disabled={saving}
                aria-label="Crop is active"
              />
            </div>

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
                onClick={() => setFormOpen(false)}
                disabled={saving}
                className="rounded-lg"
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving} className="rounded-lg shadow-sm shadow-primary/20">
                {saving && <Loader2 className="size-4 animate-spin" />}
                {editingCrop ? "Save changes" : "Add crop"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete / deactivate dialog */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open && !deleting && !deactivatingFromDelete) setDeleteTarget(null);
        }}
        title={
          deleteUsage > 0 ? "This crop is in use and cannot be deleted" : "Delete this crop?"
        }
        description={
          deleteTarget ? (
            deleteUsage > 0 ? (
              <>
                <span className="font-semibold text-foreground">{deleteTarget.name}</span> is
                used by{" "}
                <span className="font-semibold text-foreground">
                  {deleteUsage} harvest batch{deleteUsage === 1 ? "" : "es"}
                </span>
                . Deleting it would break those listings, so deletion is blocked. You can
                deactivate the crop instead — it will disappear from the operator&apos;s
                Add Batch dropdown while existing batches stay intact.
              </>
            ) : (
              <>
                <span className="font-semibold text-foreground">{deleteTarget.name}</span>{" "}
                is not used by any batch and will be permanently removed from the crop
                catalog. This action cannot be undone.
              </>
            )
          ) : null
        }
        confirmLabel={
          deleteUsage > 0
            ? deactivatingFromDelete
              ? "Deactivating..."
              : "Deactivate instead"
            : "Delete crop"
        }
        cancelLabel={deleteUsage > 0 ? "Close" : "Cancel"}
        onConfirm={deleteUsage > 0 ? handleDeactivateFromDelete : handleDelete}
        loading={deleteUsage > 0 ? deactivatingFromDelete : deleting}
        destructive={deleteUsage === 0}
      />
    </div>
  );
}
