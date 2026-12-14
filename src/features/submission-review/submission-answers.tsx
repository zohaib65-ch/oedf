import { ExternalLinkIcon, FileTextIcon } from "lucide-react";
import type { ReactNode } from "react";

import { DetailList } from "@/components/portal/detail-list";
import { PrivateFileLink } from "@/components/portal/private-file-link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { FieldDefinition, FormDefinition } from "@/features/forms/form-definition";
import { sectionsForChoice } from "@/features/forms/form-fields";
import { describeAnswer, googleMapsUrl } from "@/features/forms/form-labels";
import { REQUESTED_DOCUMENTS_FIELD_KEY } from "@/lib/constants/uploads";
import { formatBytes } from "@/lib/format";
import type {
  SubmissionDetail,
  SubmissionFileRecord,
} from "@/server/repositories/submission.repository";

const linkClass =
  "inline-flex items-center gap-1 font-semibold text-navy underline underline-offset-2";

function FileList({ files, label }: { files: SubmissionFileRecord[]; label: string }) {
  return (
    <ul className="space-y-2">
      {files.map((file) => (
        <li key={file.fileId} className="flex flex-wrap items-center justify-between gap-3">
          <span className="flex min-w-0 items-center gap-2">
            <FileTextIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <span className="truncate font-normal">
              {file.originalName}, {file.format.toUpperCase()}, {formatBytes(file.bytes)}
            </span>
          </span>
          <PrivateFileLink fileId={file.fileId} name={`${label}: ${file.originalName}`} />
        </li>
      ))}
    </ul>
  );
}

/** One answer for the detail list; "" when there is none, so the list shows a dash. */
function renderAnswer(field: FieldDefinition, submission: SubmissionDetail): ReactNode {
  if (field.type === "file") {
    const files = submission.files.filter((file) => file.fieldKey === field.key);
    return files.length > 0 ? <FileList files={files} label={field.label} /> : "";
  }
  if (field.type === "location") {
    return submission.location ? (
      <span className="flex flex-wrap items-center gap-3">
        {describeAnswer(field, submission.location)}
        <a
          href={googleMapsUrl(submission.location)}
          target="_blank"
          rel="noopener noreferrer"
          className={linkClass}
        >
          Open in Google Maps
          <ExternalLinkIcon className="size-3.5" aria-hidden="true" />
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      </span>
    ) : (
      ""
    );
  }
  const text = describeAnswer(field, submission.answers[field.key]);
  return text ? <span className="whitespace-pre-line">{text}</span> : "";
}

/** A saved answer as text when its form is gone: plain values as they are, anything else as JSON. */
function savedValueText(value: unknown): string {
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  return JSON.stringify(value);
}

interface SubmissionAnswersProps {
  submission: SubmissionDetail;
  /** Undefined when the form was removed from the site after this submission was sent. */
  definition: FormDefinition | undefined;
}

/**
 * Every answer, section by section as the applicant saw them. Files open through five-minute links
 * whose every opening is audit-logged; the location opens in Google Maps.
 */
export function SubmissionAnswers({ submission, definition }: SubmissionAnswersProps) {
  if (!definition) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Answers</CardTitle>
          <CardDescription>
            This form is no longer on the site, so its answers are shown as saved.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <DetailList
            items={Object.entries(submission.answers).map(([key, value]) => ({
              label: key,
              value: savedValueText(value),
            }))}
          />
          {submission.files.length > 0 ? <FileList files={submission.files} label="File" /> : null}
        </CardContent>
      </Card>
    );
  }
  const requested = submission.files.filter(
    (file) => file.fieldKey === REQUESTED_DOCUMENTS_FIELD_KEY,
  );
  return (
    <>
      {sectionsForChoice(definition, submission.choice ?? undefined).map((section) => (
        <Card key={section.id}>
          <CardHeader>
            <CardTitle>{section.title}</CardTitle>
          </CardHeader>
          <CardContent>
            <DetailList
              items={section.fields.map((field) => ({
                label: field.label,
                value: renderAnswer(field, submission),
              }))}
            />
          </CardContent>
        </Card>
      ))}
      {requested.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>Requested documents</CardTitle>
            <CardDescription>
              Uploaded by the applicant on the status page after documents were requested.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <FileList files={requested} label="Requested document" />
          </CardContent>
        </Card>
      ) : null}
    </>
  );
}
