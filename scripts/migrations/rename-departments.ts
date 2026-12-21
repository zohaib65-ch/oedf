// Renames the four departments in a database to the change request's names (December 2026). Run
// once per database, then sync the indexes. It keeps each office's id, director name and
// notification email, so users, messages and directives stay linked to the same office.
//
//   npm run db:rename-departments -- --database=oedf-dev            shows what would change
//   npm run db:rename-departments -- --database=oedf-dev --confirm  changes it
//
// It uses the cluster in MONGODB_URI with the database named here, so the name is always typed out.
// Running it again changes nothing: offices already renamed are skipped.
import { parseArgs } from "node:util";

import { MongoClient } from "mongodb";

import { DEPARTMENTS } from "@/lib/constants/departments";

import { chooseDatabase } from "../database-target";

/** The old codes, in the same order as the new ones: each department keeps its place. */
const OLD_TO_NEW_CODES = {
  CEO_OFFICE: "CEO_OFFICE",
  ADMISSIONS_SCHOLARSHIPS: "WORKFORCE_SCHOLARSHIP_ADMISSION",
  HR_TEACHER_MANAGEMENT: "ENTERPRISE_JOB_CREATION",
  INSTITUTIONAL_DEVELOPMENT: "VOCATIONAL_TECHNICAL_TRAINING",
  RESEARCH_POLICY: "MENTAL_HEALTH_RESEARCH_COUNSELLING",
} as const;

interface DepartmentDocument {
  code: string;
  name: string;
}

const { values } = parseArgs({
  options: { database: { type: "string" }, confirm: { type: "boolean", default: false } },
});
// These scripts always need the name typed out, even for a development database.
if (!values.database) {
  throw new Error("Pass --database=<name>.");
}
const database = chooseDatabase();
const uri = process.env.MONGODB_URI ?? "";

const client = await MongoClient.connect(uri);
try {
  const departments = client.db(database).collection<DepartmentDocument>("departments");
  console.info(`Database ${database}:`);
  let changes = 0;
  for (const [oldCode, newCode] of Object.entries(OLD_TO_NEW_CODES)) {
    const seed = DEPARTMENTS.find((department) => department.code === newCode);
    if (!seed) {
      throw new Error(`No office ${newCode} in DEPARTMENTS.`);
    }
    const current = await departments.findOne({ code: { $in: [oldCode, newCode] } });
    if (!current) {
      console.info(`  ${seed.name}: no office found (run npm run db:seed to create it)`);
      continue;
    }
    if (current.code === newCode && current.name === seed.name) {
      console.info(`  ${seed.name}: already up to date`);
      continue;
    }
    changes += 1;
    console.info(`  ${current.name} → ${seed.name}`);
    if (values.confirm) {
      await departments.updateOne(
        { code: current.code },
        {
          $set: {
            code: seed.code,
            slug: seed.slug,
            name: seed.name,
            purpose: seed.purpose,
            responsibilities: seed.responsibilities,
            order: seed.order,
            updatedAt: new Date(),
          },
        },
      );
    }
  }
  if (changes === 0) {
    console.info("Nothing to change.");
  } else if (values.confirm) {
    console.info(
      `Renamed ${String(changes)} offices. Now run npm run db:indexes for this database.`,
    );
  } else {
    console.info("Nothing changed. Run again with --confirm to rename them.");
  }
} finally {
  await client.close();
}
