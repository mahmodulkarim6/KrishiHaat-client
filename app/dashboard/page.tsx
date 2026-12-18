"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

import { LogoMark } from "@/components/logo";
import { authClient } from "@/lib/auth-client";
import { dashboardPathForRole } from "@/lib/constants";

export default function DashboardIndexPage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  React.useEffect(() => {
    if (isPending) return;
    const role = (session?.user as { role?: string } | undefined)?.role;
    if (!session?.user) {
      router.replace("/login?callbackUrl=%2Fdashboard");
      return;
    }
    router.replace(dashboardPathForRole(role));
  }, [session, isPending, router]);

  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-4 bg-background">
      <LogoMark className="size-12 animate-pulse" />
      <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
        <Loader2 className="size-4 animate-spin" />
        Opening your dashboard...
      </p>
    </div>
  );
}
