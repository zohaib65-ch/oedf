// Imported by next.config.ts, so only relative imports work here.
import { APPLY_PATH } from "./site";

/**
 * Addresses that no longer exist, sent on permanently. The admission and scholarship pages became
 * the Apply page, each form's own page became the Apply page with its office chosen, and the
 * departments were renamed (the old slugs map to the new ones in order).
 */
export const LEGACY_REDIRECTS: readonly { source: string; destination: string }[] = [
  { source: "/admissions", destination: APPLY_PATH },
  { source: "/admissions/apply", destination: APPLY_PATH },
  { source: "/scholarships", destination: APPLY_PATH },
  { source: "/scholarships/apply", destination: APPLY_PATH },
  { source: `${APPLY_PATH}/department-04`, destination: `${APPLY_PATH}?office=department-04` },
  {
    source: "/departments/admissions-and-scholarships",
    destination: "/departments/educational-workforce-scholarship-and-admission",
  },
  {
    source: "/departments/human-resources-and-teacher-management",
    destination: "/departments/enterprise-business-and-job-creation",
  },
  {
    source: "/departments/institutional-development-and-management",
    destination: "/departments/vocational-skills-and-technical-training",
  },
  {
    source: "/departments/research-and-policy-institute",
    destination: "/departments/mental-health-research-and-career-counselling",
  },
];
