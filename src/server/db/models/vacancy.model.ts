import "server-only";
import { Schema } from "mongoose";

import { EMPLOYMENT_TYPES, VACANCY_STATUSES } from "@/lib/constants/enums";
import { defineModel } from "@/server/db/define-model";

const vacancySchema = new Schema(
  {
    slug: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    departmentId: { type: Schema.Types.ObjectId, ref: "Department", required: true },
    city: { type: String, required: true },
    employmentType: { type: String, enum: EMPLOYMENT_TYPES, required: true },
    description: { type: String, required: true },
    requirements: { type: String, default: "" },
    deadline: { type: Date, required: true },
    status: { type: String, enum: VACANCY_STATUSES, default: "DRAFT" },
    publishedAt: { type: Date },
    // A vacancy published from an employer's verified registration (Department 02): the employer
    // named on it, and the submission it came from (one vacancy per submission).
    employerName: { type: String, default: "" },
    submissionId: { type: Schema.Types.ObjectId, ref: "Submission" },
  },
  { timestamps: true },
);

vacancySchema.index({ status: 1, deadline: 1 });
vacancySchema.index({ departmentId: 1, status: 1 });
vacancySchema.index({ createdAt: -1 });
vacancySchema.index({ submissionId: 1 }, { unique: true, sparse: true });

export const VacancyModel = defineModel("Vacancy", vacancySchema);
