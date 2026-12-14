import { Button } from "@/components/ui/button";
import type { FormSection } from "@/features/forms/form-definition";
import { visibleSectionFields, type PlacedField } from "@/features/forms/form-fields";
import { describeAnswer, fieldLabel } from "@/features/forms/form-labels";

interface FormReviewProps {
  /** One entry per step before the review, with the sections that step shows. */
  steps: readonly { id: string; title: string; sections: readonly FormSection[] }[];
  byKey: ReadonlyMap<string, PlacedField>;
  answers: Readonly<Record<string, unknown>>;
  choice: string | undefined;
  onEdit: (stepIndex: number) => void;
}

/** Every shown answer as words, step by step, so the applicant can check them before sending. */
export function FormReview({ steps, byKey, answers, choice, onEdit }: FormReviewProps) {
  return (
    <div className="space-y-8">
      {steps.map((step, index) => (
        <section key={step.id} className="rounded-xl border border-border bg-white p-6">
          <div className="flex items-center justify-between gap-4">
            <h3 className="text-lg font-bold text-foreground">{step.title}</h3>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                onEdit(index);
              }}
            >
              Edit<span className="sr-only"> {step.title}</span>
            </Button>
          </div>
          <dl className="mt-4 grid gap-x-8 gap-y-3 sm:grid-cols-2">
            {step.sections.flatMap((section) =>
              visibleSectionFields(section, byKey, answers, choice).map((field) => (
                <div key={field.key}>
                  <dt className="text-xs font-bold tracking-widest text-gold-text uppercase">
                    {fieldLabel(field)}
                  </dt>
                  <dd className="mt-1 break-words whitespace-pre-line text-foreground">
                    {describeAnswer(field, answers[field.key]) || "Not provided"}
                  </dd>
                </div>
              )),
            )}
          </dl>
        </section>
      ))}
    </div>
  );
}
