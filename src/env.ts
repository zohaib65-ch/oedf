import { z } from "zod";

// Six variables are always required (site URL, database, auth secret, Cloudinary folder, mail server
// and sender). The other two (Cloudinary connection, cron secret) are optional locally and required
// only on a real deployment, which is any build whose site URL is not localhost. Locally, uploads
// report that they are not configured. The payment gateway's variables are optional everywhere: until
// they are all set, online donations are closed. Nothing has a built-in default. See
// docs/setup-and-deployment.md.

const LOCAL_HOSTNAMES = new Set(["localhost", "127.0.0.1", "[::1]"]);
const MIN_SECRET_LENGTH = 32;

/** A variable left empty in `.env` counts as not set. */
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === "" ? undefined : value), schema.optional());

const publicEnvSchema = z.object({
  NEXT_PUBLIC_SITE_URL: z.url(),
});

const serverEnvSchema = publicEnvSchema.extend({
  NODE_ENV: z.enum(["development", "production"]).default("development"),
  MONGODB_URI: z.string().regex(/^mongodb(\+srv)?:\/\//, "Must be a MongoDB connection string"),
  BETTER_AUTH_SECRET: z.string().min(MIN_SECRET_LENGTH, "Must be at least 32 characters"),
  // The Cloudinary folder every upload goes into. Set per environment (see docs), never derived,
  // so a preview deployment cannot write into the production folder.
  CLOUDINARY_FOLDER: z
    .string()
    .regex(/^[a-z0-9][a-z0-9-]*$/, "Must be lowercase letters, digits and hyphens, e.g. oedf-dev"),
  // Cloudinary's "API environment variable": cloudinary://<api key>:<api secret>@<cloud name>.
  CLOUDINARY_URL: optional(
    z
      .string()
      .regex(
        /^cloudinary:\/\/[^:@/]+:[^:@/]+@[^:@/]+$/,
        "Must look like cloudinary://key:secret@cloud",
      ),
  ),
  SMTP_URL: z.string().regex(/^smtps?:\/\//, "Must start with smtp:// or smtps://"),
  EMAIL_FROM: z.string().min(1, "Must be a sender such as OEDF <contact@oed-foundation.org>"),
  CRON_SECRET: optional(z.string().min(MIN_SECRET_LENGTH, "Must be at least 32 characters")),
  // Network International N-Genius, the payment gateway for online donations. All optional: until
  // all three are set, the donate page says online donations are not open yet. See
  // docs/setup-and-deployment.md.
  NGENIUS_API_URL: optional(z.url().regex(/^https:\/\//, "Must start with https://")),
  NGENIUS_API_KEY: optional(z.string().min(1)),
  NGENIUS_OUTLET_REF: optional(z.string().min(1)),
  // Set to "1" by Vercel itself on every deployment; never set it anywhere else.
  VERCEL: optional(z.string()),
});

type RawServerEnv = z.infer<typeof serverEnvSchema>;

/** The variables a real deployment must set instead of relying on a development default. */
const DEPLOYMENT_ONLY = [
  "CLOUDINARY_URL",
  "CRON_SECRET",
] as const satisfies readonly (keyof RawServerEnv)[];

function isLocalSite(siteUrl: string): boolean {
  return LOCAL_HOSTNAMES.has(new URL(siteUrl).hostname);
}

/** Turns a Zod failure into a message that names the variables but never prints their values. */
function describeInvalidEnv(issues: readonly { path: PropertyKey[]; message: string }[]): string {
  const lines = issues.map((issue) => `  - ${issue.path.map(String).join(".")}: ${issue.message}`);
  return `Invalid environment variables:\n${lines.join("\n")}\nSee docs/setup-and-deployment.md.`;
}

function parseEnv<T extends z.ZodType>(schema: T, source: unknown): z.infer<T> {
  const result = schema.safeParse(source);
  if (!result.success) {
    throw new Error(describeInvalidEnv(result.error.issues));
  }
  return result.data;
}

/** Variables that are safe to ship to the browser. Next.js inlines each literal reference. */
export const publicEnv = (() => {
  const env = parseEnv(publicEnvSchema, {
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  });
  return env;
})();

function resolveServerEnv(source: unknown) {
  const env = parseEnv(serverEnvSchema, source);
  if (!isLocalSite(env.NEXT_PUBLIC_SITE_URL)) {
    const missing = DEPLOYMENT_ONLY.filter((name) => env[name] === undefined);
    if (missing.length > 0) {
      throw new Error(
        describeInvalidEnv(
          missing.map((name) => ({
            path: [name],
            message: "Required when the site URL is not localhost",
          })),
        ),
      );
    }
  }
  return {
    ...env,
    /** True when the site URL is not localhost. A local production build is not a deployment. */
    IS_DEPLOYMENT: !isLocalSite(env.NEXT_PUBLIC_SITE_URL),
    /** Undefined in development: uploads report that Cloudinary is not configured. */
    CLOUDINARY_URL: env.CLOUDINARY_URL,
    /** Undefined in development: the cleanup endpoint then refuses every call. */
    CRON_SECRET: env.CRON_SECRET,
  };
}

type ServerEnv = ReturnType<typeof resolveServerEnv>;

let cachedServerEnv: ServerEnv | undefined;

/** Validated server variables. Throws when called in the browser or when a variable is missing. */
export function getServerEnv(): ServerEnv {
  if (typeof window !== "undefined") {
    throw new Error("Server environment variables are not available in the browser.");
  }
  cachedServerEnv ??= resolveServerEnv(process.env);
  return cachedServerEnv;
}
