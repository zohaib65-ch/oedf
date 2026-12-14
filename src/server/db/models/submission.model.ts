import "server-only";
import { Schema } from "mongoose";

import { MEETING_TYPES, SUBMISSION_NOTE_KINDS, SUBMISSION_STATUSES } from "@/lib/constants/enums";
import { defineModel } from "@/server/db/define-model";
import { createStatusHistorySchema, noteSchema } from "@/server/db/models/shared.schema";

// Copied out of the answers when the form is sent, so lists, search, the status lookup and emails
// need no knowledge of each form. The CNIC is sensitive: list queries project only its last digits.
const applicantSchema = new Schema(
  {
    name: { type: String, required: true },
    email: { type: String, default: "", lowercase: true, trim: true },
    phone: { type: String, default: "" },
    cnic: { type: String, default: "" },
  },
  { _id: false },
);

const locationSchema = new Schema(
  {
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    accuracyMeters: { type: Number, required: true },
  },
  { _id: false },
);

const fileSchema = new Schema(
  {
    /** The upload field the file answers. */
    fieldKey: { type: String, required: true },
    fileId: { type: Schema.Types.ObjectId, ref: "FileAsset", required: true },
  },
  { _id: false },
);

// What the office last asked the applicant for, shown on the status page while it waits.
const infoRequestSchema = new Schema(
  {
    message: { type: String, required: true },
    requestedAt: { type: Date, default: () => new Date() },
  },
  { _id: false },
);

// The meeting agreed when a meeting request was accepted.
const meetingSchema = new Schema(
  {
    at: { type: Date, required: true },
    type: { type: String, enum: MEETING_TYPES, required: true },
  },
  { _id: false },
);

// A note on a submission can also record a research submission's academic or editorial review.
const submissionNoteSchema = noteSchema.clone();
submissionNoteSchema.add({ kind: { type: String, enum: SUBMISSION_NOTE_KINDS, default: "NOTE" } });

/** One answered public form, of any office. The form's definition (by `formKey`) gives the labels. */
const submissionSchema = new Schema(
  {
    formKey: { type: String, required: true },
    departmentId: { type: Schema.Types.ObjectId, ref: "Department", required: true },
    referenceNumber: { type: String, required: true, unique: true },
    status: { type: String, enum: SUBMISSION_STATUSES, default: "SUBMITTED" },
    /** The answer to "How can we help you?" on a unified form. */
    choice: { type: String },
    applicant: { type: applicantSchema, required: true },
    /** The checked answers by field key, without files and the location (kept below). */
    answers: { type: Schema.Types.Mixed, default: () => ({}) },
    files: { type: [fileSchema], default: [] },
    location: locationSchema,
    infoRequest: infoRequestSchema,
    /** Only the owning office and Super Admin open it; the CEO Office does not. */
    isConfidential: { type: Boolean, default: false },
    archivedAt: { type: Date },
    notes: { type: [submissionNoteSchema], default: [] },
    /** The Publication made when a research submission was published. */
    publicationId: { type: Schema.Types.ObjectId, ref: "Publication" },
    // An employer's registration whose vacancy the office published on /careers.
    vacancyId: { type: Schema.Types.ObjectId, ref: "Vacancy" },
    // An approved branch or affiliation application the Director made an institution of.
    institutionId: { type: Schema.Types.ObjectId, ref: "Institution" },
    /** An appeal: the earlier submission it asks to review, verified by reference and mobile number. */
    appealOfId: { type: Schema.Types.ObjectId, ref: "Submission" },
    meeting: meetingSchema,
    statusHistory: { type: [createStatusHistorySchema(SUBMISSION_STATUSES)], default: [] },
  },
  { timestamps: true, collection: "submissions", minimize: false },
);

submissionSchema.index({ departmentId: 1, status: 1, createdAt: -1 });
submissionSchema.index({ formKey: 1, createdAt: -1 });
submissionSchema.index({ status: 1, createdAt: -1 });
submissionSchema.index({ createdAt: -1 });
submissionSchema.index({ "applicant.cnic": 1 });
submissionSchema.index({ appealOfId: 1 }, { sparse: true });

export const SubmissionModel = defineModel("Submission", submissionSchema);
