"use client";

import * as React from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

import { GOOGLE_AUTH_ENABLED, GoogleIcon } from "@/components/auth/google-button";
import { Button } from "@/components/ui/button";
import { signIn } from "@/lib/auth-client";

export function GoogleAuthButton({
  label = "Continue with Google",
  callbackURL = "/dashboard",
  role,
}: {
  label?: string;
  callbackURL?: string;
  /**
   * Account type picked on the register page. Sent through OAuth state and only
   * used when a brand-new user is created; existing accounts keep their role.
   */
  role?: "user" | "operator";
}) {
  const [loading, setLoading] = React.useState(false);

  if (!GOOGLE_AUTH_ENABLED) return null;

  async function handleGoogle() {
    setLoading(true);
    try {
      const result = await signIn.social({
        provider: "google",
        callbackURL,
        ...(role ? { additionalData: { khSignupRole: role } } : {}),
      });
      if (result?.error) {
        toast.error(result.error.message || "Google login failed. Please try again.");
        setLoading(false);
      }
    } catch {
      toast.error("Google login is not available right now.");
      setLoading(false);
    }
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="xl"
        disabled={loading}
        onClick={handleGoogle}
        className="h-11 w-full rounded-xl bg-background"
      >
        {loading ? (
          <Loader2 className="size-4.5 animate-spin" />
        ) : (
          <GoogleIcon className="size-4.5" />
        )}
        {label}
      </Button>
      <div className="flex items-center gap-3">
        <span className="h-px flex-1 bg-border" />
        <span className="text-[0.7rem] font-medium tracking-wide text-muted-foreground uppercase">
          or continue with email
        </span>
        <span className="h-px flex-1 bg-border" />
      </div>
    </>
  );
}
