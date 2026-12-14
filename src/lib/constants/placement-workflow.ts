import type { PLACEMENT_STATUSES } from "@/lib/constants/enums";

export type PlacementStatus = (typeof PLACEMENT_STATUSES)[number];

/** Moving to Interview Scheduled records the interview's date, time and type. */
export const INTERVIEW_STATUS: PlacementStatus = "INTERVIEW_SCHEDULED";

/** Moving to Referred to Employer records when the referral was made (the reason is its note). */
export const REFERRAL_STATUS: PlacementStatus = "REFERRED_TO_EMPLOYER";

/** The status counted as a completed placement on the overview. */
export const COMPLETED_STATUS: PlacementStatus = "PLACEMENT_COMPLETED";

export function placementStatusTone(status: PlacementStatus): "progress" | "positive" | "closed" {
  if (status === "SELECTED" || status === "PLACEMENT_COMPLETED") {
    return "positive";
  }
  return status === "NOT_SELECTED" ? "closed" : "progress";
}
