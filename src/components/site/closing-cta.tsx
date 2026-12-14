import { CtaButton } from "@/components/shared/cta-button";
import { Section } from "@/components/shared/section";
import { CtaBand } from "@/components/site/cta-band";
import { APPLY_PATH } from "@/lib/constants/site";

/** The call to action that closes most public pages. */
export function ClosingCta() {
  return (
    <Section tone="warm">
      <CtaBand
        eyebrow="Apply online"
        title="Ready to apply?"
        description="Choose the office you need and fill in its form online, or contact us with a question."
      >
        <CtaButton href={APPLY_PATH} size="lg">
          Apply now
        </CtaButton>
        <CtaButton href="/contact" variant="light" size="lg">
          Contact us
        </CtaButton>
      </CtaBand>
    </Section>
  );
}
