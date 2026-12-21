import type { Metadata } from "next";
import { Suspense } from "react";

import { Container } from "@/components/shared/container";
import { DetailSkeleton } from "@/components/shared/content-skeleton";
import { Section } from "@/components/shared/section";
import { SectionHeading } from "@/components/shared/section-heading";
import { PRESIDENT_OFFICE_FORM } from "@/features/forms/definitions/president-office";
import { PresidentHero } from "@/features/president-office/president-hero";
import { PresidentInquiryForm } from "@/features/president-office/president-inquiry-form";
import { PresidentResponsibilities } from "@/features/president-office/president-responsibilities";
import { PRESIDENT_OFFICE_PATH } from "@/lib/constants/site";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Office of the President",
  description:
    "The Office of the President of Omar Education Development Foundation: strategic planning, international relations, partnerships and business development.",
  path: PRESIDENT_OFFICE_PATH,
});

export default function PresidentOfficePage() {
  return (
    <>
      <PresidentHero />
      <PresidentResponsibilities />
      <Section id="contact" className="scroll-mt-28">
        <Container className="max-w-4xl">
          <SectionHeading
            eyebrow="Contact"
            title={PRESIDENT_OFFICE_FORM.title}
            description={PRESIDENT_OFFICE_FORM.description}
          />
          <div className="mt-12">
            <Suspense fallback={<DetailSkeleton />}>
              <PresidentInquiryForm />
            </Suspense>
          </div>
        </Container>
      </Section>
    </>
  );
}
