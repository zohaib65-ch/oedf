"use client";

import { UserRoundIcon } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { ChoiceCards } from "@/components/forms/choice-cards";
import { listOfficeCategories } from "@/features/forms/form-registry";
import { SubmissionForm } from "@/features/forms/submission-form";
import type { DEPARTMENT_CODES } from "@/lib/constants/enums";
import type { ListOptions } from "@/lib/constants/lists";
import type { UploadLimits } from "@/lib/constants/uploads";

interface ApplyOffice {
  code: (typeof DEPARTMENT_CODES)[number];
  /** The `office` URL parameter. */
  key: string;
  name: string;
  purpose: string;
  /** "Director: Dr …", or the title with "To be appointed". */
  head: string;
}

interface ApplyPortalProps {
  offices: readonly ApplyOffice[];
  uploadLimits: UploadLimits;
  /** The active items of the lists managed in the portal (courses, for example). */
  lists: ListOptions;
}

const OFFICE_LEGEND = "Which office do you need?";
const CONFIDENTIAL_TAG = "Confidential";

/**
 * The one public form. The applicant picks an office, then one of its categories, and only that
 * category's fields open below. Both choices live in the address (`?office=…&category=…`), so a
 * link can open the form with them already chosen; changing either mounts a fresh form.
 */
export function ApplyPortal({ offices, uploadLimits, lists }: ApplyPortalProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const office = offices.find((candidate) => candidate.key === searchParams.get("office"));
  const { label, categories } = office
    ? listOfficeCategories(office.code)
    : { label: "", categories: [] };
  // An office with one category needs no second choice.
  const category =
    categories.length === 1
      ? categories[0]
      : categories.find((candidate) => candidate.value === searchParams.get("category"));

  const choose = (officeKey: string, categoryValue?: string) => {
    const params = new URLSearchParams({ office: officeKey });
    if (categoryValue) {
      params.set("category", categoryValue);
    }
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  return (
    <div className="space-y-10">
      <ChoiceCards
        legend={OFFICE_LEGEND}
        value={office?.key ?? ""}
        onValueChange={(value) => {
          choose(value);
        }}
        options={offices.map((candidate) => ({ value: candidate.key, label: candidate.name }))}
      />

      {office ? (
        <div className="space-y-10">
          <div className="space-y-2">
            <p className="text-muted-foreground">{office.purpose}</p>
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <UserRoundIcon className="size-4 shrink-0 text-gold-text" aria-hidden="true" />
              {office.head}
            </p>
          </div>

          {categories.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border bg-white px-4 py-3 text-muted-foreground">
              Coming soon: this office&apos;s online forms are on their way. Until then, please{" "}
              <Link
                href="/contact"
                className="font-semibold text-navy underline underline-offset-2"
              >
                contact us
              </Link>
              .
            </p>
          ) : null}

          {categories.length > 1 ? (
            <ChoiceCards
              legend={label}
              value={category?.value ?? ""}
              onValueChange={(value) => {
                choose(office.key, value);
              }}
              options={categories.map((candidate) => ({
                value: candidate.value,
                label: candidate.label,
                ...(candidate.description ? { description: candidate.description } : {}),
                ...(candidate.isConfidential ? { tag: CONFIDENTIAL_TAG } : {}),
              }))}
            />
          ) : null}

          {category ? (
            <div className="rounded-xl border border-border bg-white p-6 shadow-card md:p-10">
              <SubmissionForm
                key={`${category.formKey}:${category.value}`}
                formKey={category.formKey}
                {...(category.choice ? { choice: category.choice } : {})}
                uploadLimits={uploadLimits}
                lists={lists}
              />
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
