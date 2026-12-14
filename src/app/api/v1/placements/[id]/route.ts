import { requireApiPermission } from "@/server/auth/api-session";
import { withApiHandler } from "@/server/http/handler";
import { ok } from "@/server/http/responses";
import { getPlacementDetail } from "@/server/services/placement.service";

export const GET = withApiHandler(
  async (request, { params }: RouteContext<"/api/v1/placements/[id]">) => {
    await requireApiPermission(request, "placements:read");
    const { id } = await params;
    return ok(await getPlacementDetail(id));
  },
);
