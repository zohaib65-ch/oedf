"use client";

import { useState } from "react";
import { Controller } from "react-hook-form";

import { fieldErrorMessage } from "@/components/forms/field-error-message";
import { describedBy, fieldId } from "@/components/forms/field-ids";
import { FileDropzone } from "@/components/forms/file-dropzone";
import { UploadedFileRow } from "@/components/forms/uploaded-file-row";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import {
  DEFAULT_FILE_FORMATS,
  DEFAULT_MAX_FILES,
  type FileFieldDefinition,
} from "@/features/forms/form-definition";
import { formatsLabel } from "@/features/forms/form-labels";
import type { SubmissionControl } from "@/features/forms/submission-schema";
import { ApiError } from "@/lib/api/client";
import { checkFile, uploadFile, type FileLimits } from "@/lib/api/upload-file";
import { formatMegabytes } from "@/lib/constants/uploads";
import type { UploadedFile } from "@/lib/validations/common";

interface SubmissionFileFieldProps {
  control: SubmissionControl;
  field: FileFieldDefinition;
  /** The question, with "(optional)" when it may be left out. */
  label: string;
  formKey: string;
  /** The field's size limit from Settings. */
  maxBytes: number;
}

function toFileList(value: unknown): UploadedFile[] {
  if (Array.isArray(value)) {
    return value as UploadedFile[];
  }
  return value ? [value as UploadedFile] : [];
}

/**
 * A form's upload: one file, or several up to the field's limit. Each file uploads as soon as it is
 * chosen, straight to Cloudinary into the form's own folder, with progress. The form keeps only the
 * uploaded files' references.
 */
export function SubmissionFileField({
  control,
  field: definition,
  label,
  formKey,
  maxBytes,
}: SubmissionFileFieldProps) {
  const [progress, setProgress] = useState<number | undefined>();
  const [uploadError, setUploadError] = useState<string | undefined>();
  const name = `answers.${definition.key}` as const;
  const formats = definition.formats ?? DEFAULT_FILE_FORMATS;
  const maxFiles = definition.isMultiple ? (definition.maxFiles ?? DEFAULT_MAX_FILES) : 1;
  const limits: FileLimits = { formats, label: formatsLabel(formats), maxBytes };
  const sizeText = `up to ${formatMegabytes(maxBytes)}`;
  const hint = [
    definition.description,
    definition.isMultiple
      ? `${limits.label}, ${sizeText} each, at most ${String(maxFiles)} files.`
      : `${limits.label}, ${sizeText}.`,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const files = toFileList(field.value);
        const errorMessage =
          uploadError ?? (fieldState.invalid ? fieldErrorMessage(fieldState.error) : undefined);
        const canAddMore = files.length < maxFiles;

        const save = (next: UploadedFile[]) => {
          // `null`, not `undefined`, for an empty single upload: react-hook-form reads `undefined`
          // as "use the default".
          field.onChange(definition.isMultiple ? next : (next[0] ?? null));
        };

        const handleChange = async (file: File | undefined) => {
          if (!file) {
            return;
          }
          const problem = checkFile(file, "SUBMISSION_FILE", limits);
          if (problem) {
            setUploadError(problem);
            return;
          }
          setUploadError(undefined);
          setProgress(0);
          try {
            const uploaded = await uploadFile(file, "SUBMISSION_FILE", setProgress, {
              formKey,
              fieldKey: definition.key,
            });
            save([...files, uploaded]);
          } catch (error: unknown) {
            setUploadError(
              error instanceof ApiError ? error.message : "The upload failed. Please try again.",
            );
          } finally {
            setProgress(undefined);
          }
        };

        return (
          <Field data-invalid={Boolean(errorMessage)}>
            <FieldLabel htmlFor={fieldId(name)}>{label}</FieldLabel>
            {files.length > 0 ? (
              <ul className="space-y-2">
                {files.map((file, index) => (
                  <li key={file.publicId}>
                    <UploadedFileRow
                      name={file.originalName}
                      onRemove={() => {
                        save(files.filter((_, position) => position !== index));
                      }}
                    />
                  </li>
                ))}
              </ul>
            ) : null}
            {canAddMore ? (
              <FileDropzone
                // A new key after each upload clears the chosen file, so the same input takes the next one.
                key={files.length}
                id={fieldId(name)}
                name={field.name}
                ref={field.ref}
                accept={formats.map((format) => `.${format}`).join(",")}
                label={label}
                summary={hint}
                summaryId={`${fieldId(name)}-description`}
                progress={progress}
                aria-invalid={Boolean(errorMessage)}
                aria-describedby={describedBy(name, {
                  hasDescription: true,
                  hasError: Boolean(errorMessage),
                })}
                onFile={(file) => {
                  void handleChange(file);
                }}
              />
            ) : (
              <FieldDescription id={`${fieldId(name)}-description`}>{hint}</FieldDescription>
            )}
            {errorMessage ? (
              <FieldError id={`${fieldId(name)}-error`}>{errorMessage}</FieldError>
            ) : null}
          </Field>
        );
      }}
    />
  );
}
