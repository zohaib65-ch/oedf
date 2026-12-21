import { z } from "zod";

import { MEETING_TYPES, SUBMISSION_NOTE_KINDS, SUBMISSION_STATUSES } from "@/lib/constants/enums";
import { MAX_REQUESTED_DOCUMENTS } from "@/lib/constants/uploads";
import {
  emailText,
  filterDate,
  filterEnum,
  listQuerySchema,
  noteInputSchema,
  objectIdText,
  sortParam,
  spamProtectionShape,
  uploadedFileSchema,
} from "@/lib/validations/common";
import { awardTermsSchema } from "@/lib/validations/scholarship-award";

const MAX_REASON_LENGTH = 1000;
const MAX_MESSAGE_LENGTH = 2000;
const FORM_KEY_PATTERN = /^[a-z0-9-]{1,100}$/;
const CATEGORY_PATTERN = /^[a-z0-9-]{1,100}(?::[a-z0-9-]{1,100})?$/;

/**
 * The first look at a submitted form: which form it is. The body is then checked in full by that
 * form's own schema (`buildSubmissionSchema`).
 */
export const submissionFormKeySchema = z.object({
  formKey: z.string().regex(FORM_KEY_PATTERN, "This form could not be found"),
});

const REFERENCE_PATTERN = /^OEDF-(?:(?:CEO|D[1-4])-[A-Z]{2,6}|PRE)-\d{4}-\d{6}$/;
export const REFERENCE_EXAMPLE = "OEDF-D1-STU-2026-000001";

export const statusLookupSchema = z.object({
  referenceNumber: z
    .string()
    .trim()
    .toUpperCase()
    .regex(REFERENCE_PATTERN, `Enter a reference number like ${REFERENCE_EXAMPLE}`),
  email: emailText,
  ...spamProtectionShape,
});

export type StatusLookupInput = z.infer<typeof statusLookupSchema>;

/** The files the office asked for, sent from the status page with the same reference and email. */
export const requestedDocumentsSchema = statusLookupSchema.extend({
  files: z
    .array(uploadedFileSchema)
    .min(1, "Upload at least one file")
    .max(MAX_REQUESTED_DOCUMENTS, `Upload at most ${String(MAX_REQUESTED_DOCUMENTS)} files`),
});

export type RequestedDocumentsInput = z.infer<typeof requestedDocumentsSchema>;

/**
 * The one answer to an appeal's reference check that fails, whether the number does not exist or
 * the mobile number does not match, so the check reveals nothing (the client's own words).
 */
export const REFERENCE_CHECK_FAILED =
  "Invalid or unverified Application Reference Number. Please enter the correct reference number.";

/** An appeal's reference check, before the appeal is sent: the form, its option and the two answers. */
export const referenceCheckSchema = z.object({
  formKey: z.string().regex(FORM_KEY_PATTERN, "This form could not be found"),
  choice: z.string().max(100).optional(),
  referenceNumber: z.string().trim().max(100),
  phone: z.string().trim().max(30),
  ...spamProtectionShape,
});

export type ReferenceCheckInput = z.infer<typeof referenceCheckSchema>;

const SUBMISSION_SORT_FIELDS = ["referenceNumber", "name", "status", "createdAt"] as const;

export const listSubmissionsQuerySchema = listQuerySchema.extend({
  /** A form's key, or `formKey:choice` for one option of a unified form. */
  category: z.string().regex(CATEGORY_PATTERN).optional().catch(undefined),
  /** Archived submissions are left out unless this asks for them. */
  status: filterEnum(SUBMISSION_STATUSES),
  /** Only for Super Admin and the CEO Office, who see every office. */
  office: objectIdText.optional().catch(undefined),
  from: filterDate,
  to: filterDate,
  sort: sortParam(SUBMISSION_SORT_FIELDS, "-createdAt"),
});

export type ListSubmissionsQuery = z.infer<typeof listSubmissionsQuerySchema>;

export const submissionStatusChangeSchema = z
  .object({
    status: z.enum(SUBMISSION_STATUSES),
    reason: z
      .string()
      .trim()
      .min(1, "Give a reason")
      .max(MAX_REASON_LENGTH, "Keep the reason under 1,000 characters"),
    /** Only when asking for documents: what is missing, emailed to the applicant. */
    message: z
      .string()
      .trim()
      .max(MAX_MESSAGE_LENGTH, "Keep the message under 2,000 characters")
      .optional(),
    /** Only when approving a meeting request: the agreed time in Pakistan time, and the type. */
    meetingAt: z
      .union([z.literal(""), z.iso.datetime({ local: true, error: "Choose a date and time" })])
      .optional(),
    meetingType: z.union([z.literal(""), z.enum(MEETING_TYPES)]).optional(),
    /** Only when approving a scholarship: the terms of its award. */
    award: awardTermsSchema.optional(),
  })
  .refine((value) => value.status !== "DOCUMENTS_REQUIRED" || Boolean(value.message), {
    path: ["message"],
    error: "Write what is missing",
  });

/** A note on a submission; a research submission's note may record an academic or editorial review. */
export const submissionNoteSchema = noteInputSchema.extend({
  kind: z.enum(SUBMISSION_NOTE_KINDS).default("NOTE"),
});

export type SubmissionNoteInput = z.infer<typeof submissionNoteSchema>;
export type SubmissionNoteFormValues = z.input<typeof submissionNoteSchema>;

export type SubmissionStatusChangeInput = z.infer<typeof submissionStatusChangeSchema>;
export type SubmissionStatusChangeFormValues = z.input<typeof submissionStatusChangeSchema>;
