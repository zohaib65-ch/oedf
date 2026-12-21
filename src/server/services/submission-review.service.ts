import "server-only";

import type {
  FormDefinition,
  InstitutionMapping,
  PublicationMapping,
  VacancyMapping,
} from "@/features/forms/form-definition";
import { listFormFields, settingsForChoice } from "@/features/forms/form-fields";
import { describeAnswer } from "@/features/forms/form-labels";
import { choiceLabel } from "@/features/forms/form-labels";
import { findFormDefinition } from "@/features/forms/form-registry";
import { RECOMMENDATION_KINDS } from "@/lib/constants/enums";
import { MEETING_TYPE_LABELS, SUBMISSION_NOTE_KIND_LABELS } from "@/lib/constants/labels";
import { hasPermission } from "@/lib/constants/permissions";
import {
  meetingStatusOf,
  submissionStatusLabel,
  submissionTransitions,
  type SubmissionStatus,
} from "@/lib/constants/submission-workflow";
import { formatDateTime } from "@/lib/format";
import { parseSort } from "@/lib/validations/common";
import type {
  ListSubmissionsQuery,
  SubmissionNoteInput,
  SubmissionStatusChangeInput,
} from "@/lib/validations/submission";
import type { StaffContext } from "@/server/auth/api-session";
import { withTransaction } from "@/server/db/transaction";
import { sendEmail } from "@/server/email/send-email";
import { MeetingConfirmedEmail } from "@/server/email/templates/meeting-confirmed-email";
import { MoreInformationEmail } from "@/server/email/templates/more-information-email";
import {
  STATUS_UPDATE_EMAIL_STATUSES,
  StatusUpdateEmail,
  statusUpdateSubject,
} from "@/server/email/templates/status-update-email";
import { AppError } from "@/server/http/errors";
import { endOfPakistanDay, fromPakistanDateTime, toDayRange } from "@/server/lib/day-range";
import { findDepartmentContactById } from "@/server/repositories/department.repository";
import {
  awardExistsFor,
  createAward,
  type NewAward,
} from "@/server/repositories/scholarship-award.repository";
import {
  addSubmissionNote as addSubmissionNoteRecord,
  changeSubmissionStatus as changeSubmissionStatusRecord,
  findSubmissionDetail,
  linkSubmissionRecord,
  listSubmissions,
  type SubmissionDetail,
  type SubmissionListItem,
} from "@/server/repositories/submission.repository";
import { recordAudit } from "@/server/services/audit-log.service";
import {
  createSubmittedInstitution,
  type SubmittedInstitution,
} from "@/server/services/institution-management.service";
import {
  publishSubmittedWork,
  type SubmittedWork,
} from "@/server/services/publication-management.service";
import {
  allowedSubmissionMoves,
  canBePublished,
  canDecideSubmission,
  canReviewSubmission,
  canSeeSubmission,
  submissionScopeFor,
} from "@/server/services/submission-access";
import {
  publishSubmittedVacancy,
  type SubmittedVacancy,
} from "@/server/services/vacancy-management.service";

const ENTITY_TYPE = "Submission";
const NOT_FOUND = "This submission could not be found.";
const STALE_MESSAGE = "This submission was changed by someone else. Reload the page and try again.";

/** The list a staff member may see, with the filters, search, sort and page asked for. */
export async function getSubmissions(
  staff: StaffContext,
  query: ListSubmissionsQuery,
): Promise<{ items: SubmissionListItem[]; total: number }> {
  const scope = submissionScopeFor(staff);
  if (!scope) {
    return { items: [], total: 0 };
  }
  const [formKey, choice] = query.category?.split(":") ?? [];
  return listSubmissions({
    scope,
    q: query.q,
    formKey,
    choice,
    status: query.status,
    // Choosing an office only narrows a list that already holds every office.
    departmentId: scope.kind === "ALL" ? query.office : undefined,
    ...toDayRange(query.from, query.to),
    sort: parseSort(query.sort),
    page: query.page,
    pageSize: query.pageSize,
  });
}

/** One submission. Someone who may not see it is told it does not exist. */
async function getSubmissionDetail(staff: StaffContext, id: string): Promise<SubmissionDetail> {
  const submission = /^[0-9a-f]{24}$/.test(id) ? await findSubmissionDetail(id) : null;
  if (!submission || !canSeeSubmission(staff, submission)) {
    throw new AppError("NOT_FOUND", NOT_FOUND);
  }
  return submission;
}

/**
 * One submission, for its page. Opening a confidential one is recorded in the audit log, so the
 * office can see who read it.
 */
export async function openSubmission(staff: StaffContext, id: string): Promise<SubmissionDetail> {
  const submission = await getSubmissionDetail(staff, id);
  if (submission.isConfidential) {
    await recordAudit(staff, {
      action: "submission.opened",
      entityType: ENTITY_TYPE,
      entityId: id,
    });
  }
  return submission;
}

function assertMoveAllowed(
  staff: StaffContext,
  submission: SubmissionDetail,
  definition: FormDefinition | undefined,
  input: SubmissionStatusChangeInput,
): void {
  const office = definition?.office;
  const from = submissionStatusLabel(office, submission.status).toLowerCase();
  const to = submissionStatusLabel(office, input.status).toLowerCase();
  if (!submissionTransitions(office, submission.status).includes(input.status)) {
    throw new AppError("CONFLICT", `A submission that is ${from} cannot move to ${to}.`);
  }
  if (!allowedSubmissionMoves(staff, submission, definition).includes(input.status)) {
    throw new AppError("FORBIDDEN", `You do not have permission to move this submission to ${to}.`);
  }
}

/** Tells the applicant by email which documents are required. Without an email, staff contact them another way. */
async function emailInfoRequest(
  submission: SubmissionDetail,
  definition: FormDefinition | undefined,
  message: string,
): Promise<void> {
  if (!submission.applicant.email) {
    return;
  }
  const office = await findDepartmentContactById(submission.departmentId);
  await sendEmail({
    to: submission.applicant.email,
    subject: `${submissionStatusLabel(definition?.office, "DOCUMENTS_REQUIRED")} (${submission.referenceNumber})`,
    ...(office?.notificationEmail ? { replyTo: office.notificationEmail } : {}),
    template: MoreInformationEmail({
      applicantName: submission.applicant.name,
      officeName: office?.name ?? "The office",
      formTitle: definition?.title ?? "submission",
      referenceNumber: submission.referenceNumber,
      message,
    }),
  });
}

/**
 * What an appeal's page shows of the submission it appeals: its office, category, status and
 * decision history, and a link when this person may open it. Of a confidential original, only the
 * office, category and status.
 */
export interface AppealedSubmission {
  id: string;
  referenceNumber: string;
  officeName: string;
  category: string;
  status: SubmissionStatus;
  canOpen: boolean;
  /** Its status changes, in the order its own page shows them; null for a confidential original. */
  history:
    | {
        at: string;
        from: SubmissionStatus | null;
        to: SubmissionStatus;
        actorName: string;
        reason: string;
      }[]
    | null;
}

export async function getAppealedSubmission(
  staff: StaffContext,
  appeal: SubmissionDetail,
): Promise<AppealedSubmission | null> {
  if (!appeal.appealOfId) {
    return null;
  }
  const original = await findSubmissionDetail(appeal.appealOfId);
  if (!original) {
    return null;
  }
  const office = await findDepartmentContactById(original.departmentId);
  const definition = findFormDefinition(original.formKey);
  return {
    id: original.id,
    referenceNumber: original.referenceNumber,
    officeName: office?.name ?? "",
    category: definition
      ? original.choice
        ? choiceLabel(definition, original.choice)
        : definition.title
      : original.formKey,
    status: original.status,
    canOpen: canSeeSubmission(staff, original),
    history: original.isConfidential
      ? null
      : original.timeline.flatMap((entry) =>
          entry.kind === "STATUS" && entry.to
            ? [
                {
                  at: entry.at,
                  from: entry.from ?? null,
                  to: entry.to,
                  actorName: entry.actorName,
                  reason: entry.text,
                },
              ]
            : [],
        ),
  };
}

/** The agreed meeting when approving a meeting request: required then, and in the future. */
function readMeeting(input: SubmissionStatusChangeInput) {
  const fieldErrors: Record<string, string[]> = {};
  if (!input.meetingAt) {
    fieldErrors.meetingAt = ["Choose the agreed date and time"];
  } else if (fromPakistanDateTime(input.meetingAt) <= new Date()) {
    fieldErrors.meetingAt = ["Choose a time in the future"];
  }
  if (!input.meetingType) {
    fieldErrors.meetingType = ["Choose the meeting type"];
  }
  if (!input.meetingAt || !input.meetingType || Object.keys(fieldErrors).length > 0) {
    throw new AppError("VALIDATION_ERROR", "Give the agreed meeting.", { fieldErrors });
  }
  return { at: fromPakistanDateTime(input.meetingAt), type: input.meetingType };
}

/** Emails the applicant the agreed meeting. Without an email, staff tell them another way. */
async function emailMeeting(
  submission: SubmissionDetail,
  meeting: ReturnType<typeof readMeeting>,
  isScheduled: boolean,
): Promise<void> {
  if (!submission.applicant.email) {
    return;
  }
  const office = await findDepartmentContactById(submission.departmentId);
  const subject = isScheduled
    ? "A meeting has been scheduled"
    : "Your meeting request was approved";
  await sendEmail({
    to: submission.applicant.email,
    subject: `${subject} (${submission.referenceNumber})`,
    ...(office?.notificationEmail ? { replyTo: office.notificationEmail } : {}),
    template: MeetingConfirmedEmail({
      applicantName: submission.applicant.name,
      officeName: office?.name ?? "The office",
      referenceNumber: submission.referenceNumber,
      heading: subject,
      when: formatDateTime(meeting.at.toISOString()),
      meetingType: MEETING_TYPE_LABELS[meeting.type],
    }),
  });
}

/**
 * Emails the applicant their submission's new status. Staff's reason stays internal. Without an
 * email, staff tell them another way.
 */
async function emailStatusUpdate(
  submission: SubmissionDetail,
  definition: FormDefinition | undefined,
  status: SubmissionStatus,
): Promise<void> {
  const emailStatus = STATUS_UPDATE_EMAIL_STATUSES.find((candidate) => candidate === status);
  if (!submission.applicant.email || !emailStatus) {
    return;
  }
  const office = await findDepartmentContactById(submission.departmentId);
  await sendEmail({
    to: submission.applicant.email,
    subject: statusUpdateSubject(emailStatus, submission.referenceNumber, definition?.office),
    ...(office?.notificationEmail ? { replyTo: office.notificationEmail } : {}),
    template: StatusUpdateEmail({
      applicantName: submission.applicant.name,
      officeName: office?.name ?? "The office",
      referenceNumber: submission.referenceNumber,
      status: emailStatus,
      office: definition?.office,
    }),
  });
}

/** The co-authors' names, one per line or separated by commas or semicolons. */
function splitNames(value: unknown): string[] {
  return typeof value === "string"
    ? value
        .split(/[\n,;]+/)
        .map((name) => name.trim())
        .filter(Boolean)
    : [];
}

/** The answer to a field as words (a choice's label, not its value). */
function answerText(definition: FormDefinition, submission: SubmissionDetail, key: string): string {
  const field = listFormFields(definition).find((placed) => placed.field.key === key)?.field;
  return field ? describeAnswer(field, submission.answers[key]).trim() : "";
}

/** What the Publication of a research submission says, credited to its own authors. */
function toSubmittedWork(
  submission: SubmissionDetail,
  definition: FormDefinition,
  mapping: PublicationMapping,
): SubmittedWork {
  const coAuthors = mapping.coAuthors ? splitNames(submission.answers[mapping.coAuthors]) : [];
  const tag = mapping.tag ? answerText(definition, submission, mapping.tag) : "";
  return {
    title: answerText(definition, submission, mapping.title),
    type: mapping.type,
    summary: answerText(definition, submission, mapping.summary),
    authors: [...new Set([submission.applicant.name, ...coAuthors])],
    tags: tag ? [tag] : [],
  };
}

/**
 * The award to record when a scholarship is approved, or undefined when none is due: other moves,
 * other forms, and a scholarship that already has its award (approved before, then restored).
 */
async function readAward(
  staff: StaffContext,
  submission: SubmissionDetail,
  input: SubmissionStatusChangeInput,
  createsAward: boolean,
): Promise<NewAward | undefined> {
  if (input.status !== "APPROVED" || !createsAward || (await awardExistsFor(submission.id))) {
    return undefined;
  }
  if (!hasPermission(staff, "awards:manage")) {
    throw new AppError("FORBIDDEN", "You do not have permission to record scholarship awards.");
  }
  if (!input.award) {
    throw new AppError("VALIDATION_ERROR", "Enter the award's terms.", {
      fieldErrors: { "award.amountPkr": ["Enter the amount in rupees"] },
    });
  }
  return {
    ...input.award,
    submissionId: submission.id,
    referenceNumber: submission.referenceNumber,
    studentName: submission.applicant.name,
  };
}

/**
 * Moves a submission along its status flow and records who, when and why in its history and the
 * audit log, and emails the applicant the new status. Asking for documents emails the message; approving a scholarship records
 * its award; publishing a research submission makes its Publication.
 */
export async function changeSubmissionStatus(
  staff: StaffContext,
  id: string,
  input: SubmissionStatusChangeInput,
): Promise<SubmissionDetail> {
  const submission = await getSubmissionDetail(staff, id);
  const definition = findFormDefinition(submission.formKey);
  assertMoveAllowed(staff, submission, definition, input);
  const settings = definition
    ? settingsForChoice(definition, submission.choice ?? undefined)
    : undefined;
  // A meeting request's approval, or the office's own Meeting Scheduled, records the agreed meeting.
  const isScheduled = input.status === meetingStatusOf(definition?.office);
  const meeting =
    isScheduled || (input.status === "APPROVED" && settings?.meeting)
      ? readMeeting(input)
      : undefined;

  const change = {
    from: submission.status,
    to: input.status,
    reason: input.reason,
    actor: { id: staff.id, name: staff.name },
    infoRequest: input.message,
    meeting,
  };
  const award = await readAward(staff, submission, input, settings?.createsAward === true);
  const publication = settings?.publication;
  if (award) {
    // The award and the move to Approved are saved together, or neither is.
    const awardId = await withTransaction(async (session) => {
      if (!(await changeSubmissionStatusRecord(id, change, session))) {
        throw new AppError("CONFLICT", STALE_MESSAGE);
      }
      return createAward(award, session);
    });
    await recordAudit(staff, {
      action: "scholarship_award.created",
      entityType: "ScholarshipAward",
      entityId: awardId,
      metadata: { submissionId: id },
    });
  } else if (input.status === "PUBLISHED" && definition && publication) {
    // The Publication and the move to Published are saved together, or neither is.
    await publishSubmittedWork(
      staff,
      toSubmittedWork(submission, definition, publication),
      async (publicationId, session) => {
        if (!(await changeSubmissionStatusRecord(id, { ...change, publicationId }, session))) {
          throw new AppError("CONFLICT", STALE_MESSAGE);
        }
      },
    );
  } else if (!(await changeSubmissionStatusRecord(id, change))) {
    throw new AppError("CONFLICT", STALE_MESSAGE);
  }
  await recordAudit(staff, {
    action: "submission.status_changed",
    entityType: ENTITY_TYPE,
    entityId: id,
    metadata: {
      from: submission.status,
      to: input.status,
      reason: input.reason,
      ...(meeting ? { meetingAt: meeting.at.toISOString(), meetingType: meeting.type } : {}),
    },
  });
  if (input.status === "DOCUMENTS_REQUIRED" && input.message) {
    await emailInfoRequest(submission, definition, input.message);
  }
  if (meeting) {
    await emailMeeting(submission, meeting, isScheduled);
  } else {
    await emailStatusUpdate(submission, definition, input.status);
  }
  return getSubmissionDetail(staff, id);
}

const isRecommendationKind = (
  kind: SubmissionNoteInput["kind"],
): kind is (typeof RECOMMENDATION_KINDS)[number] =>
  RECOMMENDATION_KINDS.some((candidate) => candidate === kind);

function rejectKind(message: string): never {
  throw new AppError("VALIDATION_ERROR", message, { fieldErrors: { kind: [message] } });
}

/**
 * Reviews are for research submissions only. A recommendation (appointment, placement, initiative
 * or proposal) is for the options that take that kind, by someone who may decide on them; it is a
 * record only and commits OEDF to nothing.
 */
function assertNoteKindAllowed(
  staff: StaffContext,
  submission: SubmissionDetail,
  kind: SubmissionNoteInput["kind"],
): void {
  const definition = findFormDefinition(submission.formKey);
  if (isRecommendationKind(kind)) {
    const settings = definition
      ? settingsForChoice(definition, submission.choice ?? undefined)
      : undefined;
    if (settings?.recommendation !== kind) {
      rejectKind(
        `This submission does not take a ${SUBMISSION_NOTE_KIND_LABELS[kind].toLowerCase()}.`,
      );
    }
    if (!canDecideSubmission(staff, submission)) {
      throw new AppError("FORBIDDEN", "Only the office's Director can record a recommendation.");
    }
  } else if (kind !== "NOTE" && !canBePublished(definition, submission.choice)) {
    rejectKind("Only research submissions take a review.");
  }
}

/**
 * Adds an internal note, a research submission's academic or editorial review, or the Director's
 * recommendation. Not possible on an archived submission.
 */
export async function addSubmissionNote(
  staff: StaffContext,
  id: string,
  note: SubmissionNoteInput,
): Promise<SubmissionDetail> {
  const submission = await getSubmissionDetail(staff, id);
  if (!canReviewSubmission(staff, submission)) {
    throw new AppError("FORBIDDEN", "You do not have permission to add notes to this submission.");
  }
  if (submission.status === "ARCHIVED" || submission.status === "CLOSED") {
    throw new AppError("CONFLICT", "Restore or reopen this submission before adding a note.");
  }
  assertNoteKindAllowed(staff, submission, note.kind);
  if (!(await addSubmissionNoteRecord(id, { id: staff.id, name: staff.name }, note))) {
    throw new AppError("CONFLICT", STALE_MESSAGE);
  }
  await recordAudit(staff, {
    action: "submission.note_added",
    entityType: ENTITY_TYPE,
    entityId: id,
    metadata: { kind: note.kind },
  });
  return getSubmissionDetail(staff, id);
}

/** The statuses in which an employer's vacancy may be published: the office has verified it. */
const VACANCY_READY_STATUSES: readonly SubmissionStatus[] = ["VERIFIED", "APPROVED"];

/** "Label: answer" for each answered field, one per line; bullets when `asList`. */
function answerLines(
  definition: FormDefinition,
  submission: SubmissionDetail,
  keys: readonly string[],
  asList: boolean,
): string {
  const fields = listFormFields(definition);
  return keys
    .map((key) => {
      const label = fields.find((placed) => placed.field.key === key)?.field.label ?? key;
      const answer = answerText(definition, submission, key);
      return answer ? `${asList ? "- " : ""}${label}: ${answer}` : "";
    })
    .filter(Boolean)
    .join("\n");
}

/** The vacancy an employer's registration describes, or a message saying why it cannot be. */
function toSubmittedVacancy(
  submission: SubmissionDetail,
  definition: FormDefinition,
  mapping: VacancyMapping,
): SubmittedVacancy {
  const employmentType =
    mapping.employmentTypes[String(submission.answers[mapping.employmentType])];
  const deadlineAnswer = submission.answers[mapping.deadline];
  const deadlineDay = typeof deadlineAnswer === "string" ? deadlineAnswer : "";
  if (!employmentType || !/^\d{4}-\d{2}-\d{2}$/.test(deadlineDay)) {
    throw new AppError(
      "CONFLICT",
      "This registration does not describe a vacancy that can be published.",
    );
  }
  const deadline = endOfPakistanDay(deadlineDay);
  if (deadline.getTime() < Date.now()) {
    throw new AppError(
      "CONFLICT",
      "The employer's application deadline has passed. Agree a new one with them and add the vacancy in Vacancies.",
    );
  }
  const details = answerLines(definition, submission, mapping.details, false);
  return {
    title: answerText(definition, submission, mapping.title),
    employerName: answerText(definition, submission, mapping.employer),
    city: answerText(definition, submission, mapping.city),
    employmentType,
    description: [answerText(definition, submission, mapping.description), details]
      .filter(Boolean)
      .join("\n\n"),
    requirements: answerLines(definition, submission, mapping.requirements, true),
    deadline,
    departmentId: submission.departmentId,
    submissionId: submission.id,
  };
}

/**
 * Publishes the vacancy of an employer's registration on /careers, under the employer's name, once
 * the office has verified or approved it. One vacancy per registration; job seekers then apply to
 * it as to any vacancy. Only someone who may publish vacancies (the Director) can.
 */
export async function publishSubmissionVacancy(
  staff: StaffContext,
  id: string,
): Promise<SubmissionDetail> {
  const submission = await getSubmissionDetail(staff, id);
  const definition = findFormDefinition(submission.formKey);
  const mapping = definition
    ? settingsForChoice(definition, submission.choice ?? undefined).vacancy
    : undefined;
  if (!definition || !mapping) {
    throw new AppError("CONFLICT", "Only an employer's registration has a vacancy to publish.");
  }
  if (!VACANCY_READY_STATUSES.includes(submission.status)) {
    throw new AppError("CONFLICT", "Verify or approve the employer before publishing its vacancy.");
  }
  if (submission.vacancyId) {
    throw new AppError("CONFLICT", "This registration's vacancy is already published.");
  }
  const vacancyId = await publishSubmittedVacancy(
    staff,
    toSubmittedVacancy(submission, definition, mapping),
    async (created, session) => {
      if (!(await linkSubmissionRecord(id, "vacancyId", created, session))) {
        throw new AppError("CONFLICT", STALE_MESSAGE);
      }
    },
  );
  await recordAudit(staff, {
    action: "submission.vacancy_published",
    entityType: ENTITY_TYPE,
    entityId: id,
    metadata: { vacancyId },
  });
  return getSubmissionDetail(staff, id);
}

/** Whether the detail page offers "Publish vacancy": an unpublished, verified employer's registration. */
export function canPublishSubmissionVacancy(
  staff: StaffContext,
  submission: SubmissionDetail,
  definition: FormDefinition | undefined,
): boolean {
  return (
    definition !== undefined &&
    settingsForChoice(definition, submission.choice ?? undefined).vacancy !== undefined &&
    VACANCY_READY_STATUSES.includes(submission.status) &&
    submission.vacancyId === null &&
    hasPermission(staff, "vacancies:publish")
  );
}

/** The institution an approved branch or affiliation application describes. */
function toSubmittedInstitution(
  submission: SubmissionDetail,
  definition: FormDefinition,
  mapping: InstitutionMapping,
): SubmittedInstitution {
  const type = mapping.types[String(submission.answers[mapping.type])];
  if (!type) {
    throw new AppError("CONFLICT", "This application does not describe an institution.");
  }
  return {
    name: answerText(definition, submission, mapping.name),
    type,
    city: answerText(definition, submission, mapping.district),
    address: answerText(definition, submission, mapping.address),
    submissionId: submission.id,
  };
}

/**
 * Creates an Institution record (Proposed, not public) from an approved branch or affiliation
 * application: its name, type, address and district. One per application; staff complete the
 * record in Institutions. Only the Director can.
 */
export async function createSubmissionInstitution(
  staff: StaffContext,
  id: string,
): Promise<SubmissionDetail> {
  const submission = await getSubmissionDetail(staff, id);
  const definition = findFormDefinition(submission.formKey);
  const mapping = definition
    ? settingsForChoice(definition, submission.choice ?? undefined).institution
    : undefined;
  if (!definition || !mapping) {
    throw new AppError(
      "CONFLICT",
      "Only a branch or affiliation application becomes an institution.",
    );
  }
  if (submission.status !== "APPROVED") {
    throw new AppError("CONFLICT", "Approve the application before creating its institution.");
  }
  if (submission.institutionId) {
    throw new AppError("CONFLICT", "This application's institution has already been created.");
  }
  const institutionId = await createSubmittedInstitution(
    staff,
    toSubmittedInstitution(submission, definition, mapping),
    async (created, session) => {
      if (!(await linkSubmissionRecord(id, "institutionId", created, session))) {
        throw new AppError("CONFLICT", STALE_MESSAGE);
      }
    },
  );
  await recordAudit(staff, {
    action: "submission.institution_created",
    entityType: ENTITY_TYPE,
    entityId: id,
    metadata: { institutionId },
  });
  return getSubmissionDetail(staff, id);
}

/** Whether the detail page offers "Create institution": an approved application without one yet. */
export function canCreateSubmissionInstitution(
  staff: StaffContext,
  submission: SubmissionDetail,
  definition: FormDefinition | undefined,
): boolean {
  return (
    definition !== undefined &&
    settingsForChoice(definition, submission.choice ?? undefined).institution !== undefined &&
    submission.status === "APPROVED" &&
    submission.institutionId === null &&
    hasPermission(staff, "institutions:publish")
  );
}
