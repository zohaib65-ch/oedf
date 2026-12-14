import type { DEPARTMENT_CODES, MESSAGE_SUBJECTS } from "@/lib/constants/enums";
import { APPLICATION_STATUS_PATH, APPLY_PATH } from "@/lib/constants/site";

type DepartmentCode = (typeof DEPARTMENT_CODES)[number];

interface DepartmentSeed {
  code: DepartmentCode;
  slug: string;
  name: string;
  purpose: string;
  responsibilities: string[];
  order: number;
}

/**
 * The foundation's five offices. Names are the client's (change request, December 2026); the
 * purposes and responsibilities are short drafts the client still has to confirm
 * (docs/open-questions.md, C25). Director names are data: they are set on the office records in the
 * portal (Settings, Offices), never here.
 */
export const DEPARTMENTS: readonly DepartmentSeed[] = [
  {
    code: "CEO_OFFICE",
    slug: "chief-executive-office",
    name: "Chief Executive Office",
    purpose:
      "Provides executive leadership and oversight of the foundation and its four departments.",
    responsibilities: [
      "Final decisions and escalations",
      "Foundation-wide oversight",
      "News, events and public information",
      "Frequently asked questions",
    ],
    order: 1,
  },
  {
    code: "WORKFORCE_SCHOLARSHIP_ADMISSION",
    slug: "educational-workforce-scholarship-and-admission",
    name: "Educational Workforce, Scholarship & Admission",
    purpose:
      "Supports learners through admissions and scholarships, and builds the educational workforce.",
    responsibilities: [
      "Receive and review admission and scholarship requests",
      "Record scholarship awards and renewals",
      "Support teachers and the educational workforce",
    ],
    order: 2,
  },
  {
    code: "ENTERPRISE_JOB_CREATION",
    slug: "enterprise-business-and-job-creation",
    name: "Enterprise, Business & Job Creation",
    purpose: "Creates jobs and supports enterprise, small businesses and recruitment.",
    responsibilities: [
      "Publish and manage vacancies",
      "Review job applications",
      "Support enterprise and business initiatives",
    ],
    order: 3,
  },
  {
    code: "VOCATIONAL_TECHNICAL_TRAINING",
    slug: "vocational-skills-and-technical-training",
    name: "Vocational Skills and Technical Training",
    purpose:
      "Runs vocational and technical training with the foundation's partner institutions and programs.",
    responsibilities: [
      "Manage vocational and technical training programs",
      "Maintain the register of partner institutions",
      "Manage agreements and performance reviews",
    ],
    order: 4,
  },
  {
    code: "MENTAL_HEALTH_RESEARCH_COUNSELLING",
    slug: "mental-health-research-and-career-counselling",
    name: "Mental Health, Research & Career Counselling",
    purpose:
      "Offers mental health support and career counselling, and produces research to guide the foundation.",
    responsibilities: [
      "Mental health support and career counselling",
      "Publish reports, policy papers, studies and briefs",
      "Issue directives and follow their progress",
    ],
    order: 5,
  },
];

/**
 * The office part of a submission's reference number: OEDF-CEO-… for the CEO Office and
 * OEDF-D1-… to OEDF-D4-… for the departments.
 */
export const DEPARTMENT_REFERENCE_CODES = {
  CEO_OFFICE: "CEO",
  WORKFORCE_SCHOLARSHIP_ADMISSION: "D1",
  ENTERPRISE_JOB_CREATION: "D2",
  VOCATIONAL_TECHNICAL_TRAINING: "D3",
  MENTAL_HEALTH_RESEARCH_COUNSELLING: "D4",
} as const satisfies Record<DepartmentCode, string>;

/**
 * Each office's `office` URL parameter on the Apply page, for example `/apply?office=department-04`.
 * Short and stable, unlike the office's page slug.
 */
export const OFFICE_APPLY_KEYS = {
  CEO_OFFICE: "ceo-office",
  WORKFORCE_SCHOLARSHIP_ADMISSION: "department-01",
  ENTERPRISE_JOB_CREATION: "department-02",
  VOCATIONAL_TECHNICAL_TRAINING: "department-03",
  MENTAL_HEALTH_RESEARCH_COUNSELLING: "department-04",
} as const satisfies Record<DepartmentCode, string>;

/** The Apply page with an office, and optionally one of its categories, already chosen. */
function applyHref(office: DepartmentCode, category?: string): string {
  const params = new URLSearchParams({ office: OFFICE_APPLY_KEYS[office] });
  if (category) {
    params.set("category", category);
  }
  return `${APPLY_PATH}?${params.toString()}`;
}

/** Public pages that belong to each office, shown on its page. */
export const DEPARTMENT_RELATED_PAGES: Record<
  DepartmentCode,
  readonly { label: string; href: string }[]
> = {
  CEO_OFFICE: [
    { label: "Apply online", href: applyHref("CEO_OFFICE") },
    { label: "News and events", href: "/news" },
    { label: "Frequently asked questions", href: "/faqs" },
    { label: "Governance", href: "/governance" },
  ],
  WORKFORCE_SCHOLARSHIP_ADMISSION: [
    { label: "Apply online", href: applyHref("WORKFORCE_SCHOLARSHIP_ADMISSION") },
    { label: "Application status", href: APPLICATION_STATUS_PATH },
  ],
  ENTERPRISE_JOB_CREATION: [
    { label: "Apply online", href: applyHref("ENTERPRISE_JOB_CREATION") },
    { label: "Careers and open vacancies", href: "/careers" },
  ],
  VOCATIONAL_TECHNICAL_TRAINING: [
    { label: "Apply online", href: applyHref("VOCATIONAL_TECHNICAL_TRAINING") },
    { label: "Programs", href: "/programs" },
    { label: "Institutions", href: "/institutions" },
  ],
  MENTAL_HEALTH_RESEARCH_COUNSELLING: [
    { label: "Apply online", href: applyHref("MENTAL_HEALTH_RESEARCH_COUNSELLING") },
    { label: "Research and publications", href: "/research" },
  ],
};

/** The office a contact message goes to, by its subject. */
export const SUBJECT_DEPARTMENT_CODE = {
  GENERAL: "CEO_OFFICE",
  ADMISSIONS: "WORKFORCE_SCHOLARSHIP_ADMISSION",
  SCHOLARSHIPS: "WORKFORCE_SCHOLARSHIP_ADMISSION",
  CAREERS: "ENTERPRISE_JOB_CREATION",
  PARTNERSHIPS: "VOCATIONAL_TECHNICAL_TRAINING",
  OTHER: "CEO_OFFICE",
} satisfies Record<(typeof MESSAGE_SUBJECTS)[number], DepartmentCode>;

/** The title of the person who leads an office, shown beside their name. */
export function officeHeadTitle(code: (typeof DEPARTMENT_CODES)[number]): string {
  return code === "CEO_OFFICE" ? "Chief Executive Officer" : "Director";
}
