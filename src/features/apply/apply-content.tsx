import { connection } from "next/server";

import { ApplyPortal } from "@/features/apply/apply-portal";
import { OFFICE_APPLY_KEYS, officeHeadTitle } from "@/lib/constants/departments";
import { getDepartments } from "@/server/services/department.service";
import { getListOptions } from "@/server/services/list.service";
import { getUploadLimits } from "@/server/services/site-settings.service";

const HEAD_PLACEHOLDER = "To be appointed";

/** The offices, the file size limits from Settings and the lists' items, for the one public form. */
export async function ApplyContent() {
  await connection();
  const [offices, uploadLimits, lists] = await Promise.all([
    getDepartments(),
    getUploadLimits(),
    getListOptions(),
  ]);
  return (
    <ApplyPortal
      uploadLimits={uploadLimits}
      lists={lists}
      offices={offices.map((office) => ({
        code: office.code,
        key: OFFICE_APPLY_KEYS[office.code],
        name: office.name,
        purpose: office.purpose,
        head: `${officeHeadTitle(office.code)}: ${office.directorName || HEAD_PLACEHOLDER}`,
      }))}
    />
  );
}
