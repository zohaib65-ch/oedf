import type { Metadata } from "next";
import { Suspense } from "react";

import { Container } from "@/components/shared/container";
import { CardGridSkeleton } from "@/components/shared/content-skeleton";
import { PageHero } from "@/components/shared/page-hero";
import { Section } from "@/components/shared/section";
import { ApplyContent } from "@/features/apply/apply-content";
import { APPLY_PATH } from "@/lib/constants/site";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Apply online",
  description:
    "One online form for every office of Omar Education Development Foundation: the Chief Executive Office and the four departments.",
  path: APPLY_PATH,
});

export default function ApplyPage() {
  return (
    <>
      <PageHero
        eyebrow="Apply online"
        title="How can we help you?"
        description="Choose the office you need and what you need it for; the right questions open below. You get a reference number as soon as you send it."
      />
      <Section tone="warm">
        <Container className="max-w-5xl">
          <Suspense fallback={<CardGridSkeleton />}>
            <ApplyContent />
          </Suspense>
        </Container>
      </Section>
    </>
  );
}
