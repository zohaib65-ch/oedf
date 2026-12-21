import { ClipboardListIcon } from "lucide-react";
import type { Metadata } from "next";

import { ExportCsvButton } from "@/components/portal/export-csv-button";
import { ForbiddenView } from "@/components/portal/forbidden-view";
import { PageHeader } from "@/components/portal/page-header";
import { PortalPagination } from "@/components/portal/portal-pagination";
import { EmptyState } from "@/components/shared/empty-state";
import { choiceLabel } from "@/features/forms/form-labels";
import {
  findFormDefinition,
  listAllForms,
  listCategoryFilters,
  listOfficeForms,
} from "@/features/forms/form-registry";
import { SubmissionsFilter } from "@/features/submission-review/submissions-filter";
import { SubmissionsTable } from "@/features/submission-review/submissions-table";
import { hasPermission } from "@/lib/constants/permissions";
import { officeStatuses, submissionStatusLabel } from "@/lib/constants/submission-workflow";
import { buildHref } from "@/lib/query-string";
import { listSubmissionsQuerySchema } from "@/lib/validations/submission";
import { checkPagePermission } from "@/server/auth/session";
import { getDepartments } from "@/server/services/department.service";
import { submissionScopeFor } from "@/server/services/submission-access";
import { getSubmissions } from "@/server/services/submission-review.service";

export const metadata: Metadata = { title: "Submissions" };

const BASE_PATH = "/portal/submissions";

export default async function SubmissionsPage({ searchParams }: PageProps<"/portal/submissions">) {
  const access = await checkPagePermission("submissions:read");
  if (!access.isAllowed) {
    return <ForbiddenView />;
  }
  const { staff } = access;
  const query = listSubmissionsQuerySchema.parse(await searchParams);
  const [{ items, total }, offices] = await Promise.all([
    getSubmissions(staff, query),
    getDepartments(),
  ]);
  const scope = submissionScopeFor(staff);
  const seesEveryOffice = scope?.kind === "ALL";
  const ownOffice = offices.find((office) => office.id === staff.departmentId);
  // The category filter lists only forms whose submissions this person can see.
  const forms = seesEveryOffice ? listAllForms() : ownOffice ? listOfficeForms(ownOffice.code) : [];
  const officeNames = seesEveryOffice
    ? Object.fromEntries(offices.map((office) => [office.id, office.name]))
    : null;
  const choiceLabels: Record<string, string> = {};
  const statusLabels: Record<string, string> = {};
  for (const item of items) {
    const definition = findFormDefinition(item.formKey);
    if (definition && item.choice) {
      choiceLabels[item.id] = choiceLabel(definition, item.choice);
    }
    statusLabels[item.id] = submissionStatusLabel(definition?.office, item.status);
  }
  // The status filter speaks the office's own words when the list is one office's.
  const listedOffice = seesEveryOffice
    ? offices.find((office) => office.id === query.office)?.code
    : ownOffice?.code;
  const statusOptions = officeStatuses(listedOffice).map((status) => ({
    value: status,
    label: submissionStatusLabel(listedOffice, status),
  }));
  const params = {
    q: query.q,
    category: query.category,
    status: query.status,
    office: query.office,
    from: query.from,
    to: query.to,
  };

  return (
    <>
      <PageHeader
        title="Submissions"
        description={
          seesEveryOffice
            ? `Forms sent to every office${scope.includeConfidential ? "" : ", except confidential ones"}. Lists show only the last four CNIC digits.`
            : "Forms sent to your office. Lists show only the last four CNIC digits."
        }
        actions={
          hasPermission(staff, "submissions:export") ? (
            <ExportCsvButton
              href={buildHref("/api/v1/submissions/export", { ...params, sort: query.sort })}
            />
          ) : null
        }
      />
      <SubmissionsFilter
        query={query}
        categories={listCategoryFilters(forms)}
        statuses={statusOptions}
        offices={
          seesEveryOffice
            ? offices.map((office) => ({ value: office.id, label: office.name }))
            : null
        }
      />
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {total === 1 ? "1 submission" : `${String(total)} submissions`}
      </p>
      {items.length === 0 ? (
        <EmptyState
          icon={ClipboardListIcon}
          title="No submissions found"
          description="Nothing matches these filters. Clear them to see every submission you can open."
        />
      ) : (
        <SubmissionsTable
          submissions={items}
          sorting={{ basePath: BASE_PATH, sort: query.sort, params }}
          formTitles={Object.fromEntries(listAllForms().map((form) => [form.key, form.title]))}
          choiceLabels={choiceLabels}
          statusLabels={statusLabels}
          officeNames={officeNames}
        />
      )}
      <PortalPagination
        page={query.page}
        pageSize={query.pageSize}
        total={total}
        getHref={(page) => buildHref(BASE_PATH, { ...params, sort: query.sort, page })}
      />
    </>
  );
}
