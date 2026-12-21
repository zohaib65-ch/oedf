"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { DateField } from "@/components/forms/date-field";
import { DateTimeField } from "@/components/forms/date-time-field";
import { SelectField } from "@/components/forms/select-field";
import { TextField } from "@/components/forms/text-field";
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
import { AWARD_PERIODS, type DEPARTMENT_CODES, type MEETING_TYPES } from "@/lib/constants/enums";
import { AWARD_PERIOD_LABELS, MEETING_TYPE_LABELS, toOptions } from "@/lib/constants/labels";
import {
  meetingStatusOf,
  statusActionLabel,
  submissionStatusLabel,
  type SubmissionStatus,
} from "@/lib/constants/submission-workflow";
import {
  submissionStatusChangeSchema,
  type SubmissionStatusChangeFormValues,
  type SubmissionStatusChangeInput,
} from "@/lib/validations/submission";

const KNOWN_FIELDS: ReadonlySet<string> = new Set([
  "reason",
  "message",
  "meetingAt",
  "meetingType",
  "award.amountPkr",
  "award.period",
  "award.startDate",
  "award.renewalDate",
]);

const EMPTY_AWARD = { amountPkr: "", period: AWARD_PERIODS[0], startDate: "", renewalDate: "" };

const MEETING_TYPE_OPTIONS = Object.entries(MEETING_TYPE_LABELS).map(([value, label]) => ({
  value,
  label,
}));

const EXPLANATION: Partial<Record<SubmissionStatus, string>> = {
  DOCUMENTS_REQUIRED:
    "The applicant is emailed what is missing (when they gave an email) and sees it on the status page.",
  VERIFIED: "The applicant sees the new status on the status page.",
  APPROVED: "The applicant sees the new status on the status page.",
  REJECTED: "The applicant sees the new status on the status page. Your reason stays internal.",
  WAITLISTED: "The applicant sees the new status on the status page.",
  COMPLETED: "The applicant sees the new status on the status page.",
  APPROVED_FOR_DISCUSSION:
    "The applicant is emailed the new status and sees it on the status page.",
  ACCEPTED: "The applicant is emailed the new status and sees it on the status page.",
  CLOSED: "The applicant is emailed that the inquiry is closed. You can reopen it later.",
  PUBLISHED:
    "Publishes the research on the Research page under its authors' names and adds it to Publications, where you can attach the final PDF.",
  ARCHIVED: "Archived submissions leave the list unless you filter for them.",
};

interface SubmissionStatusDialogProps {
  submissionId: string;
  from: SubmissionStatus;
  target: SubmissionStatus;
  /** A research submission (one that can be published): asking for documents reads "Request corrections". */
  isResearch: boolean;
  /** The submission's office, which names the statuses (the Office of the President has its own). */
  office: (typeof DEPARTMENT_CODES)[number] | undefined;
  /**
   * A meeting request: approving it asks for the agreed date, time and type, starting from the
   * applicant's preferred type ("" when none).
   */
  meeting?: { preferredType: (typeof MEETING_TYPES)[number] | "" };
  /** A scholarship: approving it asks for the terms of its award. */
  createsAward?: boolean;
}

/**
 * One status move. A reason is always required; asking for documents also needs a message, and
 * approving a scholarship the terms of its award.
 */
export function SubmissionStatusDialog({
  submissionId,
  from,
  target,
  isResearch,
  office,
  meeting,
  createsAward = false,
}: SubmissionStatusDialogProps) {
  const asksForMeeting =
    target === meetingStatusOf(office) || (meeting !== undefined && target === "APPROVED");
  const targetLabel = submissionStatusLabel(office, target);
  const asksForAward = createsAward && target === "APPROVED";
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [formError, setFormError] = useState<string | undefined>();
  const form = useForm<SubmissionStatusChangeFormValues, unknown, SubmissionStatusChangeInput>({
    resolver: zodResolver(submissionStatusChangeSchema),
    defaultValues: {
      status: target,
      reason: "",
      message: "",
      meetingAt: "",
      meetingType: meeting?.preferredType ?? "",
      ...(asksForAward ? { award: EMPTY_AWARD } : {}),
    },
  });
  const action = statusActionLabel(from, target, isResearch, office);

  const handleSubmit = form.handleSubmit(async (values) => {
    setFormError(undefined);
    try {
      await apiPost(`/submissions/${submissionId}/status`, {
        ...values,
        message: target === "DOCUMENTS_REQUIRED" ? values.message : undefined,
        meetingAt: asksForMeeting ? values.meetingAt : undefined,
        meetingType: asksForMeeting ? values.meetingType : undefined,
        award: asksForAward ? values.award : undefined,
      });
      toast.success(`Submission moved to ${targetLabel.toLowerCase()}.`);
      setIsOpen(false);
      form.reset();
      router.refresh();
    } catch (error: unknown) {
      setFormError(applyApiErrors(error, form.setError, KNOWN_FIELDS));
    }
  });

  const isClosing = target === "REJECTED" || target === "ARCHIVED" || target === "CLOSED";
  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant={isClosing ? "outline" : "default"}>{action}</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{action}</DialogTitle>
          <DialogDescription>
            Moves the submission to {targetLabel}.{" "}
            {asksForMeeting
              ? "The applicant is emailed the agreed date, time and meeting type."
              : asksForAward
                ? "Records the scholarship award with these terms, as Active. A record only: no payment is made."
                : (EXPLANATION[target] ?? "")}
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
              {target === "DOCUMENTS_REQUIRED" ? (
                <TextareaField
                  control={form.control}
                  name="message"
                  label="What is missing"
                  placeholder="For example: a clearer photo of your CNIC, front and back"
                  description="Sent to the applicant and shown on their status page."
                  rows={4}
                  maxLength={2000}
                />
              ) : null}
              {asksForMeeting ? (
                <>
                  <DateTimeField
                    control={form.control}
                    name="meetingAt"
                    label="Agreed date and time"
                    description="Pakistan time."
                  />
                  <SelectField
                    control={form.control}
                    name="meetingType"
                    label="Meeting type"
                    placeholder="Choose the meeting type"
                    options={MEETING_TYPE_OPTIONS}
                  />
                </>
              ) : null}
              {asksForAward ? (
                <>
                  <TextField
                    control={form.control}
                    name="award.amountPkr"
                    label="Award amount (whole rupees)"
                    placeholder="For example 25000"
                    inputMode="numeric"
                  />
                  <SelectField
                    control={form.control}
                    name="award.period"
                    label="Paid"
                    placeholder="Choose how often it is paid"
                    options={toOptions(AWARD_PERIOD_LABELS)}
                  />
                  <DateField control={form.control} name="award.startDate" label="Start date" />
                  <DateField
                    control={form.control}
                    name="award.renewalDate"
                    label="Renewal date"
                    description="Optional. Leave empty when there is none."
                  />
                </>
              ) : null}
              <TextareaField
                control={form.control}
                name="reason"
                label="Reason"
                placeholder="Why the status is changing"
                description="Recorded with your name in the submission's history and the audit log. Not sent to the applicant."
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
            <SaveButton isPending={form.formState.isSubmitting}>{action}</SaveButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
