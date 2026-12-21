import { HandHeartIcon, LockIcon, ReceiptTextIcon } from "lucide-react";
import type { Metadata } from "next";

import { Container } from "@/components/shared/container";
import { CtaButton } from "@/components/shared/cta-button";
import { PageHero } from "@/components/shared/page-hero";
import { Section } from "@/components/shared/section";
import { DonationAccounts } from "@/features/donate/donation-accounts";
import { DonationForm } from "@/features/donate/donation-form";
import { DONATE_PATH } from "@/lib/constants/site";
import { pageMetadata } from "@/lib/seo";
import { donationPrefillSchema } from "@/lib/validations/donation";
import { areDonationsOpen } from "@/server/services/donation.service";

export const metadata: Metadata = pageMetadata({
  title: "Donate",
  description:
    "Support Omar Education Development Foundation's scholarships, training and research with an online donation.",
  path: DONATE_PATH,
});

const REASONS = [
  {
    icon: HandHeartIcon,
    title: "Choose where it goes",
    onlineOnly: false,
    text: "Give where it is needed most, or to one of our offices' programs.",
  },
  {
    icon: LockIcon,
    title: "Secure payment",
    onlineOnly: true,
    text: "You pay on Network International's secure payment page. We never see or store your card details.",
  },
  {
    icon: ReceiptTextIcon,
    title: "Receipt by email",
    onlineOnly: true,
    text: "Once the payment is confirmed, we email you a receipt with your donation reference.",
  },
] as const;

export default async function DonatePage({ searchParams }: PageProps<"/donate">) {
  const prefill = donationPrefillSchema.parse(await searchParams);
  const isOpen = areDonationsOpen();

  return (
    <>
      <PageHero
        eyebrow="Donate"
        title="Support education in Pakistan"
        description="Your donation funds scholarships, skills training, job creation and research for students and young people across Pakistan."
      />
      <Section tone="warm">
        <Container className="grid items-start gap-8 lg:grid-cols-5">
          <div className="space-y-6 lg:col-span-2">
            {REASONS.filter((reason) => isOpen || !reason.onlineOnly).map((reason) => (
              <div key={reason.title} className="flex gap-4">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-navy text-gold">
                  <reason.icon className="size-6" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-lg font-bold text-foreground">{reason.title}</h2>
                  <p className="mt-1 text-muted-foreground">{reason.text}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="rounded-xl border border-border bg-white p-8 shadow-card md:p-10 lg:col-span-3">
            <h2 className="text-2xl font-extrabold tracking-tight text-foreground">
              Make a donation
            </h2>
            {isOpen ? (
              <>
                <p className="mt-2 mb-6 text-muted-foreground">
                  Choose an amount and what it supports, then continue to the secure payment page.
                </p>
                <DonationForm prefill={prefill} />
              </>
            ) : (
              <div className="mt-2 space-y-6">
                <p className="text-muted-foreground">
                  Online card payment opens soon. Until then, please send your donation to one of
                  these accounts, then contact us with the details so we can confirm it.
                </p>
                <DonationAccounts />
                <CtaButton href="/contact">Contact us</CtaButton>
              </div>
            )}
          </div>
        </Container>
      </Section>
    </>
  );
}
