import "server-only";
import { cacheLife, cacheTag } from "next/cache";

import { CACHE_TAGS } from "@/lib/constants/cache-tags";
import { hasDepartmentPage } from "@/lib/constants/departments";
import {
  findDepartmentBySlug,
  listDepartments,
  type DepartmentRecord,
} from "@/server/repositories/department.repository";

/** All offices in display order. */
export async function getDepartments(): Promise<DepartmentRecord[]> {
  "use cache";
  cacheTag(CACHE_TAGS.departments);
  cacheLife("hours");
  return listDepartments();
}

/** The offices with a page under /departments: every office but the Office of the President. */
export async function getDepartmentPages(): Promise<DepartmentRecord[]> {
  return (await getDepartments()).filter((department) => hasDepartmentPage(department.code));
}

/** An office's /departments page, or null (the Office of the President has its own page). */
export async function getDepartment(slug: string): Promise<DepartmentRecord | null> {
  "use cache";
  cacheTag(CACHE_TAGS.departments);
  cacheLife("hours");
  const department = await findDepartmentBySlug(slug);
  return department && hasDepartmentPage(department.code) ? department : null;
}

/** One office by its code, for its own page (the Office of the President). */
export async function getOffice(code: DepartmentRecord["code"]): Promise<DepartmentRecord | null> {
  return (await getDepartments()).find((department) => department.code === code) ?? null;
}
