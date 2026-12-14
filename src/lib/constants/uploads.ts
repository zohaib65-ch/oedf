import type { FILE_PURPOSES } from "@/lib/constants/enums";

/** Files a visitor may upload: answers to a public form, and a candidate's CV. */
const PUBLIC_UPLOAD_PURPOSES = [
  "SUBMISSION_FILE",
  "CV",
] as const satisfies readonly (typeof FILE_PURPOSES)[number][];

/**
 * Files staff upload from the portal: public images, private agreement documents and publication
 * PDFs (private on Cloudinary; visitors download a published one through a short-lived link).
 */
export const STAFF_UPLOAD_PURPOSES = [
  "IMAGE",
  "AGREEMENT",
  "PUBLICATION_PDF",
] as const satisfies readonly (typeof FILE_PURPOSES)[number][];

export const UPLOAD_PURPOSES = [...PUBLIC_UPLOAD_PURPOSES, ...STAFF_UPLOAD_PURPOSES] as const;

export type UploadPurpose = (typeof UPLOAD_PURPOSES)[number];

/**
 * How Cloudinary serves a file: `authenticated` only through a signed, expiring link (personal
 * documents and agreements), `upload` openly (images shown on the public site).
 */
export type DeliveryType = "authenticated" | "upload";

const BYTES_PER_MB = 1024 * 1024;

/**
 * The files an applicant sends from the status page while documents are required. They are kept on
 * the submission under this key, apart from the form's own upload fields.
 */
export const REQUESTED_DOCUMENTS_FIELD_KEY = "requestedDocuments";
export const MAX_REQUESTED_DOCUMENTS = 10;

/** The size limit of every upload except form files, whose limit is set in Settings. */
export const MAX_UPLOAD_BYTES = 5 * BYTES_PER_MB;

/**
 * The form-file limits in Settings, at most 20 MB each: one for most form files (5 MB until the
 * Super Admin changes it) and one for research manuscripts and books (10 MB until changed).
 */
export const DEFAULT_FORM_UPLOAD_MB = 5;
export const DEFAULT_RESEARCH_UPLOAD_MB = 10;
export const MAX_FORM_UPLOAD_MB = 20;

/** Which Settings limit a form's upload field uses. */
export type UploadSizeLimit = "form" | "research";

/** Both form-file limits, in bytes. */
export type UploadLimits = Record<UploadSizeLimit, number>;

export function megabytesToBytes(megabytes: number): number {
  return megabytes * BYTES_PER_MB;
}

/** "5 MB", for messages about a size limit. */
export function formatMegabytes(bytes: number): string {
  return `${String(Math.round((bytes / BYTES_PER_MB) * 10) / 10)} MB`;
}

/** The formats, folder and delivery for each purpose. Checked before signing and again after the upload. */
export const UPLOAD_RULES = {
  // Each form's files go in their own folder, `submissions/<form key>/`. A field narrows the formats.
  SUBMISSION_FILE: {
    formats: ["pdf", "jpg", "jpeg", "png", "doc", "docx"],
    label: "PDF, JPG, PNG, DOC or DOCX",
    folder: "submissions",
    deliveryType: "authenticated",
  },
  CV: {
    formats: ["pdf", "docx"],
    label: "PDF or DOCX",
    folder: "cv",
    deliveryType: "authenticated",
  },
  IMAGE: {
    formats: ["jpg", "jpeg", "png", "webp"],
    label: "JPG, PNG or WebP",
    folder: "images",
    deliveryType: "upload",
  },
  AGREEMENT: {
    formats: ["pdf"],
    label: "PDF",
    folder: "agreements",
    deliveryType: "authenticated",
  },
  PUBLICATION_PDF: {
    formats: ["pdf"],
    label: "PDF",
    folder: "publications",
    deliveryType: "authenticated",
  },
} as const satisfies Record<
  UploadPurpose,
  { formats: readonly string[]; label: string; folder: string; deliveryType: DeliveryType }
>;

export const RESOURCE_TYPES = ["image", "raw"] as const;

export type UploadResourceType = (typeof RESOURCE_TYPES)[number];

const RAW_FORMATS: ReadonlySet<string> = new Set(["doc", "docx"]);

/** Cloudinary stores a Word file as a raw file and PDFs and pictures as images. */
export function getResourceType(format: string): UploadResourceType {
  return RAW_FORMATS.has(format) ? "raw" : "image";
}

/** The lower-case extension of a file name, or an empty string. */
export function getFileExtension(fileName: string): string {
  const dot = fileName.lastIndexOf(".");
  return dot === -1 ? "" : fileName.slice(dot + 1).toLowerCase();
}

export const PENDING_TAG = "pending";
export const PENDING_MAX_AGE_HOURS = 24;
