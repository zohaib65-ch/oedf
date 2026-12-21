import "server-only";

import type { FormDefinition } from "@/features/forms/form-definition";
import { settingsForChoice } from "@/features/forms/form-fields";
import { hasPermission } from "@/lib/constants/permissions";
import {
  isDecisionMove,
  submissionTransitions,
  type SubmissionStatus,
} from "@/lib/constants/submission-workflow";
import type { StaffContext } from "@/server/auth/api-session";
import type { SubmissionScope } from "@/server/repositories/submission.repository";

/**
 * Who may do what with a submission (docs/architecture.md, "Submissions"):
 * - see: anyone in the owning office and Super Admin; the CEO Office sees every office's
 *   submissions except confidential ones. Opening a confidential one is audit-logged;
 * - review (start a review, request documents, mark verified, add notes): the owning office's
 *   Staff and Director, and Super Admin;
 * - decide (approve, reject, waitlist, complete, publish, archive, restore, and recommend a
 *   teacher's appointment): the owning office's Director, and Super Admin. In the CEO Office, its
 *   own CEO Office accounts decide; in the Office of the President, the President.
 */

const DECIDING_ROLES: ReadonlySet<StaffContext["role"]> = new Set([
  "SUPER_ADMIN",
  "CEO_OFFICE",
  "PRESIDENT",
  "DIRECTOR",
]);

interface OwnedSubmission {
  departmentId: string;
  isConfidential: boolean;
}

const isOwnOffice = (staff: StaffContext, submission: OwnedSubmission) =>
  staff.departmentId !== null && staff.departmentId === submission.departmentId;

const isSuperAdmin = (staff: StaffContext) => staff.role === "SUPER_ADMIN";

/** The list scope of a staff member, or null when they belong to no office and see nothing. */
export function submissionScopeFor(staff: StaffContext): SubmissionScope | null {
  if (isSuperAdmin(staff) || staff.role === "CEO_OFFICE") {
    return {
      kind: "ALL",
      ownDepartmentId: staff.departmentId,
      includeConfidential: isSuperAdmin(staff),
    };
  }
  return staff.departmentId ? { kind: "OFFICE", departmentId: staff.departmentId } : null;
}

export function canSeeSubmission(staff: StaffContext, submission: OwnedSubmission): boolean {
  if (!hasPermission(staff, "submissions:read")) {
    return false;
  }
  return (
    isOwnOffice(staff, submission) ||
    isSuperAdmin(staff) ||
    (staff.role === "CEO_OFFICE" && !submission.isConfidential)
  );
}

export function canReviewSubmission(staff: StaffContext, submission: OwnedSubmission): boolean {
  if (!hasPermission(staff, "submissions:review")) {
    return false;
  }
  return isOwnOffice(staff, submission) || isSuperAdmin(staff);
}

export function canDecideSubmission(staff: StaffContext, submission: OwnedSubmission): boolean {
  if (!hasPermission(staff, "submissions:decide")) {
    return false;
  }
  return isSuperAdmin(staff) || (isOwnOffice(staff, submission) && DECIDING_ROLES.has(staff.role));
}

/** Whether a submission sent with this choice can be published as a Publication. */
export function canBePublished(
  definition: FormDefinition | undefined,
  choice: string | null,
): boolean {
  return (
    definition !== undefined &&
    settingsForChoice(definition, choice ?? undefined).publication !== undefined
  );
}

/**
 * The moves this person may make now. The detail page shows these; the service checks them again
 * before writing. Published is offered only for a form (or option) with a publication mapping.
 */
export function allowedSubmissionMoves(
  staff: StaffContext,
  submission: OwnedSubmission & { status: SubmissionStatus; choice: string | null },
  definition: FormDefinition | undefined,
): SubmissionStatus[] {
  const mayReview = canReviewSubmission(staff, submission);
  const mayDecide = canDecideSubmission(staff, submission);
  const mayPublish = canBePublished(definition, submission.choice);
  return submissionTransitions(definition?.office, submission.status).filter((to) => {
    if (to === "PUBLISHED" && !mayPublish) {
      return false;
    }
    return isDecisionMove(submission.status, to) ? mayDecide : mayReview;
  });
}
