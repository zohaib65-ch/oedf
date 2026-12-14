import "server-only";
import mongoose from "mongoose";

import { FINISHED_ASSIGNMENT_STATUSES } from "@/lib/constants/directive-workflow";
import { connectDb } from "@/server/db/connection";
import { ContactMessageModel } from "@/server/db/models/contact-message.model";
import { DirectiveModel } from "@/server/db/models/directive.model";
import { JobApplicationModel } from "@/server/db/models/job-application.model";
import { ScholarshipAwardModel } from "@/server/db/models/scholarship-award.model";
import { VacancyModel } from "@/server/db/models/vacancy.model";
import { toPakistanDay } from "@/server/lib/day-range";

const DAY_MS = 86_400_000;
const RENEWAL_WINDOW_DAYS = 30;

/** Counts only: nothing here returns a person's details. */
export async function countOpenVacancies(): Promise<number> {
  await connectDb();
  return VacancyModel.countDocuments({
    status: "PUBLISHED",
    deadline: mongoose.trusted({ $gte: new Date() }),
  });
}

export async function countCandidatesToScreen(): Promise<number> {
  await connectDb();
  return JobApplicationModel.countDocuments({
    status: "RECEIVED",
    archivedAt: mongoose.trusted({ $exists: false }),
  });
}

export async function countRenewalsDue(): Promise<number> {
  await connectDb();
  const now = new Date();
  return ScholarshipAwardModel.countDocuments({
    status: "ACTIVE",
    renewalDate: mongoose.trusted({
      $gte: now,
      $lte: new Date(now.getTime() + RENEWAL_WINDOW_DAYS * DAY_MS),
    }),
  });
}

/** Unread messages, for one office or (with no office) for all of them. */
export async function countUnreadMessages(departmentId: string | null): Promise<number> {
  await connectDb();
  return ContactMessageModel.countDocuments({
    status: "NEW",
    ...(departmentId ? { departmentId } : {}),
  });
}

/** Directives with an office that has not acknowledged yet, for one office or all of them. */
export async function countAwaitingAcknowledgement(departmentId: string | null): Promise<number> {
  await connectDb();
  const match = {
    status: "PENDING_ACKNOWLEDGEMENT",
    ...(departmentId ? { departmentId: new mongoose.Types.ObjectId(departmentId) } : {}),
  };
  return DirectiveModel.countDocuments({
    assignments: mongoose.trusted({ $elemMatch: match }),
  });
}

/** Directives past their due date that an office (or any office) has not finished. */
export async function countOverdueDirectives(departmentId: string | null): Promise<number> {
  await connectDb();
  const open = {
    status: mongoose.trusted({ $nin: FINISHED_ASSIGNMENT_STATUSES }),
    ...(departmentId ? { departmentId: new mongoose.Types.ObjectId(departmentId) } : {}),
  };
  // A due date is a whole day (UTC midnight), so the work is late from the next day on.
  const today = new Date(`${toPakistanDay(new Date())}T00:00:00Z`);
  return DirectiveModel.countDocuments({
    dueDate: mongoose.trusted({ $lt: today }),
    assignments: mongoose.trusted({ $elemMatch: open }),
  });
}
