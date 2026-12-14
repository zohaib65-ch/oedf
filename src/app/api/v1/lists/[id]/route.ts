import { listItemFormSchema } from "@/lib/validations/list";
import { requireApiPermission } from "@/server/auth/api-session";
import { withApiHandler } from "@/server/http/handler";
import { readJson } from "@/server/http/request";
import { ok } from "@/server/http/responses";
import { updateListItem } from "@/server/services/list.service";

// Edits an item, including making it active or inactive. Items are never deleted.
export const PATCH = withApiHandler(
  async (request, { params }: RouteContext<"/api/v1/lists/[id]">) => {
    const staff = await requireApiPermission(request, "lists:manage");
    const { id } = await params;
    const input = await readJson(request, listItemFormSchema);
    return ok(await updateListItem(staff, id, input));
  },
);
