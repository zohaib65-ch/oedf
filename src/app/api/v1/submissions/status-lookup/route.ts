import { statusLookupSchema } from "@/lib/validations/submission";
import { withApiHandler } from "@/server/http/handler";
import { readJson } from "@/server/http/request";
import { ok } from "@/server/http/responses";
import { guardPublicRequest, LOOKUP_RATE_LIMIT } from "@/server/security/public-form-guard";
import { lookupSubmissionStatus } from "@/server/services/submission.service";

export const POST = withApiHandler(async (request) => {
  const input = await readJson(request, statusLookupSchema);
  await guardPublicRequest(request, {
    scope: "status-lookup",
    ...LOOKUP_RATE_LIMIT,
    faxNumber: input.faxNumber,
    targets: [input.referenceNumber, input.email],
  });
  return ok(await lookupSubmissionStatus(input));
});
