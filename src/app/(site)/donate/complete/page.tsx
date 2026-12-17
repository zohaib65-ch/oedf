import { CheckCircle2Icon, ClockIcon, XCircleIcon } from "lucide-react";
import type { Metadata } from "next";

import { Container } from "@/components/shared/container";
import { CtaButton } from "@/components/shared/cta-button";
import { PageHero } from "@/components/shared/page-hero";
import { Section } from "@/components/shared/section";
import { DONATE_PATH, DONATION_COMPLETE_PATH } from "@/lib/constants/site";
import { pageMetadata } from "@/lib/seo";
import { donationReturnSchema } from "@/lib/validations/donation";
import { getDonationStatus, syncPaymentStatus } from "@/server/services/donation.service";

export const metadata: Metadata = {
  ...pageMetadata({
    title: "Your donation",
    description: "Where your donation stands after payment.",
    path: DONATION_COMPLETE_PATH,
  }),
  // A page per donation, with nothing in it for a search to find.
  robots: { index: false },
};

const OUTCOMES = {
  PAID: {
    icon: CheckCircle2Icon,
    title: "Thank you for your donation",
    text: "Your payment is confirmed. We have emailed you a receipt.",
  },
  PENDING: {
    icon: ClockIcon,
    title: "We are confirming your payment",
    text: "This usually takes a moment. Your receipt arrives by email once the payment is confirmed. Refresh this page to check again.",
  },
  FAILED: {
    icon: XCircleIcon,
    title: "The payment did not go through",
    text: "No donation was taken. You can try again, or use another card.",
  },
  CANCELLED: {
    icon: XCircleIcon,
    title: "The payment was cancelled",
    text: "No donation was taken. You can start again whenever you like.",
  },
} as const;

/**
 * Where the payment gateway sends the donor back. The status is first read from N-Genius itself,
 * then shown from our records: never what the return address claims.
 */
export default async function DonationCompletePage({
  searchParams,
}: PageProps<"/donate/complete">) {
  const { reference } = donationReturnSchema.parse(await searchParams);
  if (reference) {
    await syncPaymentStatus(reference);
  }
  const donation = reference ? await getDonationStatus(reference) : null;
  const outcome = donation ? OUTCOMES[donation.status] : null;

  return (
    <>
      <PageHero eyebrow="Donate" title="Your donation" />
      <Section tone="warm">
        <Container className="max-w-2xl">
          <div
            role="status"
            className="rounded-xl border border-border bg-white p-8 text-center shadow-card"
          >
            {donation && outcome ? (
              <>
                <outcome.icon className="mx-auto size-12 text-gold-text" aria-hidden="true" />
                <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-foreground">
                  {outcome.title}
                </h2>
                <p className="mt-3 text-lg text-muted-foreground">{outcome.text}</p>
                <p className="mt-4 text-sm text-muted-foreground">
                  Donation reference:{" "}
                  <strong className="text-foreground">{donation.reference}</strong>
                </p>
                <div className="mt-8 flex flex-wrap justify-center gap-4">
                  {donation.status === "PENDING" ? (
                    <CtaButton href={`${DONATION_COMPLETE_PATH}?reference=${donation.reference}`}>
                      Check again
                    </CtaButton>
                  ) : null}
                  {donation.status === "FAILED" || donation.status === "CANCELLED" ? (
                    <CtaButton href={DONATE_PATH}>Try again</CtaButton>
                  ) : null}
                  <CtaButton href="/" variant="light">
                    Back to the home page
                  </CtaButton>
                </div>
              </>
            ) : (
              <>
                <h2 className="text-2xl font-extrabold tracking-tight text-foreground">
                  We could not find this donation
                </h2>
                <p className="mt-3 text-lg text-muted-foreground">
                  If you made a payment, your receipt arrives by email. Contact us if it does not.
                </p>
                <div className="mt-8 flex flex-wrap justify-center gap-4">
                  <CtaButton href={DONATE_PATH}>Make a donation</CtaButton>
                  <CtaButton href="/contact" variant="light">
                    Contact us
                  </CtaButton>
                </div>
              </>
            )}
          </div>
        </Container>
      </Section>
    </>
  );
}
