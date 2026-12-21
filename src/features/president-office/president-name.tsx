import { connection } from "next/server";

import { getOffice } from "@/server/services/department.service";

const NAME_PLACEHOLDER = "To be appointed";

/** The President's name, set on the office in the portal (Settings, Offices). */
export async function PresidentName() {
  await connection();
  const office = await getOffice("PRESIDENT_OFFICE");
  return <p>{office?.directorName || NAME_PLACEHOLDER}</p>;
}
