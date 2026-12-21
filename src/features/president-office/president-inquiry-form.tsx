import { connection } from "next/server";

import { PRESIDENT_OFFICE_FORM } from "@/features/forms/definitions/president-office";
import { SubmissionForm } from "@/features/forms/submission-form";
import { getListOptions } from "@/server/services/list.service";
import { getUploadLimits } from "@/server/services/site-settings.service";

/** The office's one inquiry form, with the file size limit from Settings. */
export async function PresidentInquiryForm() {
  await connection();
  const [uploadLimits, lists] = await Promise.all([getUploadLimits(), getListOptions()]);
  return (
    <SubmissionForm formKey={PRESIDENT_OFFICE_FORM.key} uploadLimits={uploadLimits} lists={lists} />
  );
}
