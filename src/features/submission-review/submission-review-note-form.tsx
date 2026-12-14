"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { SelectField } from "@/components/forms/select-field";
import { TextareaField } from "@/components/forms/textarea-field";
import { SaveButton } from "@/components/portal/save-button";
import { apiPost } from "@/lib/api/client";
import { toastApiError } from "@/lib/api/use-api-action";
import type { SUBMISSION_NOTE_KINDS } from "@/lib/constants/enums";
import { SUBMISSION_NOTE_KIND_LABELS } from "@/lib/constants/labels";
import {
  submissionNoteSchema,
  type SubmissionNoteFormValues,
  type SubmissionNoteInput,
} from "@/lib/validations/submission";

const EMPTY: SubmissionNoteFormValues = { kind: "NOTE", body: "" };

interface SubmissionReviewNoteFormProps {
  submissionId: string;
  /** What this submission's notes may record besides a plain note: reviews, or a recommendation. */
  kinds: readonly (typeof SUBMISSION_NOTE_KINDS)[number][];
  description?: string;
}

/**
 * A note that records something: a research submission's academic or editorial review, or a
 * teacher application's appointment recommendation. Other submissions use the plain note form.
 */
export function SubmissionReviewNoteForm({
  submissionId,
  kinds,
  description,
}: SubmissionReviewNoteFormProps) {
  const kindOptions = kinds.map((kind) => ({
    value: kind,
    label: SUBMISSION_NOTE_KIND_LABELS[kind],
  }));
  const router = useRouter();
  const form = useForm<SubmissionNoteFormValues, unknown, SubmissionNoteInput>({
    resolver: zodResolver(submissionNoteSchema),
    defaultValues: EMPTY,
  });

  const handleSubmit = form.handleSubmit(async (values) => {
    try {
      await apiPost(`/submissions/${submissionId}/notes`, values);
      toast.success(
        values.kind === "NOTE"
          ? "Note added."
          : `${SUBMISSION_NOTE_KIND_LABELS[values.kind]} recorded.`,
      );
      form.reset(EMPTY);
      router.refresh();
    } catch (error: unknown) {
      toastApiError(error);
    }
  });

  return (
    <form onSubmit={(event) => void handleSubmit(event)} noValidate className="space-y-3">
      <SelectField
        control={form.control}
        name="kind"
        label="Record"
        options={kindOptions}
        placeholder="Choose what this records"
        {...(description ? { description } : {})}
      />
      <TextareaField
        control={form.control}
        name="body"
        label="Text"
        placeholder="Only staff can see this"
        rows={4}
        maxLength={2000}
      />
      <SaveButton isPending={form.formState.isSubmitting} variant="outline">
        Save
      </SaveButton>
    </form>
  );
}
