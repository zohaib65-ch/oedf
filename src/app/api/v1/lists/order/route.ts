import { listOrderSchema } from "@/lib/validations/list";
import { requireApiPermission } from "@/server/auth/api-session";
import { withApiHandler } from "@/server/http/handler";
import { readJson } from "@/server/http/request";
import { reorderListItems } from "@/server/services/list.service";

// `{ list, categoryId, ids }`: every item of the list (or of one category), first to last.
export const PATCH = withApiHandler(async (request) => {
  const staff = await requireApiPermission(request, "lists:manage");
  await reorderListItems(staff, await readJson(request, listOrderSchema));
  return new Response(null, { status: 204 });
});
