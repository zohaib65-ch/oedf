import { listItemFormSchema } from "@/lib/validations/list";
import { requireApiPermission } from "@/server/auth/api-session";
import { withApiHandler } from "@/server/http/handler";
import { readJson } from "@/server/http/request";
import { ok } from "@/server/http/responses";
import { createListItem, getManagedListItems } from "@/server/services/list.service";

// Every item of the lists this person manages (their office's; every list for Super Admin).
export const GET = withApiHandler(async (request) => {
  const staff = await requireApiPermission(request, "lists:manage");
  return ok(await getManagedListItems(staff));
});

export const POST = withApiHandler(async (request) => {
  const staff = await requireApiPermission(request, "lists:manage");
  const input = await readJson(request, listItemFormSchema);
  return ok(await createListItem(staff, input), 201);
});
