import { betterAuth } from "better-auth";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { jwt } from "better-auth/plugins";
import {
  addOAuthServerContext,
  createAuthMiddleware,
  getOAuthState,
} from "better-auth/api";
import { MongoClient } from "mongodb";

const mongoUri =
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/KrishiHaatdb";
const client = new MongoClient(mongoUri);
const db = client.db();

const authBaseUrl = (
  process.env.BETTER_AUTH_URL ||
  process.env.NEXT_PUBLIC_APP_URL ||
  "http://localhost:3000"
).replace(/\/+$/, "");

const googleConfigured = Boolean(
  process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
);

const trustedOrigins = [
  authBaseUrl,
  process.env.NEXT_PUBLIC_APP_URL,
  "http://localhost:3000",
].filter((origin): origin is string => Boolean(origin));

export const auth = betterAuth({
  baseURL: authBaseUrl,
  secret: process.env.BETTER_AUTH_SECRET,
  trustedOrigins,
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 6,
  },
  socialProviders: googleConfigured
    ? {
        google: {
          clientId: process.env.GOOGLE_CLIENT_ID as string,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
        },
      }
    : {},
  // transaction: false so BetterAuth also works on a standalone MongoDB
  // (the local demo database is a single-node instance without a replica set).
  database: mongodbAdapter(db, { client, transaction: false }),
  user: {
    // Use the same `users` collection as the Express API (one of the 5 core collections).
    modelName: "users",
    additionalFields: {
      role: {
        type: "string",
        required: false,
        defaultValue: "user",
        input: true,
      },
      phone: {
        type: "string",
        required: false,
        defaultValue: "",
        input: true,
      },
      district: {
        type: "string",
        required: false,
        defaultValue: "",
        input: true,
      },
      address: {
        type: "string",
        required: false,
        defaultValue: "",
        input: true,
      },
      farmName: {
        type: "string",
        required: false,
        defaultValue: "",
        input: true,
      },
      isVerified: {
        type: "boolean",
        required: false,
        defaultValue: false,
        input: false,
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          const record = user as Record<string, unknown>;
          let requestedRole = record.role;

          // OAuth (Google) sign-ups do not send the `role` field. The register
          // page passes the chosen account type as `additionalData.khSignupRole`
          // on /sign-in/social; the hook below copies it into the server-trusted
          // OAuth state so it survives the redirect to the Google callback.
          if (requestedRole !== "operator" && requestedRole !== "user") {
            try {
              const state = (await getOAuthState()) as {
                khSignupRole?: unknown;
                serverContext?: Record<string, unknown>;
              } | null;
              requestedRole =
                state?.serverContext?.khSignupRole ?? state?.khSignupRole;
            } catch {
              requestedRole = undefined;
            }
          }

          // Never allow admin self-registration; anything else falls back to buyer.
          const role = requestedRole === "operator" ? "operator" : "user";
          const farmName =
            role === "operator"
              ? String(record.farmName || "").trim()
              : "";
          return {
            data: {
              ...user,
              role,
              farmName,
              // New operators always start unverified; admins verify them later.
              isVerified: false,
            },
          };
        },
      },
    },
  },
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      // Remember the account type chosen on the register page for Google
      // sign-ups. Only brand-new users are affected and admin is never allowed.
      if (
        ctx.path === "/sign-in/social" &&
        ctx.body &&
        typeof ctx.body === "object"
      ) {
        const body = ctx.body as {
          provider?: unknown;
          additionalData?: Record<string, unknown>;
        };
        if (body.provider === "google") {
          await addOAuthServerContext({
            khSignupRole:
              body.additionalData?.khSignupRole === "operator"
                ? "operator"
                : "user",
          });
        }
      }

      // Users may update their profile (name, photo, phone, district,
      // address, farmName) but can never promote themselves or mark
      // themselves verified through /update-user. Those fields are managed
      // only by the Admin API (Express) and the sign-up create hook.
      if (ctx.path === "/update-user" && ctx.body && typeof ctx.body === "object") {
        const body = ctx.body as Record<string, unknown>;
        delete body.role;
        delete body.isVerified;
      }
    }),
  },
  plugins: [
    jwt({
      jwt: {
        issuer: authBaseUrl,
        audience: authBaseUrl,
        expirationTime: "7d",
      },
      definePayload: ({ user }: { user: Record<string, unknown> }) => ({
        id: user.id,
        email: user.email,
        name: user.name,
        role: (user.role as string | undefined) || "user",
      }),
    }),
  ],
});
