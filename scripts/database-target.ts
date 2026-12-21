import { parseArgs } from "node:util";

const DEV_SUFFIX = "-dev";

/**
 * The database a script will touch: `--database=<name>` when given, otherwise the one named in
 * MONGODB_URI. It prints the name (never the URI) before anything runs, and refuses a database
 * whose name does not end in -dev unless that name was typed out with --database. MONGODB_URI is
 * pointed at the chosen database, so `connectDb()` and `MongoClient` both use it.
 */
export function chooseDatabase(): string {
  const { values } = parseArgs({ options: { database: { type: "string" } }, strict: false });
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("Set MONGODB_URI in .env.");
  }
  if (!URL.canParse(uri)) {
    throw new Error("MONGODB_URI could not be read as a connection string.");
  }
  const url = new URL(uri);
  const flag = typeof values.database === "string" ? values.database.trim() : "";
  const name = flag || decodeURIComponent(url.pathname.replace(/^\//, ""));
  if (!name) {
    throw new Error("No database is named. Pass --database=<name>.");
  }
  console.info(`Database: ${name} (${flag ? "from --database" : "from MONGODB_URI"})`);
  if (!flag && !name.endsWith(DEV_SUFFIX)) {
    throw new Error(
      `${name} is not a development database. Pass --database=${name} to run on it anyway.`,
    );
  }
  url.pathname = `/${name}`;
  process.env.MONGODB_URI = url.toString();
  return name;
}
