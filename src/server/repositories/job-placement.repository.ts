import "server-only";
import mongoose, { type PipelineStage } from "mongoose";

import type { MEETING_TYPES, PLACEMENT_NOTE_KINDS } from "@/lib/constants/enums";
import type { PlacementStatus } from "@/lib/constants/placement-workflow";
import { connectDb } from "@/server/db/connection";
import { JobPlacementModel } from "@/server/db/models/job-placement.model";
import { escapeRegExp } from "@/server/lib/escape-regexp";
import { buildTimeline, type TimelineEntry } from "@/server/lib/timeline";

type MeetingType = (typeof MEETING_TYPES)[number];
type PlacementNoteKind = (typeof PLACEMENT_NOTE_KINDS)[number];

const SORT_PATHS = {
  candidateName: "candidateName",
  status: "status",
  createdAt: "createdAt",
  updatedAt: "updatedAt",
} as const;

export interface PlacementListOptions {
  q?: string | undefined;
  status?: PlacementStatus | undefined;
  vacancyId?: string | undefined;
  from?: Date | undefined;
  to?: Date | undefined;
  sort: { field: keyof typeof SORT_PATHS; direction: "asc" | "desc" };
  page: number;
  pageSize: number;
}

/** A row of the list. No CNIC or contact details: those stay on the job seeker's submission. */
export interface PlacementListItem {
  id: string;
  referenceNumber: string;
  candidateName: string;
  vacancyId: string;
  vacancyTitle: string;
  employerName: string;
  status: PlacementStatus;
  /** The latest interview's time, if any. */
  interviewAt: string | null;
  createdAt: string;
  updatedAt: string;
}

const toObjectId = (id: string) => new mongoose.Types.ObjectId(id);

// Built only from validated values (an enum, an ObjectId, dates and escaped text), never raw input.
// Operator objects are marked trusted so the global `sanitizeFilter` leaves them as they are.
function toMatch(options: PlacementListOptions): Record<string, unknown> {
  const match: Record<string, unknown> = {};
  if (options.status) {
    match.status = options.status;
  }
  if (options.vacancyId) {
    match.vacancyId = toObjectId(options.vacancyId);
  }
  if (options.from || options.to) {
    match.createdAt = mongoose.trusted({
      ...(options.from ? { $gte: options.from } : {}),
      ...(options.to ? { $lt: options.to } : {}),
    });
  }
  if (options.q) {
    const pattern = new RegExp(escapeRegExp(options.q), "i");
    match.$or = mongoose.trusted([
      { candidateName: pattern },
      { referenceNumber: pattern },
      { vacancyTitle: pattern },
      { employerName: pattern },
    ]);
  }
  return match;
}

interface PlacementRow {
  _id: mongoose.Types.ObjectId;
  referenceNumber: string;
  candidateName: string;
  vacancyId: mongoose.Types.ObjectId;
  vacancyTitle: string;
  employerName: string;
  status: PlacementStatus;
  interviewAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

function toListItem(row: PlacementRow): PlacementListItem {
  return {
    id: row._id.toString(),
    referenceNumber: row.referenceNumber,
    candidateName: row.candidateName,
    vacancyId: row.vacancyId.toString(),
    vacancyTitle: row.vacancyTitle,
    employerName: row.employerName,
    status: row.status,
    interviewAt: row.interviewAt ? row.interviewAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function listPlacements(
  options: PlacementListOptions,
): Promise<{ items: PlacementListItem[]; total: number }> {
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
        candidateName: 1,
        vacancyId: 1,
        vacancyTitle: 1,
        employerName: 1,
        status: 1,
        createdAt: 1,
        updatedAt: 1,
        interviewAt: { $last: "$interviews.at" },
      },
    },
  ];
  const [rows, total] = await Promise.all([
    JobPlacementModel.aggregate<PlacementRow>(pipeline),
    JobPlacementModel.countDocuments(match),
  ]);
  return { total, items: rows.map(toListItem) };
}

interface PlacementInterview {
  at: string;
  type: MeetingType;
  actorName: string;
}

export interface PlacementDetail extends PlacementListItem {
  candidateSubmissionId: string;
  referredAt: string | null;
  completedAt: string | null;
  interviews: PlacementInterview[];
  timeline: TimelineEntry<PlacementStatus>[];
}

export async function findPlacementDetail(id: string): Promise<PlacementDetail | null> {
  await connectDb();
  const placement = await JobPlacementModel.findById(id).lean();
  if (!placement) {
    return null;
  }
  const latest = placement.interviews.at(-1);
  return {
    ...toListItem({ ...placement, interviewAt: latest?.at ?? null }),
    candidateSubmissionId: placement.candidateSubmissionId.toString(),
    referredAt: placement.referredAt ? placement.referredAt.toISOString() : null,
    completedAt: placement.completedAt ? placement.completedAt.toISOString() : null,
    interviews: placement.interviews.map((interview) => ({
      at: interview.at.toISOString(),
      type: interview.type,
      actorName: interview.actorName,
    })),
    timeline: buildTimeline<PlacementStatus>(placement.statusHistory, placement.notes),
  };
}

/** True when this job seeker is already matched with this vacancy. */
export async function placementExists(
  candidateSubmissionId: string,
  vacancyId: string,
): Promise<boolean> {
  await connectDb();
  return (
    (await JobPlacementModel.exists({
      candidateSubmissionId: toObjectId(candidateSubmissionId),
      vacancyId: toObjectId(vacancyId),
    })) !== null
  );
}

interface Actor {
  id: string;
  name: string;
}

export interface NewPlacement {
  candidateSubmissionId: string;
  referenceNumber: string;
  candidateName: string;
  vacancyId: string;
  vacancyTitle: string;
  employerName: string;
}

/** Saves the match as Candidate Registered, with that first step in its history. Returns its ID. */
export async function createPlacement(placement: NewPlacement, actor: Actor): Promise<string> {
  await connectDb();
  const [created] = await JobPlacementModel.insertMany([
    {
      ...placement,
      candidateSubmissionId: toObjectId(placement.candidateSubmissionId),
      vacancyId: toObjectId(placement.vacancyId),
      status: "CANDIDATE_REGISTERED",
      statusHistory: [
        {
          to: "CANDIDATE_REGISTERED",
          reason: "Matched with the vacancy",
          actorId: toObjectId(actor.id),
          actorName: actor.name,
        },
      ],
    },
  ]);
  if (!created) {
    throw new Error("The placement was not created.");
  }
  return created._id.toString();
}

export interface PlacementStatusChange {
  from: PlacementStatus;
  to: PlacementStatus;
  reason: string;
  actor: Actor;
  interview?: { at: Date; type: MeetingType } | undefined;
  /** Set on the first referral and on completion. */
  referredAt?: Date | undefined;
  completedAt?: Date | undefined;
}

/** Moves the placement while it still has the status the caller saw. Returns false otherwise. */
export async function changePlacementStatus(
  id: string,
  change: PlacementStatusChange,
): Promise<boolean> {
  await connectDb();
  const result = await JobPlacementModel.updateOne(
    { _id: id, status: change.from },
    {
      $set: {
        status: change.to,
        ...(change.referredAt ? { referredAt: change.referredAt } : {}),
        ...(change.completedAt ? { completedAt: change.completedAt } : {}),
      },
      $push: {
        statusHistory: {
          from: change.from,
          to: change.to,
          reason: change.reason,
          actorId: toObjectId(change.actor.id),
          actorName: change.actor.name,
        },
        ...(change.interview
          ? { interviews: { ...change.interview, actorName: change.actor.name } }
          : {}),
      },
    },
  );
  return result.modifiedCount === 1;
}

export async function addPlacementNote(
  id: string,
  actor: Actor,
  note: { body: string; kind: PlacementNoteKind },
): Promise<boolean> {
  await connectDb();
  const result = await JobPlacementModel.updateOne(
    { _id: id },
    {
      $push: {
        notes: {
          authorId: toObjectId(actor.id),
          authorName: actor.name,
          body: note.body,
          kind: note.kind,
        },
      },
    },
  );
  return result.modifiedCount === 1;
}

export interface PlacementCounts {
  matched: { thisMonth: number; thisYear: number };
  completed: { thisMonth: number; thisYear: number };
}

/** Placements matched, and placements completed, since the start of the month and of the year. */
export async function countPlacements(monthStart: Date, yearStart: Date): Promise<PlacementCounts> {
  await connectDb();
  const since = (field: "createdAt" | "completedAt", start: Date) =>
    JobPlacementModel.countDocuments({ [field]: mongoose.trusted({ $gte: start }) });
  const [matchedMonth, matchedYear, completedMonth, completedYear] = await Promise.all([
    since("createdAt", monthStart),
    since("createdAt", yearStart),
    since("completedAt", monthStart),
    since("completedAt", yearStart),
  ]);
  return {
    matched: { thisMonth: matchedMonth, thisYear: matchedYear },
    completed: { thisMonth: completedMonth, thisYear: completedYear },
  };
}
