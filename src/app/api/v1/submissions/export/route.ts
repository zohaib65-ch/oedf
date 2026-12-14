import { listSubmissionsQuerySchema } from "@/lib/validations/submission";
import { requireApiPermission } from "@/server/auth/api-session";
import { withApiHandler } from "@/server/http/handler";
import { csvResponse } from "@/server/lib/csv";
import { exportSubmissions } from "@/server/services/export.service";

// The list's filters, search and sort, as a CSV download without CNIC or contact details. Audit-logged.
export const GET = withApiHandler(async (request) => {
  const staff = await requireApiPermission(request, "submissions:export");
  const query = listSubmissionsQuerySchema.parse(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  const { fileName, csv } = await exportSubmissions(staff, query);
  return csvResponse(fileName, csv);
});
