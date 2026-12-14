import "server-only";

import {
  categoryFilterValue,
  listAllForms,
  listFormCategories,
  listOfficeForms,
} from "@/features/forms/form-registry";
import { hasPermission } from "@/lib/constants/permissions";
import type { StaffContext } from "@/server/auth/api-session";
import { pakistanPeriodStarts } from "@/server/lib/day-range";
import {
  countAwaitingAcknowledgement,
  countCandidatesToScreen,
  countOpenVacancies,
  countOverdueDirectives,
  countRenewalsDue,
  countUnreadMessages,
} from "@/server/repositories/dashboard.repository";
import type { PlacementCounts } from "@/server/repositories/job-placement.repository";
import {
  countSubmissionsByCategory,
  countSubmissionsByMonth,
  countSubmissionsSince,
  countSubmissionsWithStatus,
  type MonthlySubmissions,
  type SubmissionScope,
} from "@/server/repositories/submission.repository";
import { getPlacementCounts } from "@/server/services/placement.service";
import { submissionScopeFor } from "@/server/services/submission-access";

const CHART_MONTHS = 12;
const WEEK_MS = 7 * 86_400_000;
const OFFICE_WIDE_ROLES = new Set(["SUPER_ADMIN", "CEO_OFFICE"]);

interface DashboardMetric {
  key: string;
  label: string;
  value: number;
  /** Set when the figure needs attention, for example overdue directives. */
  isAlert?: boolean;
  /** The list behind the figure, when there is one. */
  href?: string;
}

/** Submissions in one category (a form, or one option of a unified form), this month and this year. */
interface CategoryCount {
  key: string;
  label: string;
  thisMonth: number;
  thisYear: number;
  /** The submissions list filtered to the category. */
  href: string;
}

export interface DashboardSummary {
  scope: "ALL_OFFICES" | "OWN_OFFICE";
  metrics: DashboardMetric[];
  submissionsByMonth: MonthlySubmissions[] | null;
  submissionsByCategory: CategoryCount[] | null;
  /** Job placements matched and completed, for those who see Job Placement Management. */
  placements: PlacementCounts | null;
}

/**
 * Every category this person can see, with this month's and this year's counts (Pakistan time),
 * zeros included. Confidential categories of other offices are left out for the CEO Office.
 */
async function getCategoryCounts(
  staff: StaffContext,
  scope: SubmissionScope,
  { monthStart, yearStart }: { monthStart: Date; yearStart: Date },
): Promise<CategoryCount[]> {
  const forms =
    scope.kind === "ALL"
      ? listAllForms()
      : staff.departmentCode
        ? listOfficeForms(staff.departmentCode)
        : [];
  const categories = listFormCategories(forms).filter(
    (category) =>
      scope.kind !== "ALL" ||
      scope.includeConfidential ||
      !category.isConfidential ||
      findFormOffice(forms, category.formKey) === staff.departmentCode,
  );
  const rows = await countSubmissionsByCategory(scope, monthStart, yearStart);
  return categories.map((category) => {
    const row = rows.find(
      (candidate) =>
        candidate.formKey === category.formKey &&
        (category.choice === undefined || candidate.choice === category.choice),
    );
    const key = categoryFilterValue(category);
    return {
      key,
      label: category.label,
      thisMonth: row?.thisMonth ?? 0,
      thisYear: row?.thisYear ?? 0,
      href: `/portal/submissions?category=${encodeURIComponent(key)}`,
    };
  });
}

function findFormOffice(forms: readonly { key: string; office: string }[], formKey: string) {
  return forms.find((form) => form.key === formKey)?.office;
}

/** Counts and chart data for what this person's role and office may see. */
export async function getDashboardSummary(staff: StaffContext): Promise<DashboardSummary> {
  const isOfficeWide = OFFICE_WIDE_ROLES.has(staff.role);
  const officeId = isOfficeWide ? null : staff.departmentId;
  // A member of an office without an office would otherwise see every office's figures.
  const hasScope = isOfficeWide || officeId !== null;
  const can = (permission: Parameters<typeof hasPermission>[1]) => hasPermission(staff, permission);

  const lookups: Promise<DashboardMetric>[] = [];
  const add = (
    key: string,
    label: string,
    count: Promise<number>,
    options: { isAlertWhenPositive?: boolean; href?: string } = {},
  ) =>
    lookups.push(
      count.then((value) => ({
        key,
        label,
        value,
        ...(options.isAlertWhenPositive && value > 0 ? { isAlert: true } : {}),
        ...(options.href ? { href: options.href } : {}),
      })),
    );

  // The same scope as the submissions list: an office's own, or every office's for office-wide roles.
  const submissionScope = can("submissions:read") ? submissionScopeFor(staff) : null;
  if (submissionScope) {
    add(
      "newSubmissions",
      "Submissions this week",
      countSubmissionsSince(submissionScope, new Date(Date.now() - WEEK_MS)),
      { href: "/portal/submissions" },
    );
    add(
      "submissionsToReview",
      "Submissions waiting for review",
      countSubmissionsWithStatus(submissionScope, "SUBMITTED"),
      { href: "/portal/submissions?status=SUBMITTED" },
    );
  }
  if (can("awards:read")) {
    add("renewalsDue", "Scholarship renewals due in 30 days", countRenewalsDue());
  }
  if (can("vacancies:read")) {
    add("openVacancies", "Open vacancies", countOpenVacancies());
  }
  if (can("job-applications:read")) {
    add("candidatesToScreen", "Candidates to screen", countCandidatesToScreen());
  }
  if (hasScope && can("directives:read")) {
    add(
      "awaitingAcknowledgement",
      "Directives awaiting acknowledgement",
      countAwaitingAcknowledgement(officeId),
      { href: "/portal/directives?status=PENDING_ACKNOWLEDGEMENT" },
    );
    add("overdueDirectives", "Overdue directives", countOverdueDirectives(officeId), {
      isAlertWhenPositive: true,
      href: "/portal/directives?show=OVERDUE",
    });
  }
  if (hasScope && can("messages:read")) {
    add("unreadMessages", "Unread messages", countUnreadMessages(officeId), {
      href: "/portal/messages?status=NEW",
    });
  }

  const periods = pakistanPeriodStarts(new Date());
  const [metrics, submissionsByMonth, submissionsByCategory, placements] = await Promise.all([
    Promise.all(lookups),
    submissionScope
      ? countSubmissionsByMonth(submissionScope, CHART_MONTHS)
      : Promise.resolve(null),
    submissionScope ? getCategoryCounts(staff, submissionScope, periods) : Promise.resolve(null),
    can("placements:read") ? getPlacementCounts() : Promise.resolve(null),
  ]);
  return {
    scope: isOfficeWide ? "ALL_OFFICES" : "OWN_OFFICE",
    metrics,
    submissionsByMonth,
    submissionsByCategory,
    placements,
  };
}
