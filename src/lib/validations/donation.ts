import { z } from "zod";

import { MAX_DONATION_AMOUNT, MIN_DONATION_AMOUNT } from "@/lib/constants/donations";
import { DONATION_CURRENCIES, DONATION_PURPOSES, DONATION_STATUSES } from "@/lib/constants/enums";
import {
  emailText,
  filterEnum,
  listQuerySchema,
  nameText,
  sortParam,
  spamProtectionShape,
} from "@/lib/validations/common";

const amountText = z.coerce
  .number({ error: "Enter the amount you would like to give" })
  .int("Use a whole amount, without decimals")
  .min(MIN_DONATION_AMOUNT, `The smallest donation is ${String(MIN_DONATION_AMOUNT)}`)
  .max(MAX_DONATION_AMOUNT, "For a donation this large, please contact us");

/** The public donation form. The amount is in whole units of the chosen currency. */
export const donationSchema = z.object({
  currency: z.enum(DONATION_CURRENCIES, "Choose a currency"),
  amount: amountText,
  purpose: z.enum(DONATION_PURPOSES, "Choose what your donation supports"),
  name: nameText("Name"),
  email: emailText,
  ...spamProtectionShape,
});

export type DonationInput = z.infer<typeof donationSchema>;
export type DonationFormValues = z.input<typeof donationSchema>;

/**
 * What the footer and other links may put in the donate page's address (`?amount=…&currency=…`) to
 * fill the form in. A bad value is dropped, never an error.
 */
export const donationPrefillSchema = z.object({
  currency: z.enum(DONATION_CURRENCIES).optional().catch(undefined),
  amount: amountText.optional().catch(undefined),
  purpose: z.enum(DONATION_PURPOSES).optional().catch(undefined),
});

export type DonationPrefill = z.infer<typeof donationPrefillSchema>;

/** The donor's way back from the gateway: `?reference=OEDF-DON-…`. */
export const donationReturnSchema = z.object({
  reference: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^OEDF-DON-\d{4}-\d{6,}$/)
    .optional()
    .catch(undefined),
});

/** The portal's donation list: newest first; search matches name, email or reference. */
export const listDonationsQuerySchema = listQuerySchema.extend({
  status: filterEnum(DONATION_STATUSES),
  purpose: filterEnum(DONATION_PURPOSES),
  currency: filterEnum(DONATION_CURRENCIES),
  sort: sortParam(["createdAt"], "-createdAt"),
});

export type ListDonationsQuery = z.infer<typeof listDonationsQuerySchema>;
