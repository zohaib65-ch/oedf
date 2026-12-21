import { CheckCircle2Icon } from "lucide-react";

import { Container } from "@/components/shared/container";
import { Section } from "@/components/shared/section";
import { SectionHeading } from "@/components/shared/section-heading";
import { PRESIDENT_OFFICE_ABOUT, PRESIDENT_RESPONSIBILITIES } from "@/content/president-office";

/** "About the President's Office" and its four core responsibilities, numbered 01 to 04. */
export function PresidentResponsibilities() {
  return (
    <>
      <Section>
        <Container>
          <SectionHeading
            eyebrow="About"
            title="About the President's Office"
            description={PRESIDENT_OFFICE_ABOUT}
          />
        </Container>
      </Section>
      <Section tone="warm">
        <Container>
          <SectionHeading eyebrow="Mandate" title="Core Responsibilities" />
          <ol className="mt-14 grid gap-6 md:grid-cols-2 md:gap-8">
            {PRESIDENT_RESPONSIBILITIES.map(({ icon: Icon, title, points }, index) => (
              <li
                key={title}
                className="rounded-xl border border-border bg-white p-6 shadow-card md:p-8"
              >
                <div className="flex items-start gap-4">
                  <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-navy text-gold">
                    <Icon className="size-6" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-extrabold tracking-widest text-gold-text">
                      {String(index + 1).padStart(2, "0")}
                    </p>
                    <h3 className="mt-1 text-xl font-bold text-foreground">{title}</h3>
                  </div>
                </div>
                <ul className="mt-6 space-y-3">
                  {points.map((point) => (
                    <li key={point} className="flex gap-3 text-muted-foreground">
                      <CheckCircle2Icon
                        className="mt-0.5 size-5 shrink-0 text-gold-text"
                        aria-hidden="true"
                      />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </Container>
      </Section>
    </>
  );
}
