import "server-only";

import { choiceLabel } from "@/features/forms/form-labels";
import { findFormDefinition } from "@/features/forms/form-registry";
import { JOB_APPLICATION_STATUS_LABELS, PLACEMENT_STATUS_LABELS } from "@/lib/constants/labels";
import { hasPermission, type Permission } from "@/lib/constants/permissions";
import { submissionStatusLabel } from "@/lib/constants/submission-workflow";
import type { ListJobApplicationsQuery } from "@/lib/validations/job-application-review";
import type { ListPlacementsQuery } from "@/lib/validations/placement";
import type { ListSubmissionsQuery } from "@/lib/validations/submission";
import type { StaffContext } from "@/server/auth/api-session";
import { AppError } from "@/server/http/errors";
import { toCsv } from "@/server/lib/csv";
import { toPakistanDateTime, toPakistanDay } from "@/server/lib/day-range";
import { listDepartmentsForStaff } from "@/server/repositories/department.repository";
import { recordAudit } from "@/server/services/audit-log.service";
import { getJobApplications } from "@/server/services/job-application-review.service";
import { getPlacements } from "@/server/services/placement.service";
import { getSubmissions } from "@/server/services/submission-review.service";

/** A larger export is refused; narrowing the filters keeps the file useful and the server quick. */
const MAX_EXPORT_ROWS = 5000;

export interface CsvExport {
  fileName: string;
  csv: string;
}

/** Exports are about a list, not one record. */
const LIST_ENTITY_ID = "list";

const dateTime = (iso: string) => toPakistanDateTime(new Date(iso)).replace("T", " ");

function assertMayExport(staff: StaffContext, permission: Permission): void {
  if (!hasPermission(staff, permission)) {
    throw new AppError("FORBIDDEN", "You do not have permission to export this list.");
  }
}

function assertNotTooLarge(total: number): void {
  if (total > MAX_EXPORT_ROWS) {
    throw new AppError(
      "VALIDATION_ERROR",
      `This list has ${String(total)} rows. Narrow the filters to ${String(MAX_EXPORT_ROWS)} or fewer to export it.`,
    );
  }
}

/** Only the filters that were used, for the audit log. */
function usedFilters(filters: Record<string, string | undefined>): string {
  return Object.entries(filters)
    .filter(([, value]) => value)
    .map(([key, value]) => `${key}=${value ?? ""}`)
    .join(", ");
}

/**
 * The filtered submissions list as CSV, in the list's order, for what this person may see. It has
 * the list's columns only: no CNIC or contact details. Every export is recorded in the audit log.
 */
export async function exportSubmissions(
  staff: StaffContext,
  query: ListSubmissionsQuery,
): Promise<CsvExport> {
  assertMayExport(staff, "submissions:export");
  const officeNames = new Map(
    (await listDepartmentsForStaff()).map((office) => [office.id, office.name]),
  );
  const { items, total } = await getSubmissions(staff, {
    ...query,
    page: 1,
    pageSize: MAX_EXPORT_ROWS,
  });
  assertNotTooLarge(total);
  await recordAudit(staff, {
    action: "submissions.exported",
    entityType: "Submission",
    entityId: LIST_ENTITY_ID,
    metadata: {
      rows: String(items.length),
      filters: usedFilters({
        q: query.q,
        category: query.category,
        status: query.status,
        office: query.office,
        from: query.from,
        to: query.to,
      }),
    },
  });
  return {
    fileName: `submissions-${toPakistanDay(new Date())}.csv`,
    csv: toCsv(
      ["Reference", "Form", "Option", "Office", "Status", "Applicant", "Submitted (PKT)"],
      items.map((item) => {
        const definition = findFormDefinition(item.formKey);
        return [
          item.referenceNumber,
          definition?.title ?? item.formKey,
          definition && item.choice ? choiceLabel(definition, item.choice) : null,
          officeNames.get(item.departmentId) ?? null,
          submissionStatusLabel(definition?.office, item.status),
          item.applicantName,
          dateTime(item.createdAt),
        ];
      }),
    ),
  };
}

/** The filtered job applications list as CSV, without CNIC or contact details. Audit-logged. */
export async function exportJobApplications(
  staff: StaffContext,
  query: ListJobApplicationsQuery,
): Promise<CsvExport> {
  assertMayExport(staff, "job-applications:export");
  const { items, total } = await getJobApplications({
    ...query,
    page: 1,
    pageSize: MAX_EXPORT_ROWS,
  });
  assertNotTooLarge(total);
  await recordAudit(staff, {
    action: "job_applications.exported",
    entityType: "JobApplication",
    entityId: LIST_ENTITY_ID,
    metadata: {
      rows: String(items.length),
      filters: usedFilters({
        q: query.q,
        vacancyId: query.vacancyId,
        status: query.status,
        view: query.view,
      }),
    },
  });
  return {
    fileName: `job-applications-${toPakistanDay(new Date())}.csv`,
    csv: toCsv(
      ["Reference", "Status", "Candidate", "City", "Vacancy", "Interview (PKT)", "Received (PKT)"],
      items.map((item) => [
        item.referenceNumber,
        JOB_APPLICATION_STATUS_LABELS[item.status],
        item.candidateName,
        item.city,
        item.vacancyTitle,
        item.interviewAt ? dateTime(item.interviewAt) : null,
        dateTime(item.createdAt),
      ]),
    ),
  };
}

/** The filtered job placements list as CSV, without CNIC or contact details. Audit-logged. */
export async function exportPlacements(
  staff: StaffContext,
  query: ListPlacementsQuery,
): Promise<CsvExport> {
  assertMayExport(staff, "placements:export");
  const { items, total } = await getPlacements({ ...query, page: 1, pageSize: MAX_EXPORT_ROWS });
  assertNotTooLarge(total);
  await recordAudit(staff, {
    action: "placements.exported",
    entityType: "JobPlacement",
    entityId: LIST_ENTITY_ID,
    metadata: {
      rows: String(items.length),
      filters: usedFilters({
        q: query.q,
        status: query.status,
        vacancyId: query.vacancyId,
        from: query.from,
        to: query.to,
      }),
    },
  });
  return {
    fileName: `placements-${toPakistanDay(new Date())}.csv`,
    csv: toCsv(
      [
        "Job seeker reference",
        "Candidate",
        "Vacancy",
        "Employer",
        "Status",
        "Latest interview (PKT)",
        "Matched (PKT)",
        "Last changed (PKT)",
      ],
      items.map((item) => [
        item.referenceNumber,
        item.candidateName,
        item.vacancyTitle,
        item.employerName || null,
        PLACEMENT_STATUS_LABELS[item.status],
        item.interviewAt ? dateTime(item.interviewAt) : null,
        dateTime(item.createdAt),
        dateTime(item.updatedAt),
      ]),
    ),
  };
}
