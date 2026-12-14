import "server-only";

import { listFormFields } from "@/features/forms/form-fields";
import { findFormDefinition } from "@/features/forms/form-registry";
import {
  formatMegabytes,
  getFileExtension,
  MAX_UPLOAD_BYTES,
  REQUESTED_DOCUMENTS_FIELD_KEY,
  UPLOAD_RULES,
} from "@/lib/constants/uploads";
import type { UploadPermission, UploadRequest } from "@/lib/validations/upload";
import { AppError } from "@/server/http/errors";
import { getUploadLimits } from "@/server/services/site-settings.service";
import { signUpload, type UploadScope } from "@/server/storage/cloudinary";

function invalid(field: string, message: string): AppError {
  return new AppError("VALIDATION_ERROR", message, { fieldErrors: { [field]: [message] } });
}

/**
 * A form file goes in its form's folder and uses its field's limit from Settings; other files use
 * 5 MB.
 */
async function scopeFor({
  purpose,
  formKey,
  fieldKey,
}: UploadRequest): Promise<Required<UploadScope>> {
  if (purpose !== "SUBMISSION_FILE") {
    return { subfolder: "", maxBytes: MAX_UPLOAD_BYTES };
  }
  const definition = formKey ? findFormDefinition(formKey) : undefined;
  if (!formKey || !definition) {
    throw invalid("formKey", "This form could not be found.");
  }
  const limits = await getUploadLimits();
  // The files asked for on Documents Required go in the same folder, with the usual limit.
  if (fieldKey === REQUESTED_DOCUMENTS_FIELD_KEY) {
    return { subfolder: formKey, maxBytes: limits.form };
  }
  const field = listFormFields(definition).find(
    (placed) => placed.field.key === fieldKey && placed.field.type === "file",
  )?.field;
  if (field?.type !== "file") {
    throw invalid("fieldKey", "This upload field could not be found.");
  }
  return { subfolder: formKey, maxBytes: limits[field.sizeLimit ?? "form"] };
}

/** Permission to upload one file: signed parameters for the allowed format, with a random file name. */
export async function createUploadPermission(input: UploadRequest): Promise<UploadPermission> {
  const extension = getFileExtension(input.fileName);
  const { formats, label } = UPLOAD_RULES[input.purpose];
  if (!(formats as readonly string[]).includes(extension)) {
    throw invalid("fileName", `Upload a ${label} file.`);
  }
  const scope = await scopeFor(input);
  if (input.bytes > scope.maxBytes) {
    throw invalid("bytes", `The file is larger than ${formatMegabytes(scope.maxBytes)}.`);
  }
  return signUpload(input.purpose, extension, scope);
}
