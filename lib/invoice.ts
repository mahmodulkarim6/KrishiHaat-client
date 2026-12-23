import { API_URL, ApiError, getAuthToken } from "@/lib/api";

function invoiceFilename(header: string | null, fallbackTranId?: string) {
  const safeTranId = String(fallbackTranId || "order").replace(/[^A-Za-z0-9_-]/g, "");
  const fallback = `KrishiHaat-Invoice-${safeTranId || "order"}.pdf`;
  if (!header) return fallback;

  const utf8Match = header.match(/filename\*=UTF-8''([^;]+)/i);
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1]);
    } catch {
      // Fall through to the regular filename / fallback.
    }
  }

  const plainMatch = header.match(/filename="?([^";]+)"?/i);
  return plainMatch?.[1]?.trim() || fallback;
}

/**
 * Downloads the signed-in buyer's PDF invoice for one of their paid orders.
 * The endpoint is buyer-only, so a fresh Bearer token is attached manually
 * before the response blob is saved through a temporary download link.
 */
export async function downloadOrderInvoice(
  orderId: string,
  tranId?: string
): Promise<string> {
  const token = await getAuthToken();
  if (!token) {
    throw new ApiError("Please sign in again to download your invoice.", 401);
  }

  let response: Response;
  try {
    response = await fetch(
      `${API_URL}/orders/${encodeURIComponent(orderId)}/invoice`,
      {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      }
    );
  } catch {
    throw new ApiError(
      "Cannot reach the KrishiHaat server. Please make sure the API is running.",
      0
    );
  }

  if (!response.ok) {
    let message = "Could not download this invoice. Please try again.";
    try {
      const data = (await response.json()) as { message?: string };
      if (data?.message) message = data.message;
    } catch {
      // Keep the friendly fallback message for non-JSON errors.
    }
    throw new ApiError(message, response.status);
  }

  const blob = await response.blob();
  const filename = invoiceFilename(
    response.headers.get("Content-Disposition"),
    tranId
  );
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Give the browser a moment to start reading the blob before revoking it.
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);

  return filename;
}
