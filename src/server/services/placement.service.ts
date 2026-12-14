import "server-only";

import { settingsForChoice } from "@/features/forms/form-fields";
import { findFormDefinition } from "@/features/forms/form-registry";
import { PLACEMENT_STATUS_LABELS } from "@/lib/constants/labels";
import { hasPermission } from "@/lib/constants/permissions";
import {
  COMPLETED_STATUS,
  INTERVIEW_STATUS,
  REFERRAL_STATUS,
} from "@/lib/constants/placement-workflow";
import { parseSort } from "@/lib/validations/common";
import type {
  ListPlacementsQuery,
  PlacementCreateInput,
  PlacementNoteInput,
  PlacementStatusChangeInput,
} from "@/lib/validations/placement";
import type { StaffContext } from "@/server/auth/api-session";
import { AppError } from "@/server/http/errors";
import { fromPakistanDateTime, pakistanPeriodStarts, toDayRange } from "@/server/lib/day-range";
import {
  addPlacementNote,
  changePlacementStatus,
  countPlacements,
  createPlacement,
  findPlacementDetail,
  listPlacements,
  placementExists,
  type PlacementCounts,
  type PlacementDetail,
  type PlacementListItem,
} from "@/server/repositories/job-placement.repository";
import {
  findSubmissionDetail,
  findSubmissionIdByReference,
} from "@/server/repositories/submission.repository";
import { recordAudit } from "@/server/services/audit-log.service";
import { canSeeSubmission } from "@/server/services/submission-access";
import { getVacancyForStaff } from "@/server/services/vacancy-management.service";

/*
 * Job Placement Management (Department 02): a registered job seeker matched with a vacancy, the
 * referral, interviews, the employer's feedback and the placement's status. Every change is
 * audit-logged. A record only: it creates no employment, contract or payment.
 */

const ENTITY_TYPE = "JobPlacement";
const NOT_FOUND = "This placement could not be found.";
const STALE_MESSAGE = "This placement was changed by someone else. Reload the page and try again.";
const NOT_A_JOB_SEEKER = "No registered job seeker has this reference number.";

const isObjectId = (id: string) => /^[0-9a-f]{24}$/.test(id);

function assertMay(staff: StaffContext, permission: "placements:manage" | "placements:recommend") {
  if (!hasPermission(staff, permission)) {
    throw new AppError(
      "FORBIDDEN",
      permission === "placements:recommend"
        ? "Only the Director can recommend a placement."
        : "You do not have permission to manage placements.",
    );
  }
}

export function getPlacements(
  query: ListPlacementsQuery,
): Promise<{ items: PlacementListItem[]; total: number }> {
  return listPlacements({
    q: query.q,
    status: query.status,
    vacancyId: query.vacancyId,
    ...toDayRange(query.from, query.to),
    sort: parseSort(query.sort),
    page: query.page,
    pageSize: query.pageSize,
  });
}

export async function getPlacementDetail(id: string): Promise<PlacementDetail> {
  const placement = isObjectId(id) ? await findPlacementDetail(id) : null;
  if (!placement) {
    throw new AppError("NOT_FOUND", NOT_FOUND);
  }
  return placement;
}

/** The job seeker's submission behind a reference number, checked to be a job seeker this person may see. */
async function findCandidate(staff: StaffContext, referenceNumber: string) {
  const fail = () =>
    new AppError("VALIDATION_ERROR", NOT_A_JOB_SEEKER, {
      fieldErrors: { referenceNumber: [NOT_A_JOB_SEEKER] },
    });
  const id = await findSubmissionIdByReference(referenceNumber);
  const submission = id ? await findSubmissionDetail(id) : null;
  if (!submission || !canSeeSubmission(staff, submission)) {
    throw fail();
  }
  const definition = findFormDefinition(submission.formKey);
  const isCandidate =
    definition !== undefined &&
    settingsForChoice(definition, submission.choice ?? undefined).isPlacementCandidate;
  if (!isCandidate || submission.status === "ARCHIVED" || submission.status === "REJECTED") {
    throw fail();
  }
  return submission;
}

/** Matches a registered job seeker with a published vacancy, as Candidate Registered. Audit-logged. */
export async function matchCandidate(
  staff: StaffContext,
  input: PlacementCreateInput,
): Promise<PlacementDetail> {
  assertMay(staff, "placements:manage");
  const candidate = await findCandidate(staff, input.referenceNumber);
  const vacancy = await getVacancyForStaff(input.vacancyId);
  if (vacancy.status === "DRAFT") {
    throw new AppError("VALIDATION_ERROR", "Publish this vacancy before matching candidates.", {
      fieldErrors: { vacancyId: ["Publish this vacancy before matching candidates."] },
    });
  }
  if (await placementExists(candidate.id, vacancy.id)) {
    throw new AppError("CONFLICT", "This job seeker is already matched with this vacancy.");
  }
  const id = await createPlacement(
    {
      candidateSubmissionId: candidate.id,
      referenceNumber: candidate.referenceNumber,
      candidateName: candidate.applicant.name,
      vacancyId: vacancy.id,
      vacancyTitle: vacancy.title,
      employerName: vacancy.employerName,
    },
    { id: staff.id, name: staff.name },
  );
  await recordAudit(staff, {
    action: "placement.created",
    entityType: ENTITY_TYPE,
    entityId: id,
    metadata: { submissionId: candidate.id, vacancyId: vacancy.id },
  });
  return getPlacementDetail(id);
}

/**
 * Moves a placement to any other status with a reason. Referring records when it happened;
 * scheduling an interview records its time and type; completing records the completion date.
 */
export async function changeStatus(
  staff: StaffContext,
  id: string,
  input: PlacementStatusChangeInput,
): Promise<PlacementDetail> {
  assertMay(staff, "placements:manage");
  const placement = await getPlacementDetail(id);
  if (placement.status === input.status) {
    throw new AppError(
      "CONFLICT",
      `This placement is already ${PLACEMENT_STATUS_LABELS[input.status].toLowerCase()}.`,
    );
  }
  const interview =
    input.status === INTERVIEW_STATUS && input.interviewAt && input.interviewType
      ? { at: fromPakistanDateTime(input.interviewAt), type: input.interviewType }
      : undefined;
  const now = new Date();
  const isMoved = await changePlacementStatus(id, {
    from: placement.status,
    to: input.status,
    reason: input.reason,
    actor: { id: staff.id, name: staff.name },
    interview,
    referredAt: input.status === REFERRAL_STATUS && !placement.referredAt ? now : undefined,
    completedAt: input.status === COMPLETED_STATUS ? now : undefined,
  });
  if (!isMoved) {
    throw new AppError("CONFLICT", STALE_MESSAGE);
  }
  await recordAudit(staff, {
    action: "placement.status_changed",
    entityType: ENTITY_TYPE,
    entityId: id,
    metadata: {
      from: placement.status,
      to: input.status,
      reason: input.reason,
      ...(interview
        ? { interviewAt: interview.at.toISOString(), interviewType: interview.type }
        : {}),
    },
  });
  return getPlacementDetail(id);
}

/**
 * Adds an internal note, the employer's feedback, or the Director's placement recommendation (a
 * record only: it creates no financial or institutional commitment). Audit-logged.
 */
export async function addNote(
  staff: StaffContext,
  id: string,
  note: PlacementNoteInput,
): Promise<PlacementDetail> {
  assertMay(staff, note.kind === "RECOMMENDATION" ? "placements:recommend" : "placements:manage");
  await getPlacementDetail(id);
  if (!(await addPlacementNote(id, { id: staff.id, name: staff.name }, note))) {
    throw new AppError("NOT_FOUND", NOT_FOUND);
  }
  await recordAudit(staff, {
    action: "placement.note_added",
    entityType: ENTITY_TYPE,
    entityId: id,
    metadata: { kind: note.kind },
  });
  return getPlacementDetail(id);
}

/** This month's and this year's matches and completed placements, for the overview. */
export function getPlacementCounts(): Promise<PlacementCounts> {
  const { monthStart, yearStart } = pakistanPeriodStarts(new Date());
  return countPlacements(monthStart, yearStart);
}
