import { donationSchema, listDonationsQuerySchema } from "@/lib/validations/donation";
import { requireApiPermission } from "@/server/auth/api-session";
import { withApiHandler } from "@/server/http/handler";
import { readJson } from "@/server/http/request";
import { ok } from "@/server/http/responses";
import { FORM_RATE_LIMIT, guardPublicRequest } from "@/server/security/public-form-guard";
import { getDonations, startDonation } from "@/server/services/donation.service";

// Starts a donation: saves it as Pending and answers with the gateway page the donor pays on.
export const POST = withApiHandler(async (request) => {
  const input = await readJson(request, donationSchema);
  await guardPublicRequest(request, {
    scope: "donation",
    ...FORM_RATE_LIMIT,
    faxNumber: input.faxNumber,
  });
  return ok(await startDonation(input), 201);
});

// Every donation, for Super Admin and the CEO Office.
export const GET = withApiHandler(async (request) => {
  await requireApiPermission(request, "donations:read");
  const query = listDonationsQuerySchema.parse(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  const { items, total } = await getDonations(query);
  return Response.json({
    data: items,
    meta: { page: query.page, pageSize: query.pageSize, total },
  });
});
