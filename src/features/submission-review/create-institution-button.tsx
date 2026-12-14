"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { ConfirmButton } from "@/components/portal/confirm-button";
import { apiPost } from "@/lib/api/client";

/** Creates the Institution record of an approved branch or affiliation application. Asks first. */
export function CreateInstitutionButton({ submissionId }: { submissionId: string }) {
  const router = useRouter();
  return (
    <ConfirmButton
      label="Create institution"
      title="Create an institution from this application?"
      description="A Proposed institution, not public, is created with the application's name, type, address and district. Complete it in Institutions."
      onConfirm={async () => {
        await apiPost(`/submissions/${submissionId}/institution`, {});
        toast.success("Institution created.");
        router.refresh();
      }}
    />
  );
}
