"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { ConfirmButton } from "@/components/portal/confirm-button";
import { apiPost } from "@/lib/api/client";

/** Publishes a verified employer's vacancy on /careers, under the employer's name. Asks first. */
export function PublishVacancyButton({ submissionId }: { submissionId: string }) {
  const router = useRouter();
  return (
    <ConfirmButton
      label="Publish vacancy"
      title="Publish this employer's vacancy?"
      description="It appears on the careers page at once under the employer's name, and job seekers can apply until the employer's deadline. Manage or close it in Vacancies."
      onConfirm={async () => {
        await apiPost(`/submissions/${submissionId}/vacancy`, {});
        toast.success("Vacancy published.");
        router.refresh();
      }}
    />
  );
}
