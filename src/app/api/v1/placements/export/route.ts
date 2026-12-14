import { listPlacementsQuerySchema } from "@/lib/validations/placement";
import { requireApiPermission } from "@/server/auth/api-session";
import { withApiHandler } from "@/server/http/handler";
import { csvResponse } from "@/server/lib/csv";
import { exportPlacements } from "@/server/services/export.service";

// The list's filters, search and sort, as a CSV download. Audit-logged.
export const GET = withApiHandler(async (request) => {
  const staff = await requireApiPermission(request, "placements:export");
  const query = listPlacementsQuerySchema.parse(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  const { fileName, csv } = await exportPlacements(staff, query);
  return csvResponse(fileName, csv);
});
