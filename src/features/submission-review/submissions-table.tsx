"use client";

import Link from "next/link";

import {
  DataTable,
  type DataTableColumn,
  type DataTableSorting,
} from "@/components/portal/data-table";
import { StatusBadge } from "@/components/portal/status-badge";
import { TruncatedText } from "@/components/portal/truncated-text";
import { submissionStatusTone } from "@/lib/constants/submission-workflow";
import { formatDateTime } from "@/lib/format";
import type { SubmissionListItem } from "@/server/repositories/submission.repository";

interface SubmissionsTableProps {
  submissions: SubmissionListItem[];
  sorting: DataTableSorting;
  /** Form titles by key, and each row's option label by submission id (unified forms only). */
  formTitles: Readonly<Record<string, string>>;
  choiceLabels: Readonly<Record<string, string>>;
  /** Each row's status in its office's words, by submission id. */
  statusLabels: Readonly<Record<string, string>>;
  /** Office names by id, shown only to people who see every office. */
  officeNames: Readonly<Record<string, string>> | null;
}

export function SubmissionsTable({
  submissions,
  sorting,
  formTitles,
  choiceLabels,
  statusLabels,
  officeNames,
}: SubmissionsTableProps) {
  const columns: DataTableColumn<SubmissionListItem>[] = [
    {
      id: "reference",
      header: "Reference",
      sortKey: "referenceNumber",
      cell: (submission) => (
        <Link
          href={`/portal/submissions/${submission.id}`}
          className="font-semibold text-navy underline underline-offset-2"
        >
          {submission.referenceNumber}
        </Link>
      ),
    },
    {
      id: "name",
      header: "Applicant",
      sortKey: "name",
      cell: (submission) => submission.applicantName,
    },
    {
      id: "cnic",
      header: "CNIC",
      cell: (submission) => (submission.cnicLast4 ? `…${submission.cnicLast4}` : "None"),
    },
    {
      id: "form",
      header: "Form",
      cell: (submission) => {
        const title = formTitles[submission.formKey] ?? submission.formKey;
        const option = choiceLabels[submission.id];
        // The office has its own column, so the cell shows only the category (or the form's
        // name without its "Department 04 — " prefix); the tooltip keeps the whole title.
        const short = option ?? title.replace(/^.*? — /, "");
        return <TruncatedText text={short} fullText={option ? `${title}: ${option}` : title} />;
      },
    },
    ...(officeNames
      ? [
          {
            id: "office",
            header: "Office",
            isWrapping: true,
            cell: (submission: SubmissionListItem) => officeNames[submission.departmentId] ?? "",
          },
        ]
      : []),
    {
      id: "status",
      header: "Status",
      sortKey: "status",
      cell: (submission) => (
        <StatusBadge
          label={statusLabels[submission.id] ?? submission.status}
          tone={submissionStatusTone(submission.status)}
        />
      ),
    },
    {
      id: "submitted",
      header: "Submitted",
      sortKey: "createdAt",
      cell: (submission) => formatDateTime(submission.createdAt),
    },
  ];
  return (
    <DataTable
      label="Submissions"
      columns={columns}
      rows={submissions}
      getRowId={(submission) => submission.id}
      sorting={sorting}
    />
  );
}
