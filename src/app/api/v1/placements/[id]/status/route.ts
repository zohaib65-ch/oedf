import { placementStatusChangeSchema } from "@/lib/validations/placement";
import { requireApiPermission } from "@/server/auth/api-session";
import { withApiHandler } from "@/server/http/handler";
import { readJson } from "@/server/http/request";
import { ok } from "@/server/http/responses";
import { changeStatus } from "@/server/services/placement.service";

export const POST = withApiHandler(
  async (request, { params }: RouteContext<"/api/v1/placements/[id]/status">) => {
    const staff = await requireApiPermission(request, "placements:manage");
    const { id } = await params;
    const input = await readJson(request, placementStatusChangeSchema);
    return ok(await changeStatus(staff, id, input));
  },
);
