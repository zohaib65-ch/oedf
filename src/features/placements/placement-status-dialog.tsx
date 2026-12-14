"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { DateTimeField } from "@/components/forms/date-time-field";
import { SelectField } from "@/components/forms/select-field";
import { TextareaField } from "@/components/forms/textarea-field";
import { SaveButton } from "@/components/portal/save-button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { FieldGroup } from "@/components/ui/field";
import { applyApiErrors } from "@/lib/api/apply-api-errors";
import { apiPost } from "@/lib/api/client";
import { PLACEMENT_STATUSES } from "@/lib/constants/enums";
import { MEETING_TYPE_LABELS, PLACEMENT_STATUS_LABELS, toOptions } from "@/lib/constants/labels";
import {
  INTERVIEW_STATUS,
  REFERRAL_STATUS,
  type PlacementStatus,
} from "@/lib/constants/placement-workflow";
import {
  placementStatusChangeSchema,
  type PlacementStatusChangeFormValues,
  type PlacementStatusChangeInput,
} from "@/lib/validations/placement";

const KNOWN_FIELDS: ReadonlySet<string> = new Set([
  "status",
  "reason",
  "interviewAt",
  "interviewType",
]);

interface PlacementStatusDialogProps {
  placementId: string;
  current: PlacementStatus;
}

/**
 * Updates the placement's status with a reason. Referring to the employer records the referral;
 * scheduling an interview asks for its date, time and type. The candidate is not emailed.
 */
export function PlacementStatusDialog({ placementId, current }: PlacementStatusDialogProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [formError, setFormError] = useState<string | undefined>();
  const form = useForm<PlacementStatusChangeFormValues, unknown, PlacementStatusChangeInput>({
    resolver: zodResolver(placementStatusChangeSchema),
    defaultValues: { status: current, reason: "", interviewAt: "", interviewType: "" },
  });
  const target = useWatch({ control: form.control, name: "status" });
  const isInterview = target === INTERVIEW_STATUS;
  const options = PLACEMENT_STATUSES.filter((status) => status !== current).map((status) => ({
    value: status,
    label: PLACEMENT_STATUS_LABELS[status],
  }));

  const handleSubmit = form.handleSubmit(async (values) => {
    setFormError(undefined);
    try {
      await apiPost(`/placements/${placementId}/status`, {
        ...values,
        interviewAt: isInterview ? values.interviewAt : undefined,
        interviewType: isInterview ? values.interviewType : undefined,
      });
      toast.success(`Placement moved to ${PLACEMENT_STATUS_LABELS[values.status].toLowerCase()}.`);
      setIsOpen(false);
      form.reset();
      router.refresh();
    } catch (error: unknown) {
      setFormError(applyApiErrors(error, form.setError, KNOWN_FIELDS));
    }
  });

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button>Update status</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Update status</DialogTitle>
          <DialogDescription>
            Now {PLACEMENT_STATUS_LABELS[current]}. Recorded with your name in the history and the
            audit log; the candidate is not emailed.
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(event) => void handleSubmit(event)}
          noValidate
          className="flex min-h-0 flex-1 flex-col gap-5"
        >
          <DialogBody className="space-y-5">
            {formError ? (
              <Alert variant="destructive" role="alert">
                <AlertDescription>{formError}</AlertDescription>
              </Alert>
            ) : null}
            <FieldGroup>
              <SelectField
                control={form.control}
                name="status"
                label="New status"
                placeholder="Choose a status"
                options={options}
              />
              {isInterview ? (
                <>
                  <DateTimeField
                    control={form.control}
                    name="interviewAt"
                    label="Interview date and time"
                    description="Pakistan time."
                  />
                  <SelectField
                    control={form.control}
                    name="interviewType"
                    label="Interview type"
                    placeholder="Choose the interview type"
                    options={toOptions(MEETING_TYPE_LABELS)}
                  />
                </>
              ) : null}
              <TextareaField
                control={form.control}
                name="reason"
                label={target === REFERRAL_STATUS ? "Referral details" : "Reason"}
                placeholder={
                  target === REFERRAL_STATUS
                    ? "Who at the employer received the referral, and how"
                    : "Why the status is changing"
                }
                rows={3}
                maxLength={1000}
              />
            </FieldGroup>
          </DialogBody>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setIsOpen(false);
              }}
            >
              Cancel
            </Button>
            <SaveButton isPending={form.formState.isSubmitting}>Save status</SaveButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
