import { z } from "zod";

import { RESOURCE_TYPES } from "@/lib/constants/uploads";

// Zod otherwise probes `new Function` to speed up parsing, which the Content-Security-Policy
// blocks (no 'unsafe-eval') and browsers report as a CSP issue. Every schema imports this file.
z.config({ jitless: true });

const MAX_NAME_LENGTH = 100;
const MAX_LINE_LENGTH = 200;
const MAX_TEXT_LENGTH = 2000;
const CNIC_DIGITS = 13;
const MIN_PHONE_DIGITS = 7;
const MAX_PHONE_DIGITS = 15;

/** Trimmed text of a sensible length. */
export const shortText = (label: string, max = MAX_LINE_LENGTH) =>
  z.string().trim().min(1, `${label} is required`).max(max, `${label} is too long`);

export const nameText = (label: string) => shortText(label, MAX_NAME_LENGTH);

export const longText = (label: string) =>
  z.string().trim().min(1, `${label} is required`).max(MAX_TEXT_LENGTH, `${label} is too long`);

export const emailText = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("Enter a valid email address"));

/** An email address, or empty when none is given. */
export const optionalEmail = z.union([z.literal(""), emailText]);

/** A phone number: digits with an optional leading plus, spaces and dashes. */
export const phoneText = z
  .string()
  .trim()
  .regex(/^\+?[0-9\s-]+$/, "Enter a valid phone number")
  .refine((value) => {
    const digits = value.replaceAll(/\D/g, "").length;
    return digits >= MIN_PHONE_DIGITS && digits <= MAX_PHONE_DIGITS;
  }, "Enter a valid phone number");

/**
 * A Pakistani mobile number: 03XX XXXXXXX, or with the country code (+92, 0092 or 92) instead of
 * the first 0. Spaces and dashes are allowed. Saved in the international form, +923XXXXXXXXX.
 */
export const pakistanMobileText = z
  .string()
  .trim()
  .transform((value) => value.replaceAll(/[\s-]/g, ""))
  .pipe(
    z
      .string()
      .regex(/^(?:\+92|0092|92|0)3\d{9}$/, "Enter a Pakistani mobile number, like 0300 1234567"),
  )
  .transform((value) => `+92${value.slice(-10)}`);

const INTERNATIONAL_MOBILE = /^(?:\+|00)[1-9]\d{6,14}$/;

/**
 * A mobile number from any country: a Pakistani one in any form `pakistanMobileText` takes, or
 * another country's with its code (+44 7911 123456 or 0044 …). Saved as + and the digits.
 */
export const internationalMobileText = z
  .string()
  .trim()
  .transform((value) => value.replaceAll(/[\s-]/g, ""))
  .pipe(
    z
      .string()
      .refine(
        (value) => pakistanMobileText.safeParse(value).success || INTERNATIONAL_MOBILE.test(value),
        "Enter a mobile number, like 0300 1234567, or with its country code, like +44 7911 123456",
      ),
  )
  .transform((value) => {
    const pakistani = pakistanMobileText.safeParse(value);
    return pakistani.success ? pakistani.data : `+${value.replace(/^(?:\+|00)/, "")}`;
  });

/** A position from the browser's GPS. */
export const locationSchema = z.object(
  {
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
    accuracyMeters: z.number().min(0),
  },
  "Share your location",
);

export type LocationValue = z.infer<typeof locationSchema>;

/** A CNIC or B-Form number: 13 digits, with or without dashes. Stored without dashes. */
export const cnicText = z
  .string()
  .trim()
  .regex(/^\d{5}-?\d{7}-?\d$/, "Enter the 13 digits of the CNIC or B-Form number")
  .transform((value) => value.replaceAll("-", ""))
  .refine((value) => value.length === CNIC_DIGITS);

/** A date typed as YYYY-MM-DD, which is what a date input gives. */
export const isoDateText = z.iso.date("Enter a valid date");

/** A file that was uploaded to Cloudinary and is waiting to be confirmed by the server. */
export const uploadedFileSchema = z.object(
  {
    publicId: z.string().min(1).max(300),
    resourceType: z.enum(RESOURCE_TYPES),
    originalName: z.string().trim().min(1).max(255),
  },
  "Upload this file",
);

export type UploadedFile = z.infer<typeof uploadedFileSchema>;

/** A file that may be left out. A removed one arrives as `null` and means "no file". */
export const optionalUploadSchema = uploadedFileSchema
  .nullish()
  .transform((file) => file ?? undefined);

/** The honeypot every public form carries. Real visitors never see it, so a filled one means a bot. */
export const spamProtectionShape = {
  faxNumber: z.string().max(200).optional(),
};

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;
const MAX_QUERY_LENGTH = 100;

/** A 24-character hexadecimal ID, as MongoDB and Better Auth store them. */
export const objectIdText = z.string().regex(/^[0-9a-f]{24}$/, "Choose a valid option");

const MAX_PAGE = 10_000;

/**
 * The paging and search every portal list accepts: `page`, `pageSize` (at most 100) and `q`. A bad
 * value falls back to the default instead of failing, so an edited or old link still opens.
 */
export const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(MAX_PAGE).catch(1),
  pageSize: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).catch(DEFAULT_PAGE_SIZE),
  q: z
    .string()
    .trim()
    .max(MAX_QUERY_LENGTH)
    .transform((value) => value || undefined)
    .optional()
    .catch(undefined),
});

/** The "All" choice of a filter select. It means no filter and never reaches a query. */
export const ALL_FILTER_VALUE = "ALL";

/** A filter picked from a fixed list. "All", an empty value or an unknown value mean no filter. */
export const filterEnum = <const T extends readonly [string, ...string[]]>(values: T) =>
  z
    .preprocess(
      (value) => (value === ALL_FILTER_VALUE || value === "" ? undefined : value),
      z.enum(values).optional(),
    )
    .catch(undefined);

/** A day typed in a date filter (YYYY-MM-DD). Anything else means no filter. */
export const filterDate = z.iso.date().optional().catch(undefined);

/** `field` sorts ascending, `-field` descending. */
export type SortValue<T extends string> = T | `-${T}`;

/**
 * The `sort` parameter of a list: one of the given fields, optionally with a leading minus for
 * newest or largest first. Anything else falls back to the list's default order.
 */
export function sortParam<const T extends string>(fields: readonly T[], fallback: SortValue<T>) {
  const allowed = new Set<string>(fields.flatMap((field) => [field, `-${field}`]));
  return z
    .unknown()
    .optional()
    .transform((value): SortValue<T> =>
      typeof value === "string" && allowed.has(value) ? (value as SortValue<T>) : fallback,
    );
}

/** Splits a sort value into its field and direction. */
export function parseSort<T extends string>(
  sort: SortValue<T>,
): { field: T; direction: "asc" | "desc" } {
  return sort.startsWith("-")
    ? { field: sort.slice(1) as T, direction: "desc" }
    : { field: sort as T, direction: "asc" };
}

const MAX_NOTE_LENGTH = 2000;

/** An internal note or progress update on any record's timeline. */
export const noteInputSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, "Write a note")
    .max(MAX_NOTE_LENGTH, "Keep the note under 2,000 characters"),
});

const MAX_ALT_LENGTH = 200;

/** An optional image and its description, for forms that have one. */
export const imageShape = {
  image: optionalUploadSchema,
  imageAlt: z.string().trim().max(MAX_ALT_LENGTH, "Keep the description under 200 characters"),
};

/** An image needs a description for people who cannot see it. */
export function requireImageAlt(
  value: { image?: unknown; imageAlt: string },
  context: z.RefinementCtx,
): void {
  if (value.image && !value.imageAlt) {
    context.addIssue({
      code: "custom",
      path: ["imageAlt"],
      message: "Describe the image for people who cannot see it",
    });
  }
}
