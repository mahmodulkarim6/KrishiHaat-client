"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Check,
  Eye,
  EyeOff,
  Loader2,
  Sprout,
  Tractor,
  TriangleAlert,
  UserPlus,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";

import { GoogleAuthButton } from "@/components/auth/google-auth-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { signUp, useSession } from "@/lib/auth-client";
import { DISTRICTS, postAuthDestination } from "@/lib/constants";
import { cn } from "@/lib/utils";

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

const SELECT_CLASS =
  "h-11 w-full rounded-xl border border-input bg-background px-3.5 text-sm text-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40 disabled:opacity-60";

type FieldErrors = Partial<
  Record<
    "name" | "email" | "phone" | "district" | "address" | "farmName" | "password" | "confirm",
    string
  >
>;

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = safeCallback(searchParams.get("callbackUrl"));
  const initialRole = searchParams.get("role") === "operator" ? "operator" : "user";

  const [role, setRole] = React.useState<"user" | "operator">(initialRole);
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [district, setDistrict] = React.useState("");
  const [address, setAddress] = React.useState("");
  const [farmName, setFarmName] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [errors, setErrors] = React.useState<FieldErrors>({});
  const [formError, setFormError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  // Logged-in visitors who open /register go straight to their dashboard so
  // an existing session is never confused with creating a new account.
  const { data: session, isPending: sessionLoading } = useSession();
  const signedInRole = (session?.user as { role?: string } | undefined)?.role;
  const signedInDestination = session?.user
    ? postAuthDestination(callbackUrl, signedInRole)
    : "";

  React.useEffect(() => {
    if (sessionLoading || !signedInDestination) return;
    router.replace(signedInDestination);
  }, [sessionLoading, signedInDestination, router]);

  const passwordChecks = {
    length: password.length >= 6,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
  };
  const passwordValid = Object.values(passwordChecks).every(Boolean);

  function validate(): FieldErrors {
    const next: FieldErrors = {};
    if (name.trim().length < 2) next.name = "Please enter your full name (at least 2 characters).";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = "Please enter a valid email address.";
    const cleanPhone = phone.replace(/[\s-]/g, "");
    if (!/^01[3-9]\d{8}$/.test(cleanPhone)) next.phone = "Enter a valid 11-digit Bangladeshi mobile number (e.g. 01712345678).";
    if (!district) next.district = "Please select your district.";
    if (address.trim().length < 5) next.address = "Please enter your full address.";
    if (role === "operator" && farmName.trim().length < 2) {
      next.farmName = "Farm or group name is required for operator accounts.";
    }
    if (!passwordValid) {
      next.password = "Password must be at least 6 characters and include uppercase and lowercase letters.";
    }
    if (!confirmPassword) next.confirm = "Please confirm your password.";
    else if (confirmPassword !== password) next.confirm = "Passwords do not match.";
    return next;
  }

  function clearError(field: keyof FieldErrors) {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const copy = { ...prev };
      delete copy[field];
      return copy;
    });
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setFormError(null);

    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setFormError("Please fix the highlighted fields and try again.");
      return;
    }

    setLoading(true);
    try {
      const cleanPhone = phone.replace(/[\s-]/g, "");
      const { data, error: authError } = await signUp.email({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        phone: cleanPhone,
        district,
        address: address.trim(),
        role,
        farmName: role === "operator" ? farmName.trim() : "",
      });

      if (authError) {
        const raw = `${authError.code || ""} ${authError.message || ""}`.toLowerCase();
        let message = authError.message || "Could not create your account. Please try again.";
        if (raw.includes("already exists") || raw.includes("user_already_exists")) {
          message = "An account with this email already exists. Please login instead.";
        } else if (raw.includes("password")) {
          message = "Password must be at least 6 characters and include uppercase and lowercase letters.";
        }
        setFormError(message);
        toast.error(message);
        setLoading(false);
        return;
      }

      const createdRole =
        (data?.user as { role?: string } | undefined)?.role || role;
      toast.success(
        createdRole === "operator"
          ? "Operator account created! An admin will verify your farm soon."
          : "Welcome to KrishiHaat! Your buyer account is ready."
      );
      const destination = postAuthDestination(callbackUrl, createdRole);
      router.replace(destination);
      router.refresh();
    } catch {
      const message = "Cannot reach the authentication server. Please try again.";
      setFormError(message);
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

  const loginHref = callbackUrl
    ? `/login?callbackUrl=${encodeURIComponent(callbackUrl)}`
    : "/login";

  return (
    <div className="rounded-3xl border border-border bg-card p-6 shadow-xl shadow-primary/5 sm:p-8">
      <div className="mb-6">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-leaf-soft px-3 py-1 text-xs font-bold tracking-wide text-primary uppercase">
          <Sprout className="size-3.5" />
          Join KrishiHaat
        </span>
        <h1 className="mt-3 font-heading text-3xl font-semibold tracking-tight text-foreground">
          Create your account
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Start pre-ordering fresh harvests as a buyer, or list your own
          harvests as a farmer group operator.
        </p>
      </div>

      <div className="space-y-4">
        <GoogleAuthButton
          label={
            role === "operator"
              ? "Sign up with Google as Operator"
              : "Sign up with Google"
          }
          callbackURL={callbackUrl || "/dashboard"}
          role={role}
        />
        {role === "operator" && (
          <p className="-mt-1 text-center text-[0.7rem] leading-relaxed text-muted-foreground">
            New Google accounts are created as operators (pending admin review).
            Already registered? Login and switch from your profile instead.
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {/* Role selection */}
          <div className="space-y-2">
            <Label>I want to join as</Label>
            <div className="grid grid-cols-2 gap-2.5" role="radiogroup" aria-label="Account type">
              {[
                {
                  value: "user" as const,
                  title: "Buyer",
                  text: "Pre-order harvests for my home",
                  Icon: UserRound,
                },
                {
                  value: "operator" as const,
                  title: "Operator",
                  text: "Sell my farm / group harvests",
                  Icon: Tractor,
                },
              ].map((option) => {
                const selected = role === option.value;
                const Icon = option.Icon;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => {
                      setRole(option.value);
                      clearError("farmName");
                    }}
                    className={cn(
                      "flex items-start gap-2.5 rounded-2xl border p-3 text-left transition-all",
                      selected
                        ? "border-primary bg-leaf-soft/70 ring-2 ring-primary/20"
                        : "border-border bg-background hover:border-primary/40 hover:bg-muted/50"
                    )}
                  >
                    <span
                      className={cn(
                        "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl",
                        selected
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground"
                      )}
                    >
                      <Icon className="size-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-bold text-foreground">
                        {option.title}
                      </span>
                      <span className="mt-0.5 block text-[0.7rem] leading-snug text-muted-foreground">
                        {option.text}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
            {role === "operator" && (
              <p className="rounded-xl bg-[#fbe9cd]/70 px-3 py-2 text-xs leading-relaxed text-[#7a4307] dark:bg-amber-500/10 dark:text-amber-200">
                Operator accounts are reviewed by our admin team. You can add
                batches once your farm is verified.
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="reg-name">
              Full name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="reg-name"
              autoComplete="name"
              placeholder={role === "operator" ? "e.g. Rafiqul Islam" : "e.g. Nusrat Jahan"}
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                clearError("name");
              }}
              disabled={loading}
              aria-invalid={Boolean(errors.name)}
              className="h-11 rounded-xl px-3.5 text-sm"
            />
            <FieldError message={errors.name} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="reg-email">
              Email address <span className="text-destructive">*</span>
            </Label>
            <Input
              id="reg-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                clearError("email");
              }}
              disabled={loading}
              aria-invalid={Boolean(errors.email)}
              className="h-11 rounded-xl px-3.5 text-sm"
            />
            <FieldError message={errors.email} />
          </div>

          {role === "operator" && (
            <div className="space-y-1.5">
              <Label htmlFor="reg-farm">
                Farm / Group name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="reg-farm"
                placeholder="e.g. Barind Mango Growers"
                value={farmName}
                onChange={(event) => {
                  setFarmName(event.target.value);
                  clearError("farmName");
                }}
                disabled={loading}
                aria-invalid={Boolean(errors.farmName)}
                className="h-11 rounded-xl px-3.5 text-sm"
              />
              <FieldError message={errors.farmName} />
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="reg-phone">
                Phone number <span className="text-destructive">*</span>
              </Label>
              <Input
                id="reg-phone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                placeholder="01XXXXXXXXX"
                value={phone}
                onChange={(event) => {
                  setPhone(event.target.value);
                  clearError("phone");
                }}
                disabled={loading}
                aria-invalid={Boolean(errors.phone)}
                className="h-11 rounded-xl px-3.5 text-sm"
              />
              <FieldError message={errors.phone} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="reg-district">
                District <span className="text-destructive">*</span>
              </Label>
              <select
                id="reg-district"
                value={district}
                onChange={(event) => {
                  setDistrict(event.target.value);
                  clearError("district");
                }}
                disabled={loading}
                aria-invalid={Boolean(errors.district)}
                className={SELECT_CLASS}
              >
                <option value="">Select district</option>
                {DISTRICTS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
              <FieldError message={errors.district} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="reg-address">
              Full address <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="reg-address"
              autoComplete="street-address"
              placeholder={
                role === "operator"
                  ? "Village, union, upazila..."
                  : "House / road / area, landmark..."
              }
              value={address}
              onChange={(event) => {
                setAddress(event.target.value);
                clearError("address");
              }}
              disabled={loading}
              aria-invalid={Boolean(errors.address)}
              rows={2}
              className="min-h-[4.25rem] rounded-xl text-sm"
            />
            <FieldError message={errors.address} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="reg-password">
                Password <span className="text-destructive">*</span>
              </Label>
              <div className="relative">
                <Input
                  id="reg-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Create a password"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    clearError("password");
                  }}
                  disabled={loading}
                  aria-invalid={Boolean(errors.password)}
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

            <div className="space-y-1.5">
              <Label htmlFor="reg-confirm">
                Confirm password <span className="text-destructive">*</span>
              </Label>
              <Input
                id="reg-confirm"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Repeat password"
                value={confirmPassword}
                onChange={(event) => {
                  setConfirmPassword(event.target.value);
                  clearError("confirm");
                }}
                disabled={loading}
                aria-invalid={Boolean(errors.confirm)}
                className="h-11 rounded-xl px-3.5 text-sm"
              />
              <FieldError message={errors.confirm} />
            </div>
          </div>

          {/* Password checklist */}
          <div className="rounded-2xl bg-muted/50 p-3">
            <p className="text-[0.7rem] font-semibold tracking-wide text-muted-foreground uppercase">
              Password must include
            </p>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
              <CheckItem ok={passwordChecks.length} label="At least 6 characters" />
              <CheckItem ok={passwordChecks.upper} label="One uppercase letter (A-Z)" />
              <CheckItem ok={passwordChecks.lower} label="One lowercase letter (a-z)" />
            </div>
            <FieldError message={errors.password} />
          </div>

          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-destructive/25 bg-destructive/5 px-3.5 py-2.5 text-sm text-destructive"
            >
              <TriangleAlert className="mt-0.5 size-4 shrink-0" />
              <p>{formError}</p>
            </div>
          )}

          <Button
            type="submit"
            size="xl"
            disabled={loading}
            className="h-12 w-full rounded-xl text-[0.95rem] shadow-lg shadow-primary/20"
          >
            {loading ? (
              <>
                <Loader2 className="size-4.5 animate-spin" />
                Creating your account...
              </>
            ) : (
              <>
                <UserPlus className="size-4.5" />
                {role === "operator" ? "Register as Operator" : "Create Buyer Account"}
              </>
            )}
          </Button>
        </form>

        <p className="text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link
            href={loginHref}
            className="font-semibold text-primary underline-offset-4 hover:underline"
          >
            Login instead
          </Link>
        </p>

        <p className="text-center text-[0.7rem] leading-relaxed text-muted-foreground">
          By creating an account you agree to receive harvest updates and
          delivery notifications from KrishiHaat.
        </p>
      </div>
    </div>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-xs font-medium text-destructive">{message}</p>;
}

function CheckItem({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 font-medium transition-colors",
        ok ? "text-leaf" : "text-muted-foreground"
      )}
    >
      <span
        className={cn(
          "flex size-4 items-center justify-center rounded-full",
          ok ? "bg-leaf text-white" : "bg-background ring-1 ring-border"
        )}
      >
        {ok && <Check className="size-2.5" strokeWidth={3} />}
      </span>
      {label}
    </span>
  );
}

export default function RegisterPage() {
  return (
    <React.Suspense
      fallback={
        <div className="h-[46rem] w-full animate-pulse rounded-3xl border border-border bg-card" />
      }
    >
      <RegisterForm />
    </React.Suspense>
  );
}
