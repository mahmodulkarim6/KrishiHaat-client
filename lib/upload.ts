import { ApiError, apiFetch } from "./api";

const MAX_IMAGE_MB = 5;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () =>
      reject(new ApiError("Could not read the selected file. Please try again.", 400));
    reader.readAsDataURL(file);
  });
}

/**
 * Validates an image in the browser, then asks the KrishiHaat API to upload it
 * to ImgBB (the API key never leaves the server) and returns the public URL.
 */
export async function uploadImage(file: File): Promise<string> {
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new ApiError("Unsupported image. Please choose a JPG, PNG, WEBP or GIF file.", 400);
  }
  if (file.size > MAX_IMAGE_MB * 1024 * 1024) {
    throw new ApiError(`Image is too large. Maximum size is ${MAX_IMAGE_MB} MB.`, 400);
  }

  const image = await readFileAsDataUrl(file);
  const result = await apiFetch<{ url: string }>("/uploads/image", {
    method: "POST",
    body: JSON.stringify({ image }),
  });
  if (!result?.url) {
    throw new ApiError("Image upload failed. Please try again or paste an image URL.", 502);
  }
  return result.url;
}
