import type { DEPARTMENT_CODES, ROLES } from "@/lib/constants/enums";

type Role = (typeof ROLES)[number];
type DepartmentCode = (typeof DEPARTMENT_CODES)[number];

/** Every action a staff member can be allowed to do. One list, used by the UI and the server. */
const PERMISSIONS = [
  "dashboard:read",
  "submissions:read",
  "submissions:review",
  "submissions:decide",
  "submissions:export",
  "awards:read",
  "awards:manage",
  "lists:manage",
  "vacancies:read",
  "vacancies:write",
  "vacancies:publish",
  "job-applications:read",
  "job-applications:review",
  "job-applications:export",
  "placements:read",
  "placements:manage",
  "placements:export",
  "placements:recommend",
  "institutions:read",
  "institutions:write",
  "institutions:publish",
  "programs:read",
  "programs:write",
  "programs:publish",
  "publications:read",
  "publications:write",
  "publications:publish",
  "directives:read",
  "directives:issue",
  "directives:respond",
  "directives:update",
  "directives:resolve",
  "news:manage",
  "faqs:manage",
  "content:delete",
  "messages:read",
  "messages:manage",
  "donations:read",
  "users:manage",
  "team:manage",
  "settings:read",
  "settings:manage",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

const STAFF_PERMISSIONS = [
  "dashboard:read",
  "submissions:read",
  "submissions:review",
  "awards:read",
  "vacancies:read",
  "vacancies:write",
  "job-applications:read",
  "job-applications:review",
  "placements:read",
  "placements:manage",
  "institutions:read",
  "institutions:write",
  "programs:read",
  "programs:write",
  "publications:read",
  "publications:write",
  "directives:read",
  "directives:update",
  "messages:read",
  "messages:manage",
] as const satisfies readonly Permission[];

const DIRECTOR_PERMISSIONS = [
  ...STAFF_PERMISSIONS,
  "submissions:decide",
  "submissions:export",
  "job-applications:export",
  "placements:export",
  "placements:recommend",
  "awards:manage",
  "lists:manage",
  "vacancies:publish",
  "institutions:publish",
  "programs:publish",
  "publications:publish",
  "directives:issue",
  "directives:respond",
  "content:delete",
] as const satisfies readonly Permission[];

const CEO_OFFICE_PERMISSIONS = [
  "dashboard:read",
  "submissions:read",
  "submissions:review",
  "submissions:decide",
  "submissions:export",
  "awards:read",
  "vacancies:read",
  "job-applications:read",
  "job-applications:export",
  "placements:read",
  "placements:export",
  "institutions:read",
  "programs:read",
  "publications:read",
  "directives:read",
  "directives:respond",
  "directives:resolve",
  "news:manage",
  "faqs:manage",
  "content:delete",
  "messages:read",
  "messages:manage",
  "donations:read",
] as const satisfies readonly Permission[];

/**
 * The President leads the Office of the President as its Director does an office: they decide on
 * its submissions. Modules owned by another office stay closed to them (`OWNING_OFFICE`).
 */
const PRESIDENT_PERMISSIONS = DIRECTOR_PERMISSIONS;

/** What each role may do. The one place access is decided. */
const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  SUPER_ADMIN: PERMISSIONS,
  CEO_OFFICE: CEO_OFFICE_PERMISSIONS,
  PRESIDENT: PRESIDENT_PERMISSIONS,
  DIRECTOR: DIRECTOR_PERMISSIONS,
  STAFF: STAFF_PERMISSIONS,
};

/**
 * Modules one office owns. A Director or Staff member holds these permissions only inside their own
 * office; Super Admin and the CEO Office are not tied to an office. Permissions not listed here
 * (submissions, directives, dashboard, messages, lists) are open to every office, and the service
 * narrows what they see: every office has its own submissions (`submission-access.ts`) and lists
 * (`LIST_DEFINITIONS`).
 */
const OWNING_OFFICE: Partial<Record<string, DepartmentCode>> = {
  awards: "WORKFORCE_SCHOLARSHIP_ADMISSION",
  vacancies: "ENTERPRISE_JOB_CREATION",
  "job-applications": "ENTERPRISE_JOB_CREATION",
  placements: "ENTERPRISE_JOB_CREATION",
  institutions: "VOCATIONAL_TECHNICAL_TRAINING",
  programs: "VOCATIONAL_TECHNICAL_TRAINING",
  publications: "MENTAL_HEALTH_RESEARCH_COUNSELLING",
};

const OFFICE_FREE_ROLES: ReadonlySet<Role> = new Set(["SUPER_ADMIN", "CEO_OFFICE"]);

/** The only office a President account can belong to. */
export const PRESIDENT_OFFICE: DepartmentCode = "PRESIDENT_OFFICE";

/** Only the research department (Department 04) issues directives. */
export const DIRECTIVE_OFFICE: DepartmentCode = "MENTAL_HEALTH_RESEARCH_COUNSELLING";

export interface PermissionSubject {
  role: Role;
  departmentCode: DepartmentCode | null;
}

export function hasPermission(subject: PermissionSubject, permission: Permission): boolean {
  if (!ROLE_PERMISSIONS[subject.role].includes(permission)) {
    return false;
  }
  if (OFFICE_FREE_ROLES.has(subject.role)) {
    return true;
  }
  if (permission === "directives:issue") {
    return subject.departmentCode === DIRECTIVE_OFFICE;
  }
  const owner = OWNING_OFFICE[permission.split(":")[0] ?? ""];
  return owner === undefined || owner === subject.departmentCode;
}
