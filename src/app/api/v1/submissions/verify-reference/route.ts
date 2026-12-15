import { referenceCheckSchema } from "@/lib/validations/submission";
import { withApiHandler } from "@/server/http/handler";
import { readJson } from "@/server/http/request";
import { ok } from "@/server/http/responses";
import {
  guardPublicRequest,
  LOOKUP_RATE_LIMIT,
  REFERENCE_CHECK_TARGET_SCOPE,
} from "@/server/security/public-form-guard";
import { checkReference } from "@/server/services/submission.service";

// An appeal's reference check before it is sent. Rate-limited like the status lookup, so reference
// numbers cannot be tried one after another.
export const POST = withApiHandler(async (request) => {
  const input = await readJson(request, referenceCheckSchema);
  await guardPublicRequest(request, {
    scope: "reference-check",
    ...LOOKUP_RATE_LIMIT,
    targetScope: REFERENCE_CHECK_TARGET_SCOPE,
    faxNumber: input.faxNumber,
    targets: [input.referenceNumber, input.phone],
  });
  return ok({ answers: await checkReference(input) });
});
