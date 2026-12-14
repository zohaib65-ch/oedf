"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { SelectField } from "@/components/forms/select-field";
import { TextField } from "@/components/forms/text-field";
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
import { placementCreateSchema, type PlacementCreateInput } from "@/lib/validations/placement";

const KNOWN_FIELDS: ReadonlySet<string> = new Set(["referenceNumber", "vacancyId"]);

interface MatchCandidateDialogProps {
  vacancies: readonly { value: string; label: string }[];
  /** On a job seeker's submission: their reference number, so it is not asked for. */
  referenceNumber?: string;
}

/** Matches a registered job seeker with a vacancy; the placement starts as Candidate Registered. */
export function MatchCandidateDialog({ vacancies, referenceNumber }: MatchCandidateDialogProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [formError, setFormError] = useState<string | undefined>();
  const form = useForm<PlacementCreateInput>({
    resolver: zodResolver(placementCreateSchema),
    defaultValues: { referenceNumber: referenceNumber ?? "", vacancyId: "" },
  });

  const handleSubmit = form.handleSubmit(async (values) => {
    setFormError(undefined);
    try {
      const placement = await apiPost<{ id: string }>("/placements", values);
      toast.success("Candidate matched.");
      setIsOpen(false);
      form.reset();
      router.push(`/portal/placements/${placement.id}`);
    } catch (error: unknown) {
      setFormError(applyApiErrors(error, form.setError, KNOWN_FIELDS));
    }
  });

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant={referenceNumber ? "outline" : "default"}>Match with a vacancy</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Match with a vacancy</DialogTitle>
          <DialogDescription>
            Starts a placement as Candidate Registered. A record only: it creates no employment or
            payment.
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
              {referenceNumber ? null : (
                <TextField
                  control={form.control}
                  name="referenceNumber"
                  label="Job seeker's reference number"
                  placeholder="For example OEDF-D2-JSR-2026-000001"
                  description="From their Job Seeker Registration."
                />
              )}
              <SelectField
                control={form.control}
                name="vacancyId"
                label="Vacancy"
                placeholder="Choose a vacancy"
                options={vacancies}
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
            <SaveButton isPending={form.formState.isSubmitting}>Match</SaveButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
