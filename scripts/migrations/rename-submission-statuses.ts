// Renames submission statuses to the client's list (December 2026): New → Submitted, More
// information needed → Documents Required, Accepted → Approved, Declined → Rejected. It changes each
// submission's status and the from and to of every entry in its history. Run once per database.
//
//   npm run db:rename-submission-statuses -- --database=oedf-dev            shows what would change
//   npm run db:rename-submission-statuses -- --database=oedf-dev --confirm  changes it
//
// It uses the cluster in MONGODB_URI with the database named here, so the name is always typed out.
// Running it again changes nothing: renamed statuses are no longer found.
import { parseArgs } from "node:util";

import { MongoClient } from "mongodb";

import { chooseDatabase } from "../database-target";

const OLD_TO_NEW_STATUSES = {
  NEW: "SUBMITTED",
  MORE_INFO_NEEDED: "DOCUMENTS_REQUIRED",
  ACCEPTED: "APPROVED",
  DECLINED: "REJECTED",
} as const;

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
  const submissions = client.db(database).collection("submissions");
  console.info(`Database ${database}:`);
  let changes = 0;
  for (const [oldStatus, newStatus] of Object.entries(OLD_TO_NEW_STATUSES)) {
    const current = await submissions.countDocuments({ status: oldStatus });
    const inHistory = await submissions.countDocuments({
      $or: [{ "statusHistory.from": oldStatus }, { "statusHistory.to": oldStatus }],
    });
    changes += current + inHistory;
    console.info(
      `  ${oldStatus} → ${newStatus}: ${String(current)} submissions, ${String(inHistory)} with it in their history`,
    );
    if (values.confirm) {
      await submissions.updateMany({ status: oldStatus }, { $set: { status: newStatus } });
      await submissions.updateMany(
        { "statusHistory.from": oldStatus },
        { $set: { "statusHistory.$[entry].from": newStatus } },
        { arrayFilters: [{ "entry.from": oldStatus }] },
      );
      await submissions.updateMany(
        { "statusHistory.to": oldStatus },
        { $set: { "statusHistory.$[entry].to": newStatus } },
        { arrayFilters: [{ "entry.to": oldStatus }] },
      );
    }
  }
  if (changes === 0) {
    console.info("Nothing to change.");
  } else if (values.confirm) {
    console.info("Statuses renamed.");
  } else {
    console.info("Nothing changed. Run again with --confirm to rename them.");
  }
} finally {
  await client.close();
}
