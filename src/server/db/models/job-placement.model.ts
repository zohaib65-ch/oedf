import "server-only";
import { Schema } from "mongoose";

import { MEETING_TYPES, PLACEMENT_NOTE_KINDS, PLACEMENT_STATUSES } from "@/lib/constants/enums";
import { defineModel } from "@/server/db/define-model";
import { createStatusHistorySchema, noteSchema } from "@/server/db/models/shared.schema";

const placementNoteSchema = noteSchema.clone();
placementNoteSchema.add({ kind: { type: String, enum: PLACEMENT_NOTE_KINDS, default: "NOTE" } });

const interviewSchema = new Schema(
  {
    at: { type: Date, required: true },
    type: { type: String, enum: MEETING_TYPES, required: true },
    actorName: { type: String, required: true },
    createdAt: { type: Date, default: () => new Date() },
  },
  { _id: false },
);

// Department 02's job placements: a registered job seeker (a Job Seeker Registration submission)
// matched with a vacancy. Names and titles are saved with it so lists need no lookups. A record
// only: it creates no employment, contract or payment.
const jobPlacementSchema = new Schema(
  {
    candidateSubmissionId: { type: Schema.Types.ObjectId, ref: "Submission", required: true },
    referenceNumber: { type: String, required: true },
    candidateName: { type: String, required: true },
    vacancyId: { type: Schema.Types.ObjectId, ref: "Vacancy", required: true },
    vacancyTitle: { type: String, required: true },
    employerName: { type: String, default: "" },
    status: { type: String, enum: PLACEMENT_STATUSES, default: "CANDIDATE_REGISTERED" },
    referredAt: { type: Date },
    completedAt: { type: Date },
    interviews: { type: [interviewSchema], default: [] },
    notes: { type: [placementNoteSchema], default: [] },
    statusHistory: { type: [createStatusHistorySchema(PLACEMENT_STATUSES)], default: [] },
  },
  { timestamps: true, collection: "jobPlacements" },
);

jobPlacementSchema.index({ candidateSubmissionId: 1, vacancyId: 1 }, { unique: true });
jobPlacementSchema.index({ status: 1, updatedAt: -1 });
jobPlacementSchema.index({ createdAt: -1 });
jobPlacementSchema.index({ completedAt: -1 });

export const JobPlacementModel = defineModel("JobPlacement", jobPlacementSchema);
