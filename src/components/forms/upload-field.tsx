"use client";

import { useState } from "react";
import { Controller, type Control, type FieldValues, type Path } from "react-hook-form";

import { fieldErrorMessage } from "@/components/forms/field-error-message";
import { describedBy, fieldId } from "@/components/forms/field-ids";
import { FileDropzone } from "@/components/forms/file-dropzone";
import { UploadedFileRow } from "@/components/forms/uploaded-file-row";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { ApiError } from "@/lib/api/client";
import { checkFile, uploadFile } from "@/lib/api/upload-file";
import { UPLOAD_RULES, type UploadPurpose } from "@/lib/constants/uploads";
import type { UploadedFile } from "@/lib/validations/common";

interface UploadFieldProps<T extends FieldValues> {
  control: Control<T>;
  name: Path<T>;
  label: string;
  purpose: UploadPurpose;
  description?: string;
}

/**
 * A file input that uploads as soon as a file is chosen, straight to Cloudinary, with progress.
 * The form keeps only the uploaded file's reference; removing it clears the field.
 */
export function UploadField<T extends FieldValues>({
  control,
  name,
  label,
  purpose,
  description,
}: UploadFieldProps<T>) {
  const [progress, setProgress] = useState<number | undefined>();
  const [uploadError, setUploadError] = useState<string | undefined>();
  const hint = description ?? `${UPLOAD_RULES[purpose].label}, up to 5 MB.`;

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const uploaded = field.value as UploadedFile | null | undefined;
        const errorMessage =
          uploadError ?? (fieldState.invalid ? fieldErrorMessage(fieldState.error) : undefined);

        const handleChange = async (file: File | undefined) => {
          if (!file) {
            return;
          }
          const problem = checkFile(file, purpose);
          if (problem) {
            setUploadError(problem);
            return;
          }
          setUploadError(undefined);
          setProgress(0);
          try {
            field.onChange(await uploadFile(file, purpose, setProgress));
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
            {uploaded ? (
              <>
                <UploadedFileRow
                  name={uploaded.originalName}
                  onRemove={() => {
                    // `null`, not `undefined`: react-hook-form reads `undefined` as "use the
                    // default", which would bring a saved file straight back.
                    field.onChange(null);
                  }}
                />
                <FieldDescription id={`${fieldId(name)}-description`}>{hint}</FieldDescription>
              </>
            ) : (
              <FileDropzone
                id={fieldId(name)}
                name={field.name}
                ref={field.ref}
                accept={UPLOAD_RULES[purpose].formats.map((format) => `.${format}`).join(",")}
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
