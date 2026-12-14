import type { DEPARTMENT_CODES, LIST_KEYS } from "@/lib/constants/enums";

export type ListKey = (typeof LIST_KEYS)[number];

interface ListDefinition {
  /** The office whose Director (and Super Admin) manages the list. */
  office: (typeof DEPARTMENT_CODES)[number];
  /** What one item is called, for buttons and messages: "course". */
  noun: string;
  description: string;
  /** Each item belongs to one item of this list (a course to its category). */
  categoryList?: ListKey;
  /** Each item also has a description, eligibility and duration, all required (courses). */
  hasDetails?: boolean;
}

/**
 * The lists offices manage in the portal's Lists module, without code changes. Forms offer the
 * active items of a list as choices (a `listChoice` field), in the order set here.
 */
export const LIST_DEFINITIONS: Record<ListKey, ListDefinition> = {
  COURSE_CATEGORIES: {
    office: "WORKFORCE_SCHOLARSHIP_ADMISSION",
    noun: "category",
    description:
      "The groups of the course catalogue. Teacher applicants also choose the subjects they taught from these.",
  },
  COURSES: {
    office: "WORKFORCE_SCHOLARSHIP_ADMISSION",
    noun: "course",
    description:
      "The courses students can choose on Student Registration, grouped by category, with their description, eligibility and duration.",
    categoryList: "COURSE_CATEGORIES",
    hasDetails: true,
  },
  SCHOLARSHIP_CATEGORIES: {
    office: "WORKFORCE_SCHOLARSHIP_ADMISSION",
    noun: "category",
    description: "The categories applicants choose from on the Scholarship Application.",
  },
  JOB_CATEGORIES: {
    office: "ENTERPRISE_JOB_CREATION",
    noun: "category",
    description: "The job categories job seekers choose from on Job Seeker Registration.",
  },
  BUSINESS_CATEGORIES: {
    office: "ENTERPRISE_JOB_CREATION",
    noun: "category",
    description:
      "The categories applicants choose from on the Business & Entrepreneurship Application.",
  },
  INTERNSHIP_CATEGORIES: {
    office: "ENTERPRISE_JOB_CREATION",
    noun: "field",
    description: "The fields applicants choose from on Internship & Apprenticeship Registration.",
  },
};

/** The items `npm run db:seed` adds to an empty list: the client's own lists. */
export const LIST_SEEDS: Partial<Record<ListKey, readonly string[]>> = {
  COURSE_CATEGORIES: [
    "Academic Subjects",
    "English Language",
    "Mathematics",
    "General Science",
    "Physics, Chemistry and Biology",
    "Quran Translation & Studies",
    "Computer Education",
    "Digital Learning",
    "Personal Development",
    "Women Empowerment Programs",
  ],
  JOB_CATEGORIES: [
    "Teaching & Education",
    "Office Administration",
    "Computer & Information Technology",
    "Digital Marketing",
    "Graphic Designing",
    "Web Development",
    "Accounting & Finance",
    "Sales & Marketing",
    "Customer Services",
    "Technical & Engineering",
    "Business Management",
    "Skilled & General Labour",
    "Other Job Categories",
  ],
  BUSINESS_CATEGORIES: [
    "Small Business",
    "Retail & Trading",
    "Agriculture & Livestock",
    "E-Commerce",
    "Online Business",
    "Women Entrepreneurship",
    "Home-Based Business",
    "Service-Based Business",
    "Manufacturing & Production",
    "Social Enterprise",
  ],
  INTERNSHIP_CATEGORIES: [
    "Education & Teaching",
    "Computer & Information Technology",
    "Business Management",
    "Office Administration",
    "Digital Marketing",
    "Accounting & Finance",
    "Research & Development",
    "Communication & Media",
    "Entrepreneurship",
  ],
};

/** An active list item as a form offers it. */
export interface ListOption {
  id: string;
  name: string;
  /** The category item's id ("" when the list has none). */
  categoryId: string;
  description: string;
  eligibility: string;
  duration: string;
}

/** The active items of every list, for the public forms. */
export type ListOptions = Record<ListKey, readonly ListOption[]>;
