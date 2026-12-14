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
import type { PLACEMENT_NOTE_KINDS } from "@/lib/constants/enums";
import { PLACEMENT_NOTE_KIND_LABELS } from "@/lib/constants/labels";
import {
  placementNoteSchema,
  type PlacementNoteFormValues,
  type PlacementNoteInput,
} from "@/lib/validations/placement";

const RECOMMENDATION_NOTICE =
  "A recommendation is a record only: it creates no financial or institutional commitment.";
const EMPTY: PlacementNoteFormValues = { kind: "NOTE", body: "" };

interface PlacementNoteFormProps {
  placementId: string;
  /** What this person may record: a note and employer feedback, and for the Director a recommendation. */
  kinds: readonly (typeof PLACEMENT_NOTE_KINDS)[number][];
}

/** A note on a placement: internal, the employer's feedback, or the Director's recommendation. */
export function PlacementNoteForm({ placementId, kinds }: PlacementNoteFormProps) {
  const router = useRouter();
  const form = useForm<PlacementNoteFormValues, unknown, PlacementNoteInput>({
    resolver: zodResolver(placementNoteSchema),
    defaultValues: EMPTY,
  });

  const handleSubmit = form.handleSubmit(async (values) => {
    try {
      await apiPost(`/placements/${placementId}/notes`, values);
      toast.success(`${PLACEMENT_NOTE_KIND_LABELS[values.kind]} recorded.`);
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
        placeholder="Choose what this records"
        options={kinds.map((kind) => ({ value: kind, label: PLACEMENT_NOTE_KIND_LABELS[kind] }))}
        {...(kinds.includes("RECOMMENDATION") ? { description: RECOMMENDATION_NOTICE } : {})}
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
