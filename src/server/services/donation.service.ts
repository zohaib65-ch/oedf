import "server-only";

import { DONATION_PURPOSE_LABELS } from "@/lib/constants/labels";
import { DONATION_COMPLETE_PATH } from "@/lib/constants/site";
import { formatDate, formatMoney } from "@/lib/format";
import { absoluteUrl } from "@/lib/seo";
import { parseSort } from "@/lib/validations/common";
import type { DonationInput, ListDonationsQuery } from "@/lib/validations/donation";
import { withTransaction } from "@/server/db/transaction";
import { sendEmail } from "@/server/email/send-email";
import { DonationReceiptEmail } from "@/server/email/templates/donation-receipt-email";
import { DonationReceivedEmail } from "@/server/email/templates/donation-received-email";
import { AppError } from "@/server/http/errors";
import { logger } from "@/server/lib/logger";
import {
  createPaymentOrder,
  getPaymentResult,
  isPaymentGatewayReady,
} from "@/server/payments/ngenius";
import { nextSequence } from "@/server/repositories/counter.repository";
import {
  createDonation,
  findDonationByReference,
  findGatewayOrderId,
  listDonations,
  setGatewayOrderId,
  sumPaidDonations,
  updateDonationStatus,
  type DonationRecord,
} from "@/server/repositories/donation.repository";
import { findPublicSiteSettings } from "@/server/repositories/site-settings.repository";

const SEQUENCE_DIGITS = 6;

/** Whether the donate page takes donations: true once the payment gateway is configured. */
export function areDonationsOpen(): boolean {
  return isPaymentGatewayReady();
}

/**
 * Saves the donation as Pending with a new reference (OEDF-DON-2026-000001), then asks the gateway
 * for a payment order. Returns the gateway page the donor pays on. When the gateway cannot be
 * reached, the donation is marked Failed and the donor is asked to try again.
 */
export async function startDonation(
  input: DonationInput,
): Promise<{ reference: string; paymentUrl: string }> {
  if (!areDonationsOpen()) {
    throw new AppError(
      "SERVICE_UNAVAILABLE",
      "Online donations are not open yet. Please contact us to give.",
    );
  }
  const year = String(new Date().getUTCFullYear());
  const reference = await withTransaction(async (session) => {
    const sequence = await nextSequence(`DON-${year}`, session);
    const next = `OEDF-DON-${year}-${String(sequence).padStart(SEQUENCE_DIGITS, "0")}`;
    await createDonation(
      {
        reference: next,
        name: input.name,
        email: input.email,
        purpose: input.purpose,
        amount: input.amount,
        currency: input.currency,
      },
      session,
    );
    return next;
  });

  try {
    const order = await createPaymentOrder({
      reference,
      amount: input.amount,
      currency: input.currency,
      donorName: input.name,
      donorEmail: input.email,
      returnUrl: absoluteUrl(`${DONATION_COMPLETE_PATH}?reference=${reference}`),
    });
    await setGatewayOrderId(reference, order.orderId);
    return { reference, paymentUrl: order.paymentUrl };
  } catch (error: unknown) {
    logger.error({ err: error, reference }, "Could not create a payment order");
    await updateDonationStatus(reference, ["PENDING"], "FAILED", null);
    throw new AppError(
      "SERVICE_UNAVAILABLE",
      "We could not start the payment. Please try again in a few minutes.",
    );
  }
}

/** Thanks the donor with a receipt and tells the foundation's general address. */
async function sendDonationEmails(donation: DonationRecord, paidAt: Date): Promise<void> {
  const amount = formatMoney(donation.amount, donation.currency);
  const purposeLabel = DONATION_PURPOSE_LABELS[donation.purpose];
  await sendEmail({
    to: donation.email,
    subject: `Thank you for your donation (${donation.reference})`,
    template: DonationReceiptEmail({
      donorName: donation.name,
      reference: donation.reference,
      amount,
      purposeLabel,
      paidOn: formatDate(paidAt),
    }),
  });
  const recipient = (await findPublicSiteSettings())?.contact.email ?? "";
  if (recipient) {
    await sendEmail({
      to: recipient,
      subject: `New donation (${donation.reference})`,
      template: DonationReceivedEmail({
        reference: donation.reference,
        donorName: donation.name,
        amount,
        purposeLabel,
      }),
    });
  }
}

/**
 * Brings a donation's status up to date by asking N-Genius for its order. Nothing the browser or a
 * webhook sends is trusted: they only say which donation to check. Paid is accepted from any other
 * status (the money arrived even if our side gave up waiting) but only for the exact amount and
 * currency; Failed and Cancelled only end a Pending donation. Checking twice changes nothing the
 * second time, so the receipt goes out once.
 */
export async function syncPaymentStatus(reference: string): Promise<void> {
  if (!isPaymentGatewayReady()) {
    return;
  }
  const donation = await findDonationByReference(reference);
  const orderId = donation ? await findGatewayOrderId(reference) : null;
  if (!donation || !orderId || donation.status === "PAID") {
    return;
  }
  let result: Awaited<ReturnType<typeof getPaymentResult>>;
  try {
    result = await getPaymentResult(orderId);
  } catch (error: unknown) {
    logger.warn({ err: error, reference }, "Could not read the payment status from the gateway");
    return;
  }
  if (!result.outcome || (result.reference && result.reference !== donation.reference)) {
    return;
  }
  if (result.outcome !== "PAID") {
    await updateDonationStatus(donation.reference, ["PENDING"], result.outcome, null);
    return;
  }
  if (result.amount !== donation.amount || result.currency !== donation.currency) {
    // The amounts stay out of the log; staff compare them in the gateway's own portal.
    logger.error(
      { reference: donation.reference },
      "Paid amount or currency does not match the donation; left unchanged",
    );
    return;
  }
  const paidAt = new Date();
  if (
    await updateDonationStatus(
      donation.reference,
      ["PENDING", "FAILED", "CANCELLED"],
      "PAID",
      paidAt,
    )
  ) {
    await sendDonationEmails(donation, paidAt);
  }
}

/** Where a donation stands, for the page the donor returns to. Only the status: no personal details. */
export async function getDonationStatus(
  reference: string,
): Promise<Pick<DonationRecord, "reference" | "status"> | null> {
  const donation = await findDonationByReference(reference);
  return donation ? { reference: donation.reference, status: donation.status } : null;
}

/** The portal's list. The caller has already checked `donations:read`. */
export async function getDonations(
  query: ListDonationsQuery,
): Promise<{ items: DonationRecord[]; total: number }> {
  return listDonations({
    q: query.q,
    status: query.status,
    purpose: query.purpose,
    currency: query.currency,
    sort: parseSort(query.sort),
    page: query.page,
    pageSize: query.pageSize,
  });
}

/** Paid donations added up per currency. */
export async function getPaidTotals(): ReturnType<typeof sumPaidDonations> {
  return sumPaidDonations();
}
