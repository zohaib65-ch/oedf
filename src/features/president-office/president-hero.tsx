import { Suspense } from "react";

import { Container } from "@/components/shared/container";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { PRESIDENT_OFFICE_FOCUS, PRESIDENT_TITLE } from "@/content/president-office";
import { PresidentName } from "@/features/president-office/president-name";
import { SITE_NAME } from "@/lib/constants/site";

/** The banner card: the foundation, the office, the President and their portfolio. */
export function PresidentHero() {
  return (
    <div className="surface-dark pt-36 pb-16 text-foreground bg-hero md:pt-44 md:pb-20">
      <Container className="max-w-4xl">
        <div className="rounded-2xl border border-gold/30 bg-white/5 px-6 py-10 text-center shadow-soft md:px-12 md:py-14">
          <Badge
            variant="outline"
            className="h-auto border-gold/40 bg-gold/10 px-4 py-1.5 text-xs font-bold tracking-widest text-gold uppercase"
          >
            Official Office
          </Badge>
          <p className="mt-6 text-xs font-bold tracking-[0.2em] text-gray-300 uppercase md:text-sm">
            {SITE_NAME}
          </p>
          <h1 className="mt-4 text-4xl leading-tight font-extrabold tracking-tight text-balance md:text-6xl">
            Office of the President
          </h1>
          <div className="mx-auto mt-6 h-px w-24 bg-gold/60" />
          <div className="mt-6 text-2xl font-bold text-gold md:text-3xl">
            <Suspense fallback={<Skeleton className="mx-auto h-9 w-56 bg-white/10" />}>
              <PresidentName />
            </Suspense>
          </div>
          <p className="mx-auto mt-3 max-w-2xl text-lg leading-relaxed text-gray-300">
            {PRESIDENT_TITLE}
          </p>
          <div className="mx-auto mt-8 max-w-xl rounded-xl border border-gold/30 bg-gold/10 px-6 py-5">
            <p className="text-xs font-bold tracking-widest text-gold uppercase">
              President&apos;s Office
            </p>
            <p className="mt-2 font-semibold text-foreground">
              {PRESIDENT_OFFICE_FOCUS.join(" • ")}
            </p>
          </div>
        </div>
      </Container>
    </div>
  );
}
