import "server-only";
import mongoose, { type ClientSession, type PipelineStage } from "mongoose";

import type { MEETING_TYPES, SUBMISSION_NOTE_KINDS } from "@/lib/constants/enums";
import type { SubmissionStatus } from "@/lib/constants/submission-workflow";
import type { LocationValue } from "@/lib/validations/common";
import { connectDb } from "@/server/db/connection";
import { FileAssetModel } from "@/server/db/models/file-asset.model";
import { SubmissionModel } from "@/server/db/models/submission.model";
import { escapeRegExp } from "@/server/lib/escape-regexp";
import { buildTimeline, type TimelineEntry } from "@/server/lib/timeline";

type MeetingType = (typeof MEETING_TYPES)[number];

const CNIC_DIGITS = 13;
const CNIC_LAST_DIGITS = 4;

const SORT_PATHS = {
  referenceNumber: "referenceNumber",
  name: "applicant.name",
  status: "status",
  createdAt: "createdAt",
} as const;

export interface NewSubmission {
  id: string;
  formKey: string;
  departmentId: string;
  referenceNumber: string;
  choice: string | undefined;
  applicant: { name: string; email: string; phone: string; cnic: string };
  answers: Record<string, unknown>;
  files: { fieldKey: string; fileId: string }[];
  location: LocationValue | undefined;
  isConfidential: boolean;
  /** An appeal: the verified earlier submission. */
  appealOfId: string | undefined;
}

export async function createSubmission(data: NewSubmission, session: ClientSession): Promise<void> {
  const { id, appealOfId, ...fields } = data;
  await SubmissionModel.create(
    [
      {
        _id: id,
        ...fields,
        ...(appealOfId ? { appealOfId: toObjectId(appealOfId) } : {}),
        status: "SUBMITTED",
        statusHistory: [{ to: "SUBMITTED", reason: "Form submitted", actorName: "Applicant" }],
      },
    ],
    { session },
  );
}

/** What the public status page may see: never the applicant's details. */
export interface SubmissionLookupRecord {
  id: string;
  departmentId: string;
  formKey: string;
  status: SubmissionStatus;
  /** The applicant's email as saved, used only to check the lookup. Empty when none was given. */
  email: string;
  /** What the office asked for, while documents are required. */
  infoRequest: string | null;
}

export async function findSubmissionForLookup(
  referenceNumber: string,
): Promise<SubmissionLookupRecord | null> {
  await connectDb();
  const submission = await SubmissionModel.findOne(
    { referenceNumber },
    { departmentId: 1, formKey: 1, status: 1, "applicant.email": 1, infoRequest: 1 },
  ).lean();
  if (!submission) {
    return null;
  }
  return {
    id: submission._id.toString(),
    departmentId: submission.departmentId.toString(),
    formKey: submission.formKey,
    status: submission.status,
    email: submission.applicant.email,
    infoRequest:
      submission.status === "DOCUMENTS_REQUIRED" && submission.infoRequest
        ? submission.infoRequest.message
        : null,
  };
}

/** What an appeal's reference check needs from the earlier submission. Never shown to the public. */
export interface SubmissionReferenceRecord {
  id: string;
  formKey: string;
  choice: string | null;
  departmentId: string;
  /** The applicant's phone as saved (+92…), compared with the one on the appeal. */
  phone: string;
}

export async function findSubmissionByReference(
  referenceNumber: string,
): Promise<SubmissionReferenceRecord | null> {
  await connectDb();
  const submission = await SubmissionModel.findOne(
    { referenceNumber },
    { formKey: 1, choice: 1, departmentId: 1, "applicant.phone": 1 },
  ).lean();
  return submission
    ? {
        id: submission._id.toString(),
        formKey: submission.formKey,
        choice: submission.choice ?? null,
        departmentId: submission.departmentId.toString(),
        phone: submission.applicant.phone,
      }
    : null;
}

/**
 * Whose submissions a list may hold: one office's, or every office's (Super Admin and the CEO
 * Office), with other offices' confidential ones only when `includeConfidential` (Super Admin).
 * Built by the service from the staff member.
 */
export type SubmissionScope =
  | { kind: "OFFICE"; departmentId: string }
  | { kind: "ALL"; ownDepartmentId: string | null; includeConfidential: boolean };

const toObjectId = (id: string) => new mongoose.Types.ObjectId(id);

/** The part of every query that keeps a person inside what they may see. */
function scopeCondition(scope: SubmissionScope): Record<string, unknown> {
  if (scope.kind === "OFFICE") {
    return { departmentId: toObjectId(scope.departmentId) };
  }
  if (scope.includeConfidential) {
    return {};
  }
  const open = { isConfidential: false };
  return scope.ownDepartmentId
    ? { $or: mongoose.trusted([open, { departmentId: toObjectId(scope.ownDepartmentId) }]) }
    : open;
}

export interface SubmissionListOptions {
  scope: SubmissionScope;
  q?: string | undefined;
  formKey?: string | undefined;
  /** One option of a unified form; only with `formKey`. */
  choice?: string | undefined;
  status?: SubmissionStatus | undefined;
  departmentId?: string | undefined;
  from?: Date | undefined;
  to?: Date | undefined;
  sort: { field: keyof typeof SORT_PATHS; direction: "asc" | "desc" };
  page: number;
  pageSize: number;
}

/** A row of the staff list. Only the last four CNIC digits ever leave the database. */
export interface SubmissionListItem {
  id: string;
  referenceNumber: string;
  formKey: string;
  departmentId: string;
  status: SubmissionStatus;
  applicantName: string;
  cnicLast4: string;
  choice: string | null;
  isConfidential: boolean;
  createdAt: string;
}

/** A whole CNIC (with or without dashes) is matched exactly; anything else matches part of the name or reference. */
function searchCondition(q: string): Record<string, unknown> {
  const digits = q.replaceAll("-", "");
  if (/^\d+$/.test(digits) && digits.length === CNIC_DIGITS) {
    return { "applicant.cnic": digits };
  }
  const pattern = new RegExp(escapeRegExp(q), "i");
  return { $or: mongoose.trusted([{ "applicant.name": pattern }, { referenceNumber: pattern }]) };
}

// Built only from validated values (enums, IDs, dates and escaped text), never raw input. Operator
// objects are marked trusted: `sanitizeFilter` would otherwise rewrite them in place.
function toMatch(options: SubmissionListOptions): Record<string, unknown> {
  const match: Record<string, unknown> = {
    // Archived submissions are listed only when asked for.
    status: options.status ?? mongoose.trusted({ $ne: "ARCHIVED" }),
  };
  if (options.formKey) {
    match.formKey = options.formKey;
    if (options.choice) {
      match.choice = options.choice;
    }
  }
  if (options.departmentId) {
    match.departmentId = toObjectId(options.departmentId);
  }
  if (options.from || options.to) {
    match.createdAt = mongoose.trusted({
      ...(options.from ? { $gte: options.from } : {}),
      ...(options.to ? { $lt: options.to } : {}),
    });
  }
  const conditions = [scopeCondition(options.scope), match];
  if (options.q) {
    conditions.push(searchCondition(options.q));
  }
  return { $and: mongoose.trusted(conditions) };
}

export async function listSubmissions(
  options: SubmissionListOptions,
): Promise<{ items: SubmissionListItem[]; total: number }> {
  await connectDb();
  const match = toMatch(options);
  const direction = options.sort.direction === "asc" ? 1 : -1;
  const pipeline: PipelineStage[] = [
    { $match: match },
    { $sort: { [SORT_PATHS[options.sort.field]]: direction, _id: -1 } },
    { $skip: (options.page - 1) * options.pageSize },
    { $limit: options.pageSize },
    {
      $project: {
        referenceNumber: 1,
        formKey: 1,
        departmentId: 1,
        status: 1,
        choice: 1,
        isConfidential: 1,
        createdAt: 1,
        applicantName: "$applicant.name",
        cnicLast4: {
          $substrCP: ["$applicant.cnic", CNIC_DIGITS - CNIC_LAST_DIGITS, CNIC_LAST_DIGITS],
        },
      },
    },
  ];
  const [rows, total] = await Promise.all([
    SubmissionModel.aggregate<{
      _id: mongoose.Types.ObjectId;
      referenceNumber: string;
      formKey: string;
      departmentId: mongoose.Types.ObjectId;
      status: SubmissionStatus;
      choice?: string;
      isConfidential: boolean;
      createdAt: Date;
      applicantName: string;
      cnicLast4: string;
    }>(pipeline),
    SubmissionModel.countDocuments(match),
  ]);
  return {
    total,
    items: rows.map((row) => ({
      id: row._id.toString(),
      referenceNumber: row.referenceNumber,
      formKey: row.formKey,
      departmentId: row.departmentId.toString(),
      status: row.status,
      applicantName: row.applicantName,
      cnicLast4: row.cnicLast4,
      choice: row.choice ?? null,
      isConfidential: row.isConfidential,
      createdAt: row.createdAt.toISOString(),
    })),
  };
}

export interface SubmissionFileRecord {
  fieldKey: string;
  fileId: string;
  originalName: string;
  format: string;
  bytes: number;
}

/** Everything staff see on a submission's page. The service checks who may see it. */
export interface SubmissionDetail {
  id: string;
  referenceNumber: string;
  formKey: string;
  departmentId: string;
  status: SubmissionStatus;
  choice: string | null;
  applicant: { name: string; email: string; phone: string; cnic: string };
  answers: Record<string, unknown>;
  files: SubmissionFileRecord[];
  location: LocationValue | null;
  infoRequest: { message: string; requestedAt: string } | null;
  isConfidential: boolean;
  archivedAt: string | null;
  /** The Publication made when it was published, if it was. */
  publicationId: string | null;
  vacancyId: string | null;
  /** The institution created from an approved branch or affiliation application. */
  institutionId: string | null;
  /** An appeal: the earlier submission it asks to review. */
  appealOfId: string | null;
  /** The meeting agreed when a meeting request was accepted. */
  meeting: { at: string; type: MeetingType } | null;
  timeline: TimelineEntry<SubmissionStatus>[];
  createdAt: string;
}

/** Answers are saved as checked by the form's schema: an object of plain values. */
function toAnswers(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null ? { ...value } : {};
}

export async function findSubmissionDetail(id: string): Promise<SubmissionDetail | null> {
  await connectDb();
  const submission = await SubmissionModel.findById(id).lean();
  if (!submission) {
    return null;
  }
  const files = await FileAssetModel.find(
    { _id: mongoose.trusted({ $in: submission.files.map((file) => file.fileId) }) },
    { originalName: 1, format: 1, bytes: 1 },
  ).lean();
  const fileById = new Map(files.map((file) => [file._id.toString(), file]));

  return {
    id: submission._id.toString(),
    referenceNumber: submission.referenceNumber,
    formKey: submission.formKey,
    departmentId: submission.departmentId.toString(),
    status: submission.status,
    choice: submission.choice ?? null,
    applicant: { ...submission.applicant },
    answers: toAnswers(submission.answers),
    files: submission.files.map((file) => {
      const asset = fileById.get(file.fileId.toString());
      return {
        fieldKey: file.fieldKey,
        fileId: file.fileId.toString(),
        originalName: asset?.originalName ?? "Unknown file",
        format: asset?.format ?? "",
        bytes: asset?.bytes ?? 0,
      };
    }),
    location: submission.location
      ? {
          latitude: submission.location.latitude,
          longitude: submission.location.longitude,
          accuracyMeters: submission.location.accuracyMeters,
        }
      : null,
    infoRequest: submission.infoRequest
      ? {
          message: submission.infoRequest.message,
          requestedAt: submission.infoRequest.requestedAt.toISOString(),
        }
      : null,
    isConfidential: submission.isConfidential,
    archivedAt: submission.archivedAt ? submission.archivedAt.toISOString() : null,
    publicationId: submission.publicationId ? submission.publicationId.toString() : null,
    vacancyId: submission.vacancyId ? submission.vacancyId.toString() : null,
    institutionId: submission.institutionId ? submission.institutionId.toString() : null,
    appealOfId: submission.appealOfId ? submission.appealOfId.toString() : null,
    meeting: submission.meeting
      ? { at: submission.meeting.at.toISOString(), type: submission.meeting.type }
      : null,
    timeline: buildTimeline<SubmissionStatus>(submission.statusHistory, submission.notes),
    createdAt: submission.createdAt.toISOString(),
  };
}

/** The fields that decide who may open a submission's files. */
export interface SubmissionAccessRecord {
  departmentId: string;
  isConfidential: boolean;
}

export async function findSubmissionAccess(id: string): Promise<SubmissionAccessRecord | null> {
  await connectDb();
  const submission = await SubmissionModel.findById(id, {
    departmentId: 1,
    isConfidential: 1,
  }).lean();
  return submission
    ? {
        departmentId: submission.departmentId.toString(),
        isConfidential: submission.isConfidential,
      }
    : null;
}

interface Actor {
  id: string;
  name: string;
}

export interface SubmissionStatusChange {
  from: SubmissionStatus;
  to: SubmissionStatus;
  reason: string;
  actor: Actor;
  /** Only when asking for documents: what is missing, as the applicant is sent it. */
  infoRequest?: string | undefined;
  /** Only when publishing: the Publication made from the submission. */
  publicationId?: string | undefined;
  /** Only when a meeting is agreed (a meeting request approved, or Meeting Scheduled). */
  meeting?: { at: Date; type: MeetingType } | undefined;
}

/**
 * Moves the submission from `from` to `to` and records who, when and why. The write matches the
 * expected current status, so two people acting at once cannot both succeed: it returns false then.
 */
export async function changeSubmissionStatus(
  id: string,
  change: SubmissionStatusChange,
  session?: ClientSession,
): Promise<boolean> {
  await connectDb();
  const set: Record<string, unknown> = { status: change.to };
  const unset: Record<string, 1> = {};
  if (change.to === "ARCHIVED") {
    set.archivedAt = new Date();
  } else if (change.from === "ARCHIVED") {
    unset.archivedAt = 1;
  }
  if (change.to === "DOCUMENTS_REQUIRED" && change.infoRequest) {
    set.infoRequest = { message: change.infoRequest, requestedAt: new Date() };
  }
  if (change.publicationId) {
    set.publicationId = toObjectId(change.publicationId);
  }
  if (change.meeting) {
    set.meeting = change.meeting;
  }
  const actorId = new mongoose.Types.ObjectId(change.actor.id);
  const result = await SubmissionModel.updateOne(
    { _id: id, status: change.from },
    {
      $set: set,
      ...(Object.keys(unset).length > 0 ? { $unset: unset } : {}),
      $push: {
        statusHistory: {
          from: change.from,
          to: change.to,
          reason: change.reason,
          actorId,
          actorName: change.actor.name,
        },
      },
    },
    { session },
  );
  return result.modifiedCount === 1;
}

/** The applicant's name in the history, for a move they made themselves from the status page. */
const APPLICANT_ACTOR_NAME = "Applicant";

/**
 * Adds the files the applicant sent while documents were required and moves the submission back to
 * Under Review, with a line in its history. Returns false when it is no longer asking for documents.
 */
export async function addRequestedDocuments(
  id: string,
  files: readonly { fieldKey: string; fileId: string }[],
  session: ClientSession,
): Promise<boolean> {
  await connectDb();
  const count = String(files.length);
  const result = await SubmissionModel.updateOne(
    { _id: id, status: "DOCUMENTS_REQUIRED" },
    {
      $set: { status: "UNDER_REVIEW" },
      $push: {
        files: mongoose.trusted({
          $each: files.map((file) => ({
            fieldKey: file.fieldKey,
            fileId: toObjectId(file.fileId),
          })),
        }),
        statusHistory: {
          from: "DOCUMENTS_REQUIRED",
          to: "UNDER_REVIEW",
          reason: `The applicant uploaded ${count} requested ${files.length === 1 ? "file" : "files"} on the status page.`,
          actorName: APPLICANT_ACTOR_NAME,
        },
      },
    },
    { session },
  );
  return result.modifiedCount === 1;
}

/** The id of the submission with this reference number, or null. */
export async function findSubmissionIdByReference(referenceNumber: string): Promise<string | null> {
  await connectDb();
  const submission = await SubmissionModel.findOne({ referenceNumber }, { _id: 1 }).lean();
  return submission ? submission._id.toString() : null;
}

/**
 * Links the vacancy published, or the institution created, from this submission. Returns false
 * when it already has one.
 */
export async function linkSubmissionRecord(
  id: string,
  link: "vacancyId" | "institutionId",
  recordId: string,
  session: ClientSession,
): Promise<boolean> {
  const result = await SubmissionModel.updateOne(
    { _id: id, [link]: mongoose.trusted({ $exists: false }) },
    { $set: { [link]: toObjectId(recordId) } },
    { session },
  );
  return result.modifiedCount === 1;
}

/** Adds an internal note or review. Returns false when there is no such submission, or it is archived. */
export async function addSubmissionNote(
  id: string,
  actor: Actor,
  note: { body: string; kind: (typeof SUBMISSION_NOTE_KINDS)[number] },
): Promise<boolean> {
  await connectDb();
  const result = await SubmissionModel.updateOne(
    { _id: id, status: mongoose.trusted({ $ne: "ARCHIVED" }) },
    {
      $push: {
        notes: { authorId: toObjectId(actor.id), authorName: actor.name, ...note },
      },
    },
  );
  return result.matchedCount === 1;
}

/** Submissions received since a moment, within a scope. A count only. */
export async function countSubmissionsSince(scope: SubmissionScope, since: Date): Promise<number> {
  await connectDb();
  return SubmissionModel.countDocuments({
    $and: mongoose.trusted([
      scopeCondition(scope),
      { createdAt: mongoose.trusted({ $gte: since }) },
    ]),
  });
}

/** Submissions with one status, within a scope. A count only. */
export async function countSubmissionsWithStatus(
  scope: SubmissionScope,
  status: SubmissionStatus,
): Promise<number> {
  await connectDb();
  return SubmissionModel.countDocuments({
    $and: mongoose.trusted([scopeCondition(scope), { status }]),
  });
}

export interface MonthlySubmissions {
  /** `YYYY-MM`, in Pakistan time. */
  month: string;
  submissions: number;
}

const MONTH_TIME_ZONE = "Asia/Karachi";

/** Submissions received in each of the last `months` months, within a scope. Months with none are included. */
export async function countSubmissionsByMonth(
  scope: SubmissionScope,
  months: number,
): Promise<MonthlySubmissions[]> {
  await connectDb();
  const now = new Date();
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (months - 1), 1));
  const rows = await SubmissionModel.aggregate<{ _id: string; count: number }>([
    { $match: { $and: [scopeCondition(scope), { createdAt: { $gte: start } }] } },
    {
      $group: {
        _id: { $dateToString: { format: "%Y-%m", date: "$createdAt", timezone: MONTH_TIME_ZONE } },
        count: { $sum: 1 },
      },
    },
  ]);
  return Array.from({ length: months }, (_, index) => {
    const month = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + index, 1))
      .toISOString()
      .slice(0, 7);
    return { month, submissions: rows.find((row) => row._id === month)?.count ?? 0 };
  });
}

export interface CategoryCountRow {
  formKey: string;
  choice: string | null;
  thisMonth: number;
  thisYear: number;
}

/** Submissions per form and option since the start of the year, and since the start of the month. */
export async function countSubmissionsByCategory(
  scope: SubmissionScope,
  monthStart: Date,
  yearStart: Date,
): Promise<CategoryCountRow[]> {
  await connectDb();
  const rows = await SubmissionModel.aggregate<{
    _id: { formKey: string; choice?: string | null };
    thisMonth: number;
    thisYear: number;
  }>([
    { $match: { $and: [scopeCondition(scope), { createdAt: { $gte: yearStart } }] } },
    {
      $group: {
        _id: { formKey: "$formKey", choice: "$choice" },
        thisYear: { $sum: 1 },
        thisMonth: { $sum: { $cond: [{ $gte: ["$createdAt", monthStart] }, 1, 0] } },
      },
    },
  ]);
  return rows.map((row) => ({
    formKey: row._id.formKey,
    choice: row._id.choice ?? null,
    thisMonth: row.thisMonth,
    thisYear: row.thisYear,
  }));
}
