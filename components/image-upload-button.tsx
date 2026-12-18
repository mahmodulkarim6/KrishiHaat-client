"use client";

import * as React from "react";
import { Loader2, Upload } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { getErrorMessage } from "@/lib/api";
import { uploadImage } from "@/lib/upload";

type ImageUploadButtonProps = {
  /** Called with the hosted image URL after a successful upload. */
  onUploaded: (url: string) => void;
  disabled?: boolean;
  label?: string;
  className?: string;
};

/**
 * File picker that uploads an image through the KrishiHaat API (ImgBB proxy)
 * and hands back the public URL. Falls back gracefully with a toast on errors.
 */
export function ImageUploadButton({
  onUploaded,
  disabled = false,
  label = "Upload image",
  className,
}: ImageUploadButtonProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = React.useState(false);

  async function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Reset so picking the same file again still triggers onChange.
    event.target.value = "";
    if (!file) return;

    setUploading(true);
    try {
      const url = await uploadImage(file);
      onUploaded(url);
      toast.success("Image uploaded successfully.");
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setUploading(false);
    }
  }

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="hidden"
        onChange={handleChange}
        disabled={disabled || uploading}
        tabIndex={-1}
        aria-hidden="true"
      />
      <Button
        type="button"
        variant="outline"
        onClick={() => inputRef.current?.click()}
        disabled={disabled || uploading}
        className={className}
      >
        {uploading ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <Upload className="size-4" />
        )}
        {uploading ? "Uploading..." : label}
      </Button>
    </>
  );
}
