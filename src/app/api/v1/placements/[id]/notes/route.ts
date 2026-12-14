import { placementNoteSchema } from "@/lib/validations/placement";
import { requireApiPermission } from "@/server/auth/api-session";
import { withApiHandler } from "@/server/http/handler";
import { readJson } from "@/server/http/request";
import { ok } from "@/server/http/responses";
import { addNote } from "@/server/services/placement.service";

// A note, the employer's feedback, or (the Director only) a placement recommendation.
export const POST = withApiHandler(
  async (request, { params }: RouteContext<"/api/v1/placements/[id]/notes">) => {
    const staff = await requireApiPermission(request, "placements:manage");
    const { id } = await params;
    const note = await readJson(request, placementNoteSchema);
    return ok(await addNote(staff, id, note), 201);
  },
);
