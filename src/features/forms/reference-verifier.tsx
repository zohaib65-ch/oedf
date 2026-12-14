"use client";

import { CircleCheckIcon } from "lucide-react";
import { useState } from "react";
import { useWatch, type UseFormReturn } from "react-hook-form";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { FormDefinition, ReferenceCheck } from "@/features/forms/form-definition";
import type { PlacedField } from "@/features/forms/form-fields";
import { describeAnswer, fieldLabel } from "@/features/forms/form-labels";
import type { SubmissionFormValues, SubmissionPayload } from "@/features/forms/submission-schema";
import { applyApiErrors } from "@/lib/api/apply-api-errors";
import { ApiError, apiPost } from "@/lib/api/client";

type SubmissionFormApi = UseFormReturn<SubmissionFormValues, unknown, SubmissionPayload>;

/** What the reference check is done for: the reference number and mobile number as typed. */
export function referenceCheckKey(check: ReferenceCheck, answers: Record<string, unknown>): string {
  const text = (key: string) => {
    const value = answers[key];
    return typeof value === "string" ? value.trim() : "";
  };
  return `${text(check.reference).toUpperCase()}|${text(check.phone)}`;
}

interface ReferenceVerifierProps {
  form: SubmissionFormApi;
  definition: FormDefinition;
  choice: string | undefined;
  check: ReferenceCheck;
  byKey: ReadonlyMap<string, PlacedField>;
  /** True while the typed reference and mobile number are the ones last verified. */
  isVerified: boolean;
  onVerified: (key: string) => void;
}

/**
 * The appeal's "Verify" step, under the reference number field. The server checks the number with
 * the mobile number and sends back the department and category, which fill their fields; the
 * applicant sees them here and cannot change them.
 */
export function ReferenceVerifier({
  form,
  definition,
  choice,
  check,
  byKey,
  isVerified,
  onVerified,
}: ReferenceVerifierProps) {
  const [isChecking, setIsChecking] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const answers = useWatch({ control: form.control, name: "answers" });
  const referencePath = `answers.${check.reference}` as const;

  const verify = async () => {
    setError(undefined);
    form.clearErrors(referencePath);
    const key = referenceCheckKey(check, form.getValues("answers"));
    const [referenceNumber = "", phone = ""] = key.split("|");
    setIsChecking(true);
    try {
      const result = await apiPost<{ answers: Record<string, string> }>(
        "/submissions/verify-reference",
        { formKey: definition.key, choice, referenceNumber, phone },
      );
      form.setValue(`answers.${check.departmentOther}`, "");
      for (const [field, value] of Object.entries(result.answers)) {
        form.setValue(`answers.${field}`, value, { shouldValidate: true });
      }
      onVerified(key);
    } catch (caught: unknown) {
      // A failed check names the reference number field; anything else (the rate limit) shows here.
      const fieldMessage =
        caught instanceof ApiError ? caught.fieldErrors[referencePath]?.[0] : undefined;
      if (fieldMessage) {
        form.setError(referencePath, { type: "server", message: fieldMessage });
      } else {
        setError(applyApiErrors(caught, form.setError, new Set()));
      }
    } finally {
      setIsChecking(false);
    }
  };

  const filled = [check.department, check.departmentOther, check.category].flatMap((key) => {
    const field = byKey.get(key)?.field;
    const value = field ? describeAnswer(field, answers[key]) : "";
    return field && value ? [{ key, label: fieldLabel(field), value }] : [];
  });

  return (
    <div className="space-y-3">
      <Button type="button" variant="outline" disabled={isChecking} onClick={() => void verify()}>
        {isChecking ? "Checking…" : "Verify reference number"}
      </Button>
      {error ? (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}
      {isVerified && filled.length > 0 ? (
        <Alert role="status">
          <CircleCheckIcon aria-hidden="true" />
          <AlertTitle>Reference number verified</AlertTitle>
          <AlertDescription>
            <dl className="grid gap-1">
              {filled.map((item) => (
                <div key={item.key} className="flex flex-wrap gap-x-2">
                  <dt className="font-semibold text-foreground">{item.label}:</dt>
                  <dd>{item.value}</dd>
                </div>
              ))}
            </dl>
          </AlertDescription>
        </Alert>
      ) : null}
    </div>
  );
}
