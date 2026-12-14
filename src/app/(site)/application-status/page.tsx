import type { Metadata } from "next";

import { Container } from "@/components/shared/container";
import { PageHero } from "@/components/shared/page-hero";
import { Section } from "@/components/shared/section";
import { StatusChecker } from "@/features/application-status/status-checker";
import { APPLICATION_STATUS_PATH } from "@/lib/constants/site";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = {
  ...pageMetadata({
    title: "Application status",
    description: "Check where your form stands with its reference number and your email.",
    path: APPLICATION_STATUS_PATH,
  }),
  // The page itself holds no personal data, but there is nothing in it for a search to find.
  robots: { index: false },
};

export default function ApplicationStatusPage() {
  return (
    <>
      <PageHero
        eyebrow="Application status"
        title="Check your form"
        description="Enter the reference number you were given and the email address you entered on the form. Forms sent without an email cannot be checked here: contact the office instead."
      />
      <Section tone="warm">
        <Container className="max-w-2xl">
          <StatusChecker />
        </Container>
      </Section>
    </>
  );
}
