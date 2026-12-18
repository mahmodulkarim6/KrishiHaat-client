"use client";

import * as React from "react";

import { authClient } from "@/lib/auth-client";

export type DashboardUser = {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  role?: string | null;
  phone?: string | null;
  district?: string | null;
  address?: string | null;
  farmName?: string | null;
  isVerified?: boolean | null;
};

/**
 * Returns the authenticated user for dashboard pages. The dashboard layout
 * already guarantees a session exists before children render, so pages can
 * rely on `user` being present once `pending` is false.
 */
export function useDashboardUser() {
  const { data: session, isPending, refetch } = authClient.useSession();
  const user = session?.user as DashboardUser | undefined;
  return { user, pending: isPending, refetch };
}

/**
 * Small async data hook with reload support, used across dashboard pages.
 */
export function useAsyncData<T>(loader: () => Promise<T>, deps: React.DependencyList, enabled = true) {
  const [data, setData] = React.useState<T | null>(null);
  const [loading, setLoading] = React.useState(enabled);
  const [error, setError] = React.useState<string | null>(null);
  const [reloadKey, setReloadKey] = React.useState(0);
  const loaderRef = React.useRef(loader);
  const requestRef = React.useRef(0);

  // Keep the latest loader without re-running the effect on every render.
  React.useEffect(() => {
    loaderRef.current = loader;
  });

  React.useEffect(() => {
    if (!enabled) return;
    const id = ++requestRef.current;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true);
    setError(null);
    loaderRef
      .current()
      .then((result) => {
        if (requestRef.current === id) setData(result);
      })
      .catch((err) => {
        if (requestRef.current === id) {
          setError(err instanceof Error && err.message ? err.message : "Something went wrong.");
        }
      })
      .finally(() => {
        if (requestRef.current === id) setLoading(false);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, reloadKey, enabled]);

  const reload = React.useCallback(() => setReloadKey((k) => k + 1), []);
  const setDataOptimistic = setData;

  return { data, loading: enabled ? loading : false, error, reload, setData: setDataOptimistic };
}
