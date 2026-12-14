"use client";

import { useState } from "react";

import { FileDropzone } from "@/components/forms/file-dropzone";
import { SubmitButton } from "@/components/forms/submit-button";
import { UploadedFileRow } from "@/components/forms/uploaded-file-row";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { ApiError, apiPost } from "@/lib/api/client";
import { checkFile, uploadFile, type FileLimits } from "@/lib/api/upload-file";
import {
  formatMegabytes,
  MAX_REQUESTED_DOCUMENTS,
  REQUESTED_DOCUMENTS_FIELD_KEY,
  UPLOAD_RULES,
} from "@/lib/constants/uploads";
import type { UploadedFile } from "@/lib/validations/common";
import type { PublicSubmissionStatus } from "@/server/services/submission.service";

const INPUT_ID = "requested-documents";

interface RequestedDocumentsFormProps {
  /** The reference number and email the applicant looked the submission up with. */
  owner: { referenceNumber: string; email: string };
  formKey: string;
  maxBytes: number;
  onSent: (status: PublicSubmissionStatus) => void;
}

/**
 * Lets the applicant upload the files the office asked for while documents are required. Each file
 * uploads as soon as it is chosen; sending them moves the submission back to Under Review.
 */
export function RequestedDocumentsForm({
  owner,
  formKey,
  maxBytes,
  onSent,
}: RequestedDocumentsFormProps) {
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [progress, setProgress] = useState<number | undefined>();
  const [fieldError, setFieldError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | undefined>();
  const [isSending, setIsSending] = useState(false);
  const { formats, label: formatLabel } = UPLOAD_RULES.SUBMISSION_FILE;
  const limits: FileLimits = { formats, label: formatLabel, maxBytes };
  const hint = `${formatLabel}, up to ${formatMegabytes(maxBytes)} each, at most ${String(MAX_REQUESTED_DOCUMENTS)} files.`;

  const handleFile = async (file: File | undefined) => {
    if (!file) {
      return;
    }
    const problem = checkFile(file, "SUBMISSION_FILE", limits);
    if (problem) {
      setFieldError(problem);
      return;
    }
    setFieldError(undefined);
    setProgress(0);
    try {
      const uploaded = await uploadFile(file, "SUBMISSION_FILE", setProgress, {
        formKey,
        fieldKey: REQUESTED_DOCUMENTS_FIELD_KEY,
      });
      setFiles((current) => [...current, uploaded]);
    } catch (error: unknown) {
      setFieldError(
        error instanceof ApiError ? error.message : "The upload failed. Please try again.",
      );
    } finally {
      setProgress(undefined);
    }
  };

  const handleSubmit = async () => {
    setFormError(undefined);
    if (files.length === 0) {
      setFieldError("Upload at least one file");
      return;
    }
    setIsSending(true);
    try {
      onSent(
        await apiPost<PublicSubmissionStatus>("/submissions/requested-documents", {
          ...owner,
          files,
        }),
      );
    } catch (error: unknown) {
      setFormError(
        error instanceof ApiError
          ? error.message
          : "The files could not be sent. Please try again.",
      );
    } finally {
      setIsSending(false);
    }
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void handleSubmit();
      }}
      noValidate
      className="space-y-6 border-t border-border pt-6"
    >
      <h3 className="text-xl font-bold text-foreground">Upload the documents we asked for</h3>
      {formError ? (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{formError}</AlertDescription>
        </Alert>
      ) : null}
      <Field data-invalid={Boolean(fieldError)}>
        <FieldLabel htmlFor={INPUT_ID}>Files</FieldLabel>
        {files.length > 0 ? (
          <ul className="space-y-2">
            {files.map((file, index) => (
              <li key={file.publicId}>
                <UploadedFileRow
                  name={file.originalName}
                  onRemove={() => {
                    setFiles((current) => current.filter((_, position) => position !== index));
                  }}
                />
              </li>
            ))}
          </ul>
        ) : null}
        {files.length < MAX_REQUESTED_DOCUMENTS ? (
          <FileDropzone
            // A new key after each upload clears the chosen file, so the same input takes the next one.
            key={files.length}
            id={INPUT_ID}
            accept={formats.map((format) => `.${format}`).join(",")}
            label="Files"
            summary={hint}
            summaryId={`${INPUT_ID}-description`}
            progress={progress}
            aria-invalid={Boolean(fieldError)}
            aria-describedby={`${INPUT_ID}-description${fieldError ? ` ${INPUT_ID}-error` : ""}`}
            onFile={(file) => {
              void handleFile(file);
            }}
          />
        ) : null}
        {fieldError ? <FieldError id={`${INPUT_ID}-error`}>{fieldError}</FieldError> : null}
      </Field>
      <SubmitButton isSubmitting={isSending}>Send documents</SubmitButton>
    </form>
  );
}
