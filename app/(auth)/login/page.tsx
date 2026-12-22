"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Eye,
  EyeOff,
  Leaf,
  Loader2,
  LogIn,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";
import { toast } from "sonner";

import { GoogleAuthButton } from "@/components/auth/google-auth-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { signIn, useSession } from "@/lib/auth-client";
import { postAuthDestination } from "@/lib/constants";

function safeCallback(value: string | null): string {
  if (!value) return "";
  try {
    const decoded = decodeURIComponent(value);
    if (decoded.startsWith("/") && !decoded.startsWith("//") && !decoded.includes("\\")) return decoded;
  } catch {
    // ignore malformed callback
  }
  return "";
}

function friendlyAuthError(message?: string, code?: string): string {
  const text = `${code || ""} ${message || ""}`.toLowerCase();
  if (text.includes("invalid email or password") || text.includes("invalid_email_or_password")) {
    return "Incorrect email or password. Please check your details and try again.";
  }
  if (text.includes("verify your email") || text.includes("email_not_verified")) {
    return "Please verify your email address before logging in.";
  }
  if (text.includes("too many")) {
    return "Too many attempts. Please wait a moment and try again.";
  }
  return message || "Could not sign you in. Please try again.";
}

const DEMO_ACCOUNTS = [
  { label: "Buyer", email: "tanvir@krishihaat.com", password: "Buyer@123", tone: "bg-leaf-soft text-primary" },
  { label: "Operator", email: "operator@krishihaat.com", password: "Operator@123", tone: "bg-[#fbe9cd] text-[#8a4b08] dark:bg-amber-500/15 dark:text-amber-300" },
  { label: "Admin", email: "admin@krishihaat.com", password: "Admin@123", tone: "bg-secondary text-secondary-foreground" },
];

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = safeCallback(searchParams.get("callbackUrl"));
  const justRegistered = searchParams.get("registered") === "1";

  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  // Logged-in visitors who open /login go straight to their dashboard (or
  // back to the page they were trying to open, when it belongs to their role).
  const { data: session, isPending: sessionLoading } = useSession();
  const signedInRole = (session?.user as { role?: string } | undefined)?.role;
  const signedInDestination = session?.user
    ? postAuthDestination(callbackUrl, signedInRole)
    : "";

  React.useEffect(() => {
    if (sessionLoading || !signedInDestination) return;
    router.replace(signedInDestination);
  }, [sessionLoading, signedInDestination, router]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setError(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (!password) {
      setError("Please enter your password.");
      return;
    }

    setLoading(true);
    try {
      const { data, error: authError } = await signIn.email({
        email: cleanEmail,
        password,
        rememberMe: true,
      });

      if (authError) {
        const message = friendlyAuthError(authError.message, authError.code);
        setError(message);
        toast.error(message);
        setLoading(false);
        return;
      }

      const role = (data?.user as { role?: string } | undefined)?.role || "user";
      const name = (data?.user as { name?: string } | undefined)?.name || "friend";
      toast.success(`Welcome back, ${name}!`);

      // Use the callback when it belongs to this role (or is a public page);
      // otherwise land on the dashboard for the signed-in role instead of a
      // Forbidden screen. A full navigation guarantees the fresh session
      // cookie is visible to every dashboard guard on first render.
      const destination = postAuthDestination(callbackUrl, role);
      router.prefetch?.(destination);
      window.location.assign(destination);
    } catch {
      const message = "Cannot reach the authentication server. Please try again.";
      setError(message);
      toast.error(message);
      setLoading(false);
    }
  }

  if (sessionLoading || signedInDestination) {
    return (
      <div className="flex h-[22rem] flex-col items-center justify-center gap-3 rounded-3xl border border-border bg-card p-6 text-center shadow-xl shadow-primary/5 sm:p-8">
        <Loader2 className="size-6 animate-spin text-primary" />
        <p className="text-sm font-medium text-muted-foreground">
          {signedInDestination
            ? "You are already logged in. Opening your dashboard..."
            : "Checking your session..."}
        </p>
      </div>
    );
  }

  const registerHref = callbackUrl
    ? `/register?callbackUrl=${encodeURIComponent(callbackUrl)}`
    : "/register";

  return (
    <div className="rounded-3xl border border-border bg-card p-6 shadow-xl shadow-primary/5 sm:p-8">
      <div className="mb-6">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-leaf-soft px-3 py-1 text-xs font-bold tracking-wide text-primary uppercase">
          <Leaf className="size-3.5" />
          Welcome back
        </span>
        <h1 className="mt-3 font-heading text-3xl font-semibold tracking-tight text-foreground">
          Login to KrishiHaat
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Sign in to pre-order fresh harvests, track your orders or manage your
          farm batches.
        </p>
      </div>

      {justRegistered && !error && (
        <div className="mb-5 flex items-start gap-2.5 rounded-2xl border border-leaf/25 bg-leaf-soft/70 px-4 py-3 text-sm text-primary">
          <ShieldCheck className="mt-0.5 size-4 shrink-0" />
          <p>Account created successfully. Please login to continue.</p>
        </div>
      )}

      <div className="space-y-4">
        <GoogleAuthButton
          label="Continue with Google"
          callbackURL={callbackUrl || "/dashboard"}
        />

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="login-email">Email address</Label>
            <Input
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              disabled={loading}
              aria-invalid={Boolean(error)}
              className="h-11 rounded-xl px-3.5 text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="login-password">Password</Label>
              <span className="text-xs text-muted-foreground">
                Min 6 characters
              </span>
            </div>
            <div className="relative">
              <Input
                id="login-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                disabled={loading}
                aria-invalid={Boolean(error)}
                className="h-11 rounded-xl px-3.5 pr-11 text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute top-1/2 right-3 flex size-7 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-destructive/25 bg-destructive/5 px-3.5 py-2.5 text-sm text-destructive"
            >
              <TriangleAlert className="mt-0.5 size-4 shrink-0" />
              <p>{error}</p>
            </div>
          )}

          <Button
            type="submit"
            size="xl"
            disabled={loading}
            className="h-11 w-full rounded-xl text-[0.95rem] shadow-lg shadow-primary/20"
          >
            {loading ? (
              <>
                <Loader2 className="size-4.5 animate-spin" />
                Signing in...
              </>
            ) : (
              <>
                <LogIn className="size-4.5" />
                Login
              </>
            )}
          </Button>
        </form>

        <p className="text-center text-sm text-muted-foreground">
          New to KrishiHaat?{" "}
          <Link
            href={registerHref}
            className="font-semibold text-primary underline-offset-4 hover:underline"
          >
            Create an account
          </Link>
        </p>

        {/* Demo accounts helper */}
        <div className="rounded-2xl border border-dashed border-border bg-muted/40 p-3.5">
          <p className="text-center text-[0.7rem] font-semibold tracking-wide text-muted-foreground uppercase">
            Demo accounts — tap to autofill
          </p>
          <div className="mt-2.5 grid grid-cols-3 gap-2">
            {DEMO_ACCOUNTS.map((account) => (
              <button
                key={account.label}
                type="button"
                onClick={() => {
                  setEmail(account.email);
                  setPassword(account.password);
                  setError(null);
                }}
                className={`rounded-xl px-2 py-2 text-xs font-bold transition-transform hover:-translate-y-0.5 ${account.tone}`}
                title={`${account.email} / ${account.password}`}
              >
                {account.label}
              </button>
            ))}
          </div>
          <p className="mt-2 text-center text-[0.68rem] text-muted-foreground">
            tanvir@krishihaat.com · operator@krishihaat.com · admin@krishihaat.com
          </p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <React.Suspense
      fallback={
        <div className="h-[34rem] w-full animate-pulse rounded-3xl border border-border bg-card" />
      }
    >
      <LoginForm />
    </React.Suspense>
  );
}
