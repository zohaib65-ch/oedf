import { z } from "zod";

import { AWARD_PERIODS, AWARD_STATUSES } from "@/lib/constants/enums";
import {
  filterDate,
  filterEnum,
  isoDateText,
  listQuerySchema,
  sortParam,
} from "@/lib/validations/common";

const MAX_REASON_LENGTH = 1000;
// A ceiling against typing mistakes: no single payment period should come near ten million rupees.
const MAX_AWARD_PKR = 10_000_000;

/** A day that may be left empty (""), which means "not set". */
const optionalDateText = z.union([z.literal(""), isoDateText]).optional();

const awardFields = {
  amountPkr: z.coerce
    .number({ error: "Enter the amount in rupees" })
    .int("Use whole rupees")
    .positive("Enter an amount above zero")
    .max(MAX_AWARD_PKR, "This amount is too large"),
  period: z.enum(AWARD_PERIODS, { error: "Choose a period" }),
  startDate: isoDateText,
  renewalDate: optionalDateText,
};

const renewalAfterStart = (value: { startDate: string; renewalDate?: string | undefined }) =>
  !value.renewalDate || value.renewalDate > value.startDate;
const RENEWAL_RULE = {
  path: ["renewalDate"],
  error: "The renewal date must be after the start date",
};

/** The terms recorded when a scholarship is approved: its award starts as Active. */
export const awardTermsSchema = z.object(awardFields).refine(renewalAfterStart, RENEWAL_RULE);

const AWARD_SORT_FIELDS = ["studentName", "amountPkr", "startDate", "renewalDate"] as const;

export const listAwardsQuerySchema = listQuerySchema.extend({
  status: filterEnum(AWARD_STATUSES),
  /** Awards whose renewal falls on or before this day. */
  renewalBefore: filterDate,
  sort: sortParam(AWARD_SORT_FIELDS, "renewalDate"),
});

/** Every editable field of an award, as the edit form sends them. */
export const awardFormSchema = z
  .object({ ...awardFields, status: z.enum(AWARD_STATUSES, { error: "Choose a status" }) })
  .refine(renewalAfterStart, RENEWAL_RULE);

/** Deleting an award ends the scholarship: the reason is emailed to the student. */
export const awardDeleteSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(1, "Give a reason")
    .max(MAX_REASON_LENGTH, "Keep the reason under 1,000 characters"),
});

export type ListAwardsQuery = z.infer<typeof listAwardsQuerySchema>;
export type AwardFormInput = z.infer<typeof awardFormSchema>;
export type AwardFormValues = z.input<typeof awardFormSchema>;
export type AwardDeleteInput = z.infer<typeof awardDeleteSchema>;
