import { listPlacementsQuerySchema, placementCreateSchema } from "@/lib/validations/placement";
import { requireApiPermission } from "@/server/auth/api-session";
import { withApiHandler } from "@/server/http/handler";
import { readJson } from "@/server/http/request";
import { ok } from "@/server/http/responses";
import { getPlacements, matchCandidate } from "@/server/services/placement.service";

export const GET = withApiHandler(async (request) => {
  await requireApiPermission(request, "placements:read");
  const query = listPlacementsQuerySchema.parse(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  return ok(await getPlacements(query));
});

// Matches a registered job seeker with a vacancy. Audit-logged.
export const POST = withApiHandler(async (request) => {
  const staff = await requireApiPermission(request, "placements:manage");
  const input = await readJson(request, placementCreateSchema);
  return ok(await matchCandidate(staff, input), 201);
});
