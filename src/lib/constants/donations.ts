import type { DONATION_CURRENCIES } from "@/lib/constants/enums";

type DonationCurrency = (typeof DONATION_CURRENCIES)[number];

/** The smallest and largest single donation, in whole units of the currency (open-questions G3). */
export const MIN_DONATION_AMOUNT = 10;
export const MAX_DONATION_AMOUNT = 100_000;

/** The amounts offered as one-tap choices on the donation form and in the footer. */
export const DONATION_PRESETS = {
  AED: [100, 250, 500, 1000],
  USD: [25, 50, 100, 250],
} as const satisfies Record<DonationCurrency, readonly number[]>;
