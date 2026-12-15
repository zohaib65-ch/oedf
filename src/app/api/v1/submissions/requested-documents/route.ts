import { requestedDocumentsSchema } from "@/lib/validations/submission";
import { withApiHandler } from "@/server/http/handler";
import { readJson } from "@/server/http/request";
import { ok } from "@/server/http/responses";
import { FORM_RATE_LIMIT, guardPublicRequest } from "@/server/security/public-form-guard";
import { submitRequestedDocuments } from "@/server/services/submission.service";

// The applicant sends the files the office asked for, proving it is theirs with the reference
// number and email, as on the status lookup.
export const POST = withApiHandler(async (request) => {
  const input = await readJson(request, requestedDocumentsSchema);
  await guardPublicRequest(request, {
    scope: "requested-documents",
    ...FORM_RATE_LIMIT,
    faxNumber: input.faxNumber,
    targets: [input.referenceNumber, input.email],
  });
  return ok(await submitRequestedDocuments(input));
});
