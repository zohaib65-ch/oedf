import "server-only";
import mongoose, { type ClientSession } from "mongoose";

import type {
  DONATION_CURRENCIES,
  DONATION_PURPOSES,
  DONATION_STATUSES,
} from "@/lib/constants/enums";
import { connectDb } from "@/server/db/connection";
import { DonationModel } from "@/server/db/models/donation.model";
import { escapeRegExp } from "@/server/lib/escape-regexp";

type DonationStatus = (typeof DONATION_STATUSES)[number];
type DonationPurpose = (typeof DONATION_PURPOSES)[number];
type DonationCurrency = (typeof DONATION_CURRENCIES)[number];

export interface NewDonation {
  reference: string;
  name: string;
  email: string;
  purpose: DonationPurpose;
  amount: number;
  currency: DonationCurrency;
}

export interface DonationRecord {
  id: string;
  reference: string;
  name: string;
  email: string;
  purpose: DonationPurpose;
  amount: number;
  currency: DonationCurrency;
  status: DonationStatus;
  paidAt: string | null;
  createdAt: string;
}

interface DonationRow {
  _id: mongoose.Types.ObjectId;
  reference: string;
  name: string;
  email: string;
  purpose: DonationPurpose;
  amount: number;
  currency: DonationCurrency;
  status: DonationStatus;
  paidAt: Date | null;
  createdAt: Date;
}

function toRecord(row: DonationRow): DonationRecord {
  return {
    id: row._id.toString(),
    reference: row.reference,
    name: row.name,
    email: row.email,
    purpose: row.purpose,
    amount: row.amount,
    currency: row.currency,
    status: row.status,
    paidAt: row.paidAt ? row.paidAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function createDonation(data: NewDonation, session: ClientSession): Promise<void> {
  await DonationModel.create([data], { session });
}

export async function findDonationByReference(reference: string): Promise<DonationRecord | null> {
  await connectDb();
  const row = await DonationModel.findOne({ reference }).lean<DonationRow>();
  return row ? toRecord(row) : null;
}

/** The gateway's order ID for a donation, or null when no order was created. */
export async function findGatewayOrderId(reference: string): Promise<string | null> {
  await connectDb();
  const row = await DonationModel.findOne({ reference }, { gatewayOrderId: 1 }).lean<{
    gatewayOrderId?: string | null;
  }>();
  return row?.gatewayOrderId ?? null;
}

/** Remembers the gateway's order ID while the donation is still waiting for payment. */
export async function setGatewayOrderId(reference: string, gatewayOrderId: string): Promise<void> {
  await connectDb();
  await DonationModel.updateOne({ reference, status: "PENDING" }, { $set: { gatewayOrderId } });
}

/**
 * Moves a donation to `status` only from one of `from`, in one atomic update, so a result the
 * gateway sends twice is recorded once. Returns false when the donation was not in one of them.
 */
export async function updateDonationStatus(
  reference: string,
  from: readonly DonationStatus[],
  status: DonationStatus,
  paidAt: Date | null,
): Promise<boolean> {
  await connectDb();
  const result = await DonationModel.updateOne(
    { reference, status: { $in: from } },
    { $set: { status, paidAt } },
  );
  return result.matchedCount === 1;
}

export interface DonationListOptions {
  q?: string | undefined;
  status?: DonationStatus | undefined;
  purpose?: DonationPurpose | undefined;
  currency?: DonationCurrency | undefined;
  sort: { field: "createdAt"; direction: "asc" | "desc" };
  page: number;
  pageSize: number;
}

export async function listDonations(
  options: DonationListOptions,
): Promise<{ items: DonationRecord[]; total: number }> {
  await connectDb();
  const filter: Record<string, unknown> = {};
  if (options.status) {
    filter.status = options.status;
  }
  if (options.purpose) {
    filter.purpose = options.purpose;
  }
  if (options.currency) {
    filter.currency = options.currency;
  }
  if (options.q) {
    const pattern = new RegExp(escapeRegExp(options.q), "i");
    filter.$or = mongoose.trusted([{ name: pattern }, { email: pattern }, { reference: pattern }]);
  }
  const direction = options.sort.direction === "asc" ? 1 : -1;
  const [rows, total] = await Promise.all([
    DonationModel.find(filter, { gatewayOrderId: 0 })
      .sort({ [options.sort.field]: direction, _id: -1 })
      .skip((options.page - 1) * options.pageSize)
      .limit(options.pageSize)
      .lean<DonationRow[]>(),
    DonationModel.countDocuments(filter),
  ]);
  return { total, items: rows.map(toRecord) };
}

/** The total of paid donations in each currency, for the list's summary. */
export async function sumPaidDonations(): Promise<{ currency: DonationCurrency; total: number }[]> {
  await connectDb();
  const rows = await DonationModel.aggregate<{ _id: DonationCurrency; total: number }>([
    { $match: { status: "PAID" } },
    { $group: { _id: "$currency", total: { $sum: "$amount" } } },
    { $sort: { _id: 1 } },
  ]);
  return rows.map((row) => ({ currency: row._id, total: row.total }));
}
