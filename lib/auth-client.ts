"use client";

import { createAuthClient } from "better-auth/react";
import {
  inferAdditionalFields,
  jwtClient,
} from "better-auth/client/plugins";
import type { auth } from "@/lib/auth";

export const authClient = createAuthClient({
  baseURL:
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.BETTER_AUTH_URL ||
    "http://localhost:3000",
  plugins: [jwtClient(), inferAdditionalFields<typeof auth>()],
});

export const { signIn, signUp, signOut, useSession, getSession } = authClient;

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  role?: "user" | "operator" | "admin";
  phone?: string;
  district?: string;
  address?: string;
  farmName?: string;
  isVerified?: boolean;
  createdAt?: string | Date;
};
