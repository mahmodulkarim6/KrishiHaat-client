export const CROP_CATEGORIES = [
  "Fruit",
  "Vegetable",
  "Rice & Grain",
  "Fish",
  "Honey & Dairy",
  "Spice",
] as const;

export const BATCH_STATUSES = [
  "open",
  "dispatched",
  "delivered",
  "cancelled",
] as const;

export const ORDER_STATUS_FILTERS = [
  "All",
  "Confirmed",
  "Dispatched",
  "Delivered",
  "Cancelled",
  "Failed",
] as const;

export const DISTRICTS = [
  "Dhaka",
  "Gazipur",
  "Kishoreganj",
  "Manikganj",
  "Munshiganj",
  "Narayanganj",
  "Narsingdi",
  "Tangail",
  "Faridpur",
  "Gopalganj",
  "Madaripur",
  "Rajbari",
  "Shariatpur",
  "Chattogram",
  "Bandarban",
  "Brahmanbaria",
  "Chandpur",
  "Cumilla",
  "Cox's Bazar",
  "Feni",
  "Khagrachhari",
  "Lakshmipur",
  "Noakhali",
  "Rangamati",
  "Rajshahi",
  "Bogura",
  "Joypurhat",
  "Naogaon",
  "Natore",
  "Chapainawabganj",
  "Pabna",
  "Sirajganj",
  "Khulna",
  "Bagerhat",
  "Chuadanga",
  "Jashore",
  "Jhenaidah",
  "Kushtia",
  "Magura",
  "Meherpur",
  "Narail",
  "Satkhira",
  "Barishal",
  "Barguna",
  "Bhola",
  "Jhalokathi",
  "Patuakhali",
  "Pirojpur",
  "Sylhet",
  "Habiganj",
  "Moulvibazar",
  "Sunamganj",
  "Rangpur",
  "Dinajpur",
  "Gaibandha",
  "Kurigram",
  "Lalmonirhat",
  "Nilphamari",
  "Panchagarh",
  "Thakurgaon",
  "Mymensingh",
  "Jamalpur",
  "Netrokona",
  "Sherpur",
] as const;

export function dashboardPathForRole(role?: string | null): string {
  if (role === "admin") return "/dashboard/admin";
  if (role === "operator") return "/dashboard/operator";
  return "/dashboard/user";
}

/**
 * Where to send a signed-in user: the page they were trying to open when it
 * is safe for their role, otherwise their own role's dashboard. Prevents a
 * login callback for another role's dashboard (e.g. an operator opening
 * `/dashboard/admin`) from landing on the Forbidden screen.
 */
export function postAuthDestination(
  callbackUrl: string | null | undefined,
  role?: string | null
): string {
  const fallback = dashboardPathForRole(role);
  if (!callbackUrl || !callbackUrl.startsWith("/") || callbackUrl.startsWith("//") || callbackUrl.includes("\\")) {
    return fallback;
  }
  if (callbackUrl.startsWith("/dashboard")) {
    const section = callbackUrl.split("/")[2] || "";
    const ownSection = fallback.split("/")[2];
    if (["user", "operator", "admin"].includes(section) && section !== ownSection) {
      return fallback;
    }
  }
  return callbackUrl;
}

export function roleLabel(role?: string | null): string {
  if (role === "admin") return "Admin";
  if (role === "operator") return "Operator";
  return "User";
}

export function formatBDT(amount?: number | null): string {
  const value = Number(amount || 0);
  return `BDT ${value.toLocaleString("en-US")}`;
}

export function formatNumber(value?: number | null): string {
  return Number(value || 0).toLocaleString("en-US");
}

export function formatDate(date?: string | Date | null): string {
  if (!date) return "—";
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function formatDateTime(date?: string | Date | null): string {
  if (!date) return "—";
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export function daysUntil(date?: string | Date | null): number {
  if (!date) return 0;
  const d = new Date(date);
  return Math.ceil((d.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
}

export function isHarvestPassed(date?: string | Date | null): boolean {
  if (!date) return true;
  return new Date(date).getTime() < Date.now();
}

export function initialsOf(name?: string | null): string {
  const parts = String(name || "K H").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "KH";
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");
}
