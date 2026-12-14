import { z } from "zod";

import { MEETING_TYPES, PLACEMENT_NOTE_KINDS, PLACEMENT_STATUSES } from "@/lib/constants/enums";
import {
  filterDate,
  filterEnum,
  listQuerySchema,
  noteInputSchema,
  objectIdText,
  sortParam,
} from "@/lib/validations/common";

const MAX_REASON_LENGTH = 1000;

export const listPlacementsQuerySchema = listQuerySchema.extend({
  status: filterEnum(PLACEMENT_STATUSES),
  vacancyId: objectIdText.optional().catch(undefined),
  /** Matched on or after, and on or before, these days (Pakistan time). */
  from: filterDate,
  to: filterDate,
  sort: sortParam(["candidateName", "status", "createdAt", "updatedAt"], "-updatedAt"),
});

/** Matches a registered job seeker (by their reference number) with a vacancy. */
export const placementCreateSchema = z.object({
  referenceNumber: z
    .string()
    .trim()
    .toUpperCase()
    .min(1, "Enter the job seeker's reference number")
    .max(100),
  vacancyId: objectIdText,
});

export const placementStatusChangeSchema = z
  .object({
    status: z.enum(PLACEMENT_STATUSES, { error: "Choose a status" }),
    reason: z
      .string()
      .trim()
      .min(1, "Give a reason")
      .max(MAX_REASON_LENGTH, "Keep the reason under 1,000 characters"),
    /** Only when scheduling an interview: its time in Pakistan time, and its type. */
    interviewAt: z
      .union([z.literal(""), z.iso.datetime({ local: true, error: "Choose a date and time" })])
      .optional(),
    interviewType: z.union([z.literal(""), z.enum(MEETING_TYPES)]).optional(),
  })
  .refine((value) => value.status !== "INTERVIEW_SCHEDULED" || Boolean(value.interviewAt), {
    path: ["interviewAt"],
    error: "Choose the interview's date and time",
  })
  .refine((value) => value.status !== "INTERVIEW_SCHEDULED" || Boolean(value.interviewType), {
    path: ["interviewType"],
    error: "Choose the interview type",
  });

/** A note: internal, the employer's feedback, or the Director's placement recommendation. */
export const placementNoteSchema = noteInputSchema.extend({
  kind: z.enum(PLACEMENT_NOTE_KINDS).default("NOTE"),
});

export type ListPlacementsQuery = z.infer<typeof listPlacementsQuerySchema>;
export type PlacementCreateInput = z.infer<typeof placementCreateSchema>;
export type PlacementStatusChangeInput = z.infer<typeof placementStatusChangeSchema>;
export type PlacementStatusChangeFormValues = z.input<typeof placementStatusChangeSchema>;
export type PlacementNoteInput = z.infer<typeof placementNoteSchema>;
export type PlacementNoteFormValues = z.input<typeof placementNoteSchema>;
