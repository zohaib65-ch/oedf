import type {
  AGREEMENT_STATUSES,
  ASSIGNMENT_STATUSES,
  AWARD_PERIODS,
  AWARD_STATUSES,
  CLARIFICATION_DECISIONS,
  CLARIFICATION_REASONS,
  CONTENT_STATUSES,
  DIRECTIVE_PRIORITIES,
  DONATION_PURPOSES,
  DONATION_STATUSES,
  EMPLOYMENT_TYPES,
  INSTITUTION_STATUSES,
  INSTITUTION_TYPES,
  JOB_APPLICATION_STATUSES,
  LIST_KEYS,
  MEETING_TYPES,
  MESSAGE_STATUSES,
  MESSAGE_SUBJECTS,
  NEWS_TYPES,
  PLACEMENT_NOTE_KINDS,
  PLACEMENT_STATUSES,
  PROGRAM_CATEGORIES,
  PUBLICATION_TYPES,
  ROLES,
  SUBMISSION_NOTE_KINDS,
  SUBMISSION_STATUSES,
  VACANCY_STATUSES,
} from "@/lib/constants/enums";

const ROLE_LABELS = {
  SUPER_ADMIN: "Super Admin",
  CEO_OFFICE: "CEO Office",
  PRESIDENT: "President",
  DIRECTOR: "Director",
  STAFF: "Staff",
} satisfies Record<(typeof ROLES)[number], string>;

/** The readable name of a staff role. Better Auth gives the role as a plain string. */
export function getRoleLabel(role: string | null | undefined): string {
  return Object.entries(ROLE_LABELS).find(([key]) => key === role)?.[1] ?? ROLE_LABELS.STAFF;
}

/** Public labels for the category-like enums, defined once so cards, filters and metadata agree. */
export const PROGRAM_CATEGORY_LABELS = {
  EDUCATION: "Education",
  VOCATIONAL: "Vocational",
  SKILLS: "Skills",
} satisfies Record<(typeof PROGRAM_CATEGORIES)[number], string>;

export const INSTITUTION_TYPE_LABELS = {
  SCHOOL: "School",
  COLLEGE: "College",
  TRAINING_CENTER: "Training center",
  SKILLS_CENTER: "Skills center",
  OTHER: "Other",
} satisfies Record<(typeof INSTITUTION_TYPES)[number], string>;

export const EMPLOYMENT_TYPE_LABELS = {
  FULL_TIME: "Full time",
  PART_TIME: "Part time",
  CONTRACT: "Contract",
  INTERNSHIP: "Internship",
  VOLUNTEER: "Volunteer",
} satisfies Record<(typeof EMPLOYMENT_TYPES)[number], string>;

export const PUBLICATION_TYPE_LABELS = {
  RESEARCH_REPORT: "Research report",
  POLICY_PAPER: "Policy paper",
  FEASIBILITY_STUDY: "Feasibility study",
  SURVEY: "Survey",
  NEEDS_ASSESSMENT: "Needs assessment",
  BRIEF: "Brief",
} satisfies Record<(typeof PUBLICATION_TYPES)[number], string>;

export const NEWS_TYPE_LABELS = {
  NEWS: "News",
  EVENT: "Event",
} satisfies Record<(typeof NEWS_TYPES)[number], string>;

export const MESSAGE_SUBJECT_LABELS = {
  GENERAL: "General",
  ADMISSIONS: "Admissions",
  SCHOLARSHIPS: "Scholarships",
  CAREERS: "Careers",
  PARTNERSHIPS: "Partnerships",
  OTHER: "Other",
} satisfies Record<(typeof MESSAGE_SUBJECTS)[number], string>;

export const MESSAGE_STATUS_LABELS = {
  NEW: "New",
  READ: "Read",
  REPLIED: "Replied",
  ARCHIVED: "Archived",
} satisfies Record<(typeof MESSAGE_STATUSES)[number], string>;

export const DONATION_STATUS_LABELS = {
  PENDING: "Pending",
  PAID: "Paid",
  FAILED: "Failed",
  CANCELLED: "Cancelled",
} satisfies Record<(typeof DONATION_STATUSES)[number], string>;

export const DONATION_PURPOSE_LABELS = {
  GENERAL: "Where it is needed most",
  SCHOLARSHIPS: "Scholarships",
  VOCATIONAL_TRAINING: "Vocational and technical training",
  JOB_CREATION: "Enterprise and job creation",
  RESEARCH_COUNSELLING: "Mental health, research and counselling",
} satisfies Record<(typeof DONATION_PURPOSES)[number], string>;

/** The roles as `{ value, label }` pairs, for selects and filters. */
export const ROLE_OPTIONS = toOptions(ROLE_LABELS);

/** Status names, the client's own, for staff and the public status page alike. */
export const SUBMISSION_STATUS_LABELS = {
  SUBMITTED: "Submitted",
  UNDER_REVIEW: "Under Review",
  DOCUMENTS_REQUIRED: "Documents Required",
  VERIFIED: "Verified",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  WAITLISTED: "Waitlisted",
  COMPLETED: "Completed",
  PUBLISHED: "Published",
  ARCHIVED: "Archived",
  APPROVED_FOR_DISCUSSION: "Approved for Discussion",
  MEETING_SCHEDULED: "Meeting Scheduled",
  ACCEPTED: "Accepted",
  CLOSED: "Closed",
} satisfies Record<(typeof SUBMISSION_STATUSES)[number], string>;

/** The client's own words for the two meeting types. */
export const MEETING_TYPE_LABELS = {
  IN_PERSON: "In-Person Meeting",
  ONLINE: "Online Meeting",
} satisfies Record<(typeof MEETING_TYPES)[number], string>;

export const SUBMISSION_NOTE_KIND_LABELS = {
  NOTE: "Internal note",
  ACADEMIC_REVIEW: "Academic review",
  EDITORIAL_REVIEW: "Editorial review",
  APPOINTMENT_RECOMMENDATION: "Appointment recommendation",
  PLACEMENT_RECOMMENDATION: "Placement recommendation",
  INITIATIVE_RECOMMENDATION: "Initiative recommendation",
  PROPOSAL_RECOMMENDATION: "Proposal recommendation",
} satisfies Record<(typeof SUBMISSION_NOTE_KINDS)[number], string>;

export const LIST_LABELS = {
  COURSE_CATEGORIES: "Course categories",
  COURSES: "Course catalogue",
  SCHOLARSHIP_CATEGORIES: "Scholarship categories",
  JOB_CATEGORIES: "Job categories",
  BUSINESS_CATEGORIES: "Business categories",
  INTERNSHIP_CATEGORIES: "Internship categories",
} satisfies Record<(typeof LIST_KEYS)[number], string>;

export const PLACEMENT_STATUS_LABELS = {
  CANDIDATE_REGISTERED: "Candidate Registered",
  SHORTLISTED: "Shortlisted",
  REFERRED_TO_EMPLOYER: "Referred to Employer",
  INTERVIEW_SCHEDULED: "Interview Scheduled",
  SELECTED: "Selected",
  NOT_SELECTED: "Not Selected",
  PLACEMENT_COMPLETED: "Placement Completed",
} satisfies Record<(typeof PLACEMENT_STATUSES)[number], string>;

export const PLACEMENT_NOTE_KIND_LABELS = {
  NOTE: "Internal note",
  EMPLOYER_FEEDBACK: "Employer feedback",
  RECOMMENDATION: "Placement recommendation",
} satisfies Record<(typeof PLACEMENT_NOTE_KINDS)[number], string>;

export const AWARD_STATUS_LABELS = {
  ACTIVE: "Active",
  ON_HOLD: "On hold",
  ENDED: "Ended",
} satisfies Record<(typeof AWARD_STATUSES)[number], string>;

export const AWARD_PERIOD_LABELS = {
  MONTHLY: "Monthly",
  PER_TERM: "Per term",
  ANNUAL: "Annual",
} satisfies Record<(typeof AWARD_PERIODS)[number], string>;

export const VACANCY_STATUS_LABELS = {
  DRAFT: "Draft",
  PUBLISHED: "Published",
  CLOSED: "Closed",
} satisfies Record<(typeof VACANCY_STATUSES)[number], string>;

export const JOB_APPLICATION_STATUS_LABELS = {
  RECEIVED: "Received",
  SHORTLISTED: "Shortlisted",
  INTERVIEW: "Interview",
  SELECTED: "Selected",
  REJECTED: "Rejected",
  ON_HOLD: "On hold",
} satisfies Record<(typeof JOB_APPLICATION_STATUSES)[number], string>;

export const CONTENT_STATUS_LABELS = {
  DRAFT: "Draft",
  PUBLISHED: "Published",
  ARCHIVED: "Archived",
} satisfies Record<(typeof CONTENT_STATUSES)[number], string>;

export const DIRECTIVE_PRIORITY_LABELS = {
  LOW: "Low",
  NORMAL: "Normal",
  HIGH: "High",
  URGENT: "Urgent",
} satisfies Record<(typeof DIRECTIVE_PRIORITIES)[number], string>;

export const ASSIGNMENT_STATUS_LABELS = {
  PENDING_ACKNOWLEDGEMENT: "Awaiting acknowledgement",
  ACKNOWLEDGED: "Acknowledged",
  IN_PROGRESS: "In progress",
  COMPLETED: "Completed",
  CLARIFICATION_REQUESTED: "Clarification requested",
  CLOSED: "Closed by CEO Office",
} satisfies Record<(typeof ASSIGNMENT_STATUSES)[number], string>;

export const CLARIFICATION_REASON_LABELS = {
  LAW: "Conflicts with the law",
  CONSTITUTIONAL_DOCUMENTS: "Conflicts with the constitutional documents",
  BOARD_RESOLUTION: "Conflicts with a Board resolution",
  DONOR_RESTRICTION: "Conflicts with a donor restriction",
  OPERATIONAL_IMPOSSIBILITY: "Not possible to carry out",
} satisfies Record<(typeof CLARIFICATION_REASONS)[number], string>;

export const CLARIFICATION_DECISION_LABELS = {
  REOPEN: "Reopen: the office carries out the directive",
  CLOSE: "Close: the office is released from the directive",
} satisfies Record<(typeof CLARIFICATION_DECISIONS)[number], string>;

export const INSTITUTION_STATUS_LABELS = {
  PROPOSED: "Proposed",
  ACTIVE: "Active",
  SUSPENDED: "Suspended",
  CLOSED: "Closed",
} satisfies Record<(typeof INSTITUTION_STATUSES)[number], string>;

export const AGREEMENT_STATUS_LABELS = {
  DRAFT: "Draft",
  UNDER_LEGAL_REVIEW: "Under legal review",
  APPROVED: "Approved",
  EXPIRED: "Expired",
} satisfies Record<(typeof AGREEMENT_STATUSES)[number], string>;

/** `{ value, label }` pairs for a select, in the order the labels are written. */
export function toOptions(labels: Record<string, string>): { value: string; label: string }[] {
  return Object.entries(labels).map(([value, label]) => ({ value, label }));
}
