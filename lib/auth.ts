import { betterAuth } from "better-auth";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { jwt } from "better-auth/plugins";
import { createAuthMiddleware } from "better-auth/api";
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
          const requestedRole = (user as Record<string, unknown>).role;
          // Never allow admin self-registration; anything else falls back to buyer.
          const role = requestedRole === "operator" ? "operator" : "user";
          const farmName =
            role === "operator"
              ? String((user as Record<string, unknown>).farmName || "").trim()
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
