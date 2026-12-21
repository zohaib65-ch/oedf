/**
 * Every enum is defined once here and used by both the Mongoose schemas and the Zod schemas.
 * Values are stored as strings.
 */

/** `PRESIDENT` heads the Office of the President and belongs only to that office. */
export const ROLES = ["SUPER_ADMIN", "CEO_OFFICE", "PRESIDENT", "DIRECTOR", "STAFF"] as const;

/** The CEO Office, the Office of the President and the four departments, in display order. */
export const DEPARTMENT_CODES = [
  "CEO_OFFICE",
  "PRESIDENT_OFFICE",
  "WORKFORCE_SCHOLARSHIP_ADMISSION",
  "ENTERPRISE_JOB_CREATION",
  "VOCATIONAL_TECHNICAL_TRAINING",
  "MENTAL_HEALTH_RESEARCH_COUNSELLING",
] as const;

/**
 * Where a form submission stands, in the client's words for every office. Published is used only by
 * forms that allow it (Department 04 research); Archived takes a submission out of the list. The
 * last four belong to the Office of the President's own list (`submission-workflow.ts`).
 */
export const SUBMISSION_STATUSES = [
  "SUBMITTED",
  "UNDER_REVIEW",
  "DOCUMENTS_REQUIRED",
  "VERIFIED",
  "APPROVED",
  "REJECTED",
  "WAITLISTED",
  "COMPLETED",
  "PUBLISHED",
  "ARCHIVED",
  "APPROVED_FOR_DISCUSSION",
  "MEETING_SCHEDULED",
  "ACCEPTED",
  "CLOSED",
] as const;

/**
 * What a note on a submission records: an internal note, a research submission's review, or a
 * Director's recommendation to appoint a teacher (a record only: it appoints and pays no one).
 */
export const SUBMISSION_NOTE_KINDS = [
  "NOTE",
  "ACADEMIC_REVIEW",
  "EDITORIAL_REVIEW",
  "APPOINTMENT_RECOMMENDATION",
  "PLACEMENT_RECOMMENDATION",
  "INITIATIVE_RECOMMENDATION",
  "PROPOSAL_RECOMMENDATION",
] as const;

/** The Director's recommendation a form option takes (a note; it commits OEDF to nothing). */
export const RECOMMENDATION_KINDS = [
  "APPOINTMENT_RECOMMENDATION",
  "PLACEMENT_RECOMMENDATION",
  "INITIATIVE_RECOMMENDATION",
  "PROPOSAL_RECOMMENDATION",
] as const satisfies readonly (typeof SUBMISSION_NOTE_KINDS)[number][];

/** The lists an office manages in the portal (Lists) and its forms offer as choices. */
export const LIST_KEYS = [
  "COURSE_CATEGORIES",
  "COURSES",
  "SCHOLARSHIP_CATEGORIES",
  "JOB_CATEGORIES",
  "BUSINESS_CATEGORIES",
  "INTERNSHIP_CATEGORIES",
] as const;

/** Department 02's job placements: a registered job seeker matched with a vacancy. */
export const PLACEMENT_STATUSES = [
  "CANDIDATE_REGISTERED",
  "SHORTLISTED",
  "REFERRED_TO_EMPLOYER",
  "INTERVIEW_SCHEDULED",
  "SELECTED",
  "NOT_SELECTED",
  "PLACEMENT_COMPLETED",
] as const;

export const PLACEMENT_NOTE_KINDS = ["NOTE", "EMPLOYER_FEEDBACK", "RECOMMENDATION"] as const;

/** How a meeting with the CEO is held: asked for on the form, agreed when the request is accepted. */
export const MEETING_TYPES = ["IN_PERSON", "ONLINE"] as const;

export const AWARD_STATUSES = ["ACTIVE", "ON_HOLD", "ENDED"] as const;

export const AWARD_PERIODS = ["MONTHLY", "PER_TERM", "ANNUAL"] as const;

export const CONTENT_STATUSES = ["DRAFT", "PUBLISHED", "ARCHIVED"] as const;

export const VACANCY_STATUSES = ["DRAFT", "PUBLISHED", "CLOSED"] as const;

export const EMPLOYMENT_TYPES = [
  "FULL_TIME",
  "PART_TIME",
  "CONTRACT",
  "INTERNSHIP",
  "VOLUNTEER",
] as const;

export const JOB_APPLICATION_STATUSES = [
  "RECEIVED",
  "SHORTLISTED",
  "INTERVIEW",
  "SELECTED",
  "REJECTED",
  "ON_HOLD",
] as const;

export const INSTITUTION_TYPES = [
  "SCHOOL",
  "COLLEGE",
  "TRAINING_CENTER",
  "SKILLS_CENTER",
  "OTHER",
] as const;

export const INSTITUTION_STATUSES = ["PROPOSED", "ACTIVE", "SUSPENDED", "CLOSED"] as const;

export const AGREEMENT_STATUSES = ["DRAFT", "UNDER_LEGAL_REVIEW", "APPROVED", "EXPIRED"] as const;

export const PROGRAM_CATEGORIES = ["EDUCATION", "VOCATIONAL", "SKILLS"] as const;

export const PUBLICATION_TYPES = [
  "RESEARCH_REPORT",
  "POLICY_PAPER",
  "FEASIBILITY_STUDY",
  "SURVEY",
  "NEEDS_ASSESSMENT",
  "BRIEF",
] as const;

export const NEWS_TYPES = ["NEWS", "EVENT"] as const;

export const MESSAGE_SUBJECTS = [
  "GENERAL",
  "ADMISSIONS",
  "SCHOLARSHIPS",
  "CAREERS",
  "PARTNERSHIPS",
  "OTHER",
] as const;

export const MESSAGE_STATUSES = ["NEW", "READ", "REPLIED", "ARCHIVED"] as const;

export const DIRECTIVE_PRIORITIES = ["LOW", "NORMAL", "HIGH", "URGENT"] as const;

export const ASSIGNMENT_STATUSES = [
  "PENDING_ACKNOWLEDGEMENT",
  "ACKNOWLEDGED",
  "IN_PROGRESS",
  "COMPLETED",
  "CLARIFICATION_REQUESTED",
  "CLOSED",
] as const;

/** How the CEO Office settles a clarification: the office carries on, or is released from the directive. */
export const CLARIFICATION_DECISIONS = ["REOPEN", "CLOSE"] as const;

export const CLARIFICATION_REASONS = [
  "LAW",
  "CONSTITUTIONAL_DOCUMENTS",
  "BOARD_RESOLUTION",
  "DONOR_RESTRICTION",
  "OPERATIONAL_IMPOSSIBILITY",
] as const;

export const FILE_ACCESS_LEVELS = ["PUBLIC", "PRIVATE"] as const;

export const FILE_PURPOSES = [
  "SUBMISSION_FILE",
  "CV",
  "PUBLICATION_PDF",
  "IMAGE",
  "AGREEMENT",
] as const;

/**
 * Where an online donation stands. Pending until the payment gateway reports the result; Paid,
 * Failed and Cancelled come only from the gateway's signed notification.
 */
export const DONATION_STATUSES = ["PENDING", "PAID", "FAILED", "CANCELLED"] as const;

/** What a donor can give towards. Draft list (open-questions G4). */
export const DONATION_PURPOSES = [
  "GENERAL",
  "SCHOLARSHIPS",
  "VOCATIONAL_TRAINING",
  "JOB_CREATION",
  "RESEARCH_COUNSELLING",
] as const;

/** The currencies the payment gateway charges in, the default first (open-questions G3). */
export const DONATION_CURRENCIES = ["AED", "USD"] as const;
