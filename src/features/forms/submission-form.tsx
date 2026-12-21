"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { InfoIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useForm, useWatch, type FieldPath } from "react-hook-form";

import { CheckboxField } from "@/components/forms/checkbox-field";
import { ErrorSummary } from "@/components/forms/error-summary";
import { FormSuccess } from "@/components/forms/form-success";
import { HoneypotField } from "@/components/forms/honeypot-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FieldDescription, FieldGroup, FieldLegend, FieldSet } from "@/components/ui/field";
import {
  DEFAULT_CHOICE_LABEL,
  type FormDefinition,
  type FormSection,
} from "@/features/forms/form-definition";
import { FormFieldInput } from "@/features/forms/form-field-input";
import {
  indexFields,
  listFormFields,
  sectionsForChoice,
  settingsForChoice,
  visibleSectionFields,
  type PlacedField,
} from "@/features/forms/form-fields";
import { fieldLabel } from "@/features/forms/form-labels";
import { findFormDefinition } from "@/features/forms/form-registry";
import { FormReview } from "@/features/forms/form-review";
import { referenceCheckKey, ReferenceVerifier } from "@/features/forms/reference-verifier";
import {
  buildDefaultValues,
  buildSubmissionSchema,
  type SubmissionFormValues,
  type SubmissionPayload,
} from "@/features/forms/submission-schema";
import { applyApiErrors } from "@/lib/api/apply-api-errors";
import { apiPost } from "@/lib/api/client";
import type { ListOptions } from "@/lib/constants/lists";
import { APPLICATION_STATUS_PATH } from "@/lib/constants/site";
import type { UploadLimits } from "@/lib/constants/uploads";
import { REFERENCE_CHECK_FAILED } from "@/lib/validations/submission";

type FormPath = FieldPath<SubmissionFormValues>;

interface Step {
  id: string;
  title: string;
  sections: readonly FormSection[];
}

const REVIEW_STEP_ID = "review";
const DECLARATION_LABEL = "Declaration";

/**
 * A standard form with more than one section is shown one section per step, then a review, unless
 * it is a single-page form. Any other form (one section, or a unified form whose sections depend on
 * the choice) is one page.
 */
function buildSteps(definition: FormDefinition, choice: string): Step[] {
  if (
    definition.layout === "standard" &&
    definition.sections.length > 1 &&
    definition.isSinglePage !== true
  ) {
    return [
      ...definition.sections.map((section) => ({
        id: section.id,
        title: section.title,
        sections: [section],
      })),
      { id: REVIEW_STEP_ID, title: "Review and submit", sections: [] },
    ];
  }
  return [{ id: "form", title: definition.title, sections: sectionsForChoice(definition, choice) }];
}

/** Each question's label by its form path, for the error summary. */
function buildLabels(definition: FormDefinition, fields: readonly PlacedField[]) {
  const labels: Record<string, string> = Object.fromEntries(
    fields.map(({ field }) => [`answers.${field.key}`, fieldLabel(field)]),
  );
  labels.declaration = DECLARATION_LABEL;
  if (definition.layout === "unified") {
    labels.choice = definition.choiceLabel ?? DEFAULT_CHOICE_LABEL;
  }
  return labels;
}

interface SubmissionFormProps {
  formKey: string;
  /** On a unified form, the option chosen as the category on the Apply page. */
  choice?: string;
  /** The form-file size limits from Settings, in bytes. */
  uploadLimits: UploadLimits;
  /** The active items of the lists managed in the portal, for list choices. */
  lists: ListOptions;
}

/**
 * Any public form, drawn from its definition. Unknown keys render nothing; the Apply page only
 * passes keys and choices from the registry, and mounts a fresh form whenever they change.
 */
export function SubmissionForm({ formKey, choice, uploadLimits, lists }: SubmissionFormProps) {
  const definition = findFormDefinition(formKey);
  return definition ? (
    <DefinedForm
      definition={definition}
      choice={choice}
      uploadLimits={uploadLimits}
      lists={lists}
    />
  ) : null;
}

interface DefinedFormProps {
  definition: FormDefinition;
  choice: string | undefined;
  uploadLimits: UploadLimits;
  lists: ListOptions;
}

function DefinedForm({ definition, choice, uploadLimits, lists }: DefinedFormProps) {
  const schema = useMemo(() => buildSubmissionSchema(definition), [definition]);
  const fields = useMemo(() => listFormFields(definition), [definition]);
  const byKey = useMemo(() => indexFields(fields), [fields]);
  const labels = useMemo(() => buildLabels(definition, fields), [definition, fields]);
  const knownFields = useMemo(() => new Set(Object.keys(labels)), [labels]);

  const form = useForm<SubmissionFormValues, unknown, SubmissionPayload>({
    // The error summary takes focus instead of the first invalid field, so a screen reader hears every problem.
    shouldFocusError: false,
    resolver: zodResolver(schema),
    defaultValues: { ...buildDefaultValues(definition), ...(choice ? { choice } : {}) },
  });
  const answers = useWatch({ control: form.control, name: "answers" });

  const [stepIndex, setStepIndex] = useState(0);
  const [result, setResult] = useState<{ referenceNumber: string; hasEmail: boolean }>();
  const [formError, setFormError] = useState<string | undefined>();
  const [focusKey, setFocusKey] = useState(0);
  const [stepFocusKey, setStepFocusKey] = useState(0);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const steps = buildSteps(definition, choice ?? "");
  const step = steps[stepIndex] ?? steps[0];
  const isLastStep = stepIndex === steps.length - 1;
  const isStepped = steps.length > 1;
  const visibleChoice = choice || undefined;
  const { applicant, declaration, referenceCheck } = settingsForChoice(definition, visibleChoice);
  // An appeal's department and category come only from its verified reference: never typed.
  const [verifiedFor, setVerifiedFor] = useState<string>();
  const isReferenceVerified =
    !referenceCheck || verifiedFor === referenceCheckKey(referenceCheck, answers);
  const filledByCheck = new Set(
    referenceCheck
      ? [referenceCheck.department, referenceCheck.departmentOther, referenceCheck.category]
      : [],
  );

  // After moving between steps, put focus on the new step's heading so screen readers announce it.
  useEffect(() => {
    if (stepFocusKey > 0) {
      headingRef.current?.focus();
    }
  }, [stepFocusKey]);

  if (!step) {
    return null;
  }

  /** The paths a step checks: its shown fields, and on the last step the choice and declaration. */
  const stepPaths = (target: Step, isLast: boolean): FormPath[] => {
    const paths: FormPath[] = target.sections.flatMap((section) =>
      visibleSectionFields(section, byKey, answers, visibleChoice).map(
        (field): FormPath => `answers.${field.key}`,
      ),
    );
    if (isLast) {
      paths.push("declaration");
      if (definition.layout === "unified") {
        paths.push("choice");
      }
    }
    return paths;
  };

  const goTo = (index: number) => {
    setStepFocusKey((key) => key + 1);
    setStepIndex(index);
  };

  const handleNext = async () => {
    const isValid = await form.trigger(stepPaths(step, false));
    if (isValid) {
      setFormError(undefined);
      goTo(stepIndex + 1);
    } else {
      setFocusKey((key) => key + 1);
    }
  };

  /** Sends the applicant to the first step with a problem (some rules only the server checks). */
  const showFirstInvalidStep = () => {
    const invalidKeys = new Set(Object.keys(form.formState.errors.answers ?? {}));
    const index = steps.findIndex((candidate) =>
      candidate.sections.some((section) =>
        section.fields.some((field) => invalidKeys.has(field.key)),
      ),
    );
    if (index >= 0 && index !== stepIndex) {
      goTo(index);
    }
    setFocusKey((key) => key + 1);
  };

  /** Marks an unverified appeal reference, which only the Verify button can clear. Returns true then. */
  const flagUnverifiedReference = (): boolean => {
    if (!referenceCheck || isReferenceVerified) {
      return false;
    }
    form.setError(`answers.${referenceCheck.reference}`, {
      type: "server",
      message: REFERENCE_CHECK_FAILED,
    });
    return true;
  };

  const handleSubmit = form.handleSubmit(
    async (values) => {
      setFormError(undefined);
      if (flagUnverifiedReference()) {
        setFocusKey((key) => key + 1);
        return;
      }
      try {
        const sent = await apiPost<{ referenceNumber: string }>("/submissions", values);
        const emailKey = applicant?.email;
        setResult({
          referenceNumber: sent.referenceNumber,
          hasEmail: emailKey !== undefined && Boolean(values.answers[emailKey]),
        });
      } catch (error: unknown) {
        setFormError(applyApiErrors(error, form.setError, knownFields));
        showFirstInvalidStep();
      }
    },
    () => {
      flagUnverifiedReference();
      showFirstInvalidStep();
    },
  );

  if (result) {
    return (
      <FormSuccess title="Thank you, we have received your form">
        <p>Your Application Tracking Number is</p>
        <p className="text-2xl font-extrabold tracking-wide text-navy">{result.referenceNumber}</p>
        <p>
          {result.hasEmail
            ? "We have emailed you a confirmation. Keep this number: with your email address, it lets you check your status online."
            : "Keep this number and quote it whenever you contact the office."}
        </p>
        {result.hasEmail ? (
          <p>
            <Link
              href={APPLICATION_STATUS_PATH}
              className="font-semibold text-navy underline underline-offset-2"
            >
              Check your status
            </Link>
          </p>
        ) : null}
      </FormSuccess>
    );
  }

  return (
    <form
      onSubmit={(event) => {
        // Pressing Enter in a field must move to the next step, never send an unfinished form.
        event.preventDefault();
        if (isLastStep) {
          void handleSubmit(event);
        } else {
          void handleNext();
        }
      }}
      noValidate
      className="relative space-y-8"
    >
      <p className="text-sm text-muted-foreground">Fields marked * are required.</p>
      {isStepped ? (
        <>
          <ol aria-label="Progress" className="flex flex-wrap gap-2">
            {steps.map((candidate, index) => (
              <li
                key={candidate.id}
                aria-current={index === stepIndex ? "step" : undefined}
                className={
                  index === stepIndex
                    ? "rounded-full bg-navy px-4 py-1.5 text-sm font-semibold text-white"
                    : index < stepIndex
                      ? "rounded-full border border-navy px-4 py-1.5 text-sm font-semibold text-navy"
                      : "rounded-full border border-border px-4 py-1.5 text-sm text-muted-foreground"
                }
              >
                {index + 1}. {candidate.title}
                {index < stepIndex ? <span className="sr-only"> (completed)</span> : null}
              </li>
            ))}
          </ol>
          <h2
            ref={headingRef}
            tabIndex={-1}
            className="text-2xl font-extrabold tracking-tight text-foreground outline-none"
          >
            Step {stepIndex + 1} of {steps.length}: {step.title}
          </h2>
        </>
      ) : null}

      <ErrorSummary errors={form.formState.errors} labels={labels} focusKey={focusKey} />
      {formError ? (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{formError}</AlertDescription>
        </Alert>
      ) : null}

      {step.sections.map((section) => {
        const shown = visibleSectionFields(section, byKey, answers, visibleChoice);
        return shown.length > 0 ? (
          <FieldSet key={section.id} className="rounded-xl border border-border bg-white p-6">
            {/* A stepped form already names the section in its step heading. */}
            {isStepped ? null : (
              <FieldLegend className="text-lg font-bold text-foreground">
                {section.title}
              </FieldLegend>
            )}
            {section.description ? (
              <FieldDescription>{section.description}</FieldDescription>
            ) : null}
            {section.notice ? (
              <Alert>
                <InfoIcon aria-hidden="true" />
                <AlertDescription>{section.notice}</AlertDescription>
              </Alert>
            ) : null}
            <FieldGroup>
              {shown
                .filter((field) => !filledByCheck.has(field.key))
                .map((field) => (
                  <div key={field.key} className="contents">
                    <FormFieldInput
                      control={form.control}
                      field={field}
                      formKey={definition.key}
                      uploadLimits={uploadLimits}
                      lists={lists}
                    />
                    {referenceCheck && field.key === referenceCheck.reference ? (
                      <ReferenceVerifier
                        form={form}
                        definition={definition}
                        choice={visibleChoice}
                        check={referenceCheck}
                        byKey={byKey}
                        isVerified={isReferenceVerified}
                        onVerified={setVerifiedFor}
                      />
                    ) : null}
                  </div>
                ))}
            </FieldGroup>
          </FieldSet>
        ) : null;
      })}

      {step.id === REVIEW_STEP_ID ? (
        <FormReview
          steps={steps.slice(0, -1)}
          byKey={byKey}
          answers={answers}
          choice={visibleChoice}
          onEdit={goTo}
        />
      ) : null}

      {isLastStep && declaration ? (
        <section
          aria-labelledby="declaration-heading"
          className="space-y-4 rounded-xl border border-border bg-muted/40 p-6"
        >
          <h3 id="declaration-heading" className="text-lg font-bold text-foreground">
            {DECLARATION_LABEL}
          </h3>
          <div className="space-y-3 text-foreground">
            {declaration.text.split("\n").map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
          <CheckboxField control={form.control} name="declaration">
            {declaration.agreement}
          </CheckboxField>
        </section>
      ) : null}
      {isLastStep ? <HoneypotField register={form.register} /> : null}

      <div className="flex flex-wrap items-center justify-between gap-4">
        {stepIndex > 0 ? (
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() => {
              goTo(stepIndex - 1);
            }}
          >
            Back
          </Button>
        ) : (
          <span />
        )}
        {isLastStep ? (
          <SubmitButton isSubmitting={form.formState.isSubmitting}>
            {definition.submitLabel}
          </SubmitButton>
        ) : (
          <Button
            type="submit"
            size="lg"
            className="h-14 rounded-full bg-navy px-8 text-base font-semibold text-white hover:bg-navy/90"
          >
            Next
          </Button>
        )}
      </div>
    </form>
  );
}
