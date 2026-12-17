import "server-only";
import { Schema } from "mongoose";

import { DONATION_CURRENCIES, DONATION_PURPOSES, DONATION_STATUSES } from "@/lib/constants/enums";
import { defineModel } from "@/server/db/define-model";

// An online donation. Card details never reach this app: the donor pays on the gateway's own page,
// and only the result comes back. `amount` is in whole units of `currency` (not rupees: the gateway
// charges in AED or USD).
const donationSchema = new Schema(
  {
    reference: { type: String, required: true },
    name: { type: String, required: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    purpose: { type: String, enum: DONATION_PURPOSES, required: true },
    amount: { type: Number, required: true, min: 1 },
    currency: { type: String, enum: DONATION_CURRENCIES, required: true },
    status: { type: String, enum: DONATION_STATUSES, default: "PENDING" },
    /** The gateway's own ID for the payment order, once it has created one. */
    gatewayOrderId: { type: String, default: "" },
    paidAt: { type: Date, default: null },
  },
  { timestamps: true, collection: "donations" },
);

donationSchema.index({ reference: 1 }, { unique: true });
donationSchema.index({ status: 1, createdAt: -1 });
donationSchema.index({ createdAt: -1 });

export const DonationModel = defineModel("Donation", donationSchema);
