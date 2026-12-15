import { findFormDefinition } from "@/features/forms/form-registry";
import { buildSubmissionSchema } from "@/features/forms/submission-schema";
import { listSubmissionsQuerySchema, submissionFormKeySchema } from "@/lib/validations/submission";
import { requireApiPermission } from "@/server/auth/api-session";
import { AppError } from "@/server/http/errors";
import { withApiHandler } from "@/server/http/handler";
import { readJsonBody } from "@/server/http/request";
import { ok } from "@/server/http/responses";
import {
  FORM_RATE_LIMIT,
  guardPublicRequest,
  REFERENCE_CHECK_TARGET_SCOPE,
} from "@/server/security/public-form-guard";
import { getSubmissions } from "@/server/services/submission-review.service";
import { referenceCheckTargets, submitForm } from "@/server/services/submission.service";

// Any public form. The body names its form, and that form's own schema then checks it in full.
export const POST = withApiHandler(async (request) => {
  const body = await readJsonBody(request);
  const { formKey } = submissionFormKeySchema.parse(body);
  const definition = findFormDefinition(formKey);
  if (!definition) {
    throw new AppError("NOT_FOUND", "This form could not be found.");
  }
  const input = buildSubmissionSchema(definition).parse(body);
  await guardPublicRequest(request, {
    scope: `submission:${formKey}`,
    ...FORM_RATE_LIMIT,
    faxNumber: input.faxNumber,
    targets: referenceCheckTargets(definition, input),
    targetScope: REFERENCE_CHECK_TARGET_SCOPE,
  });
  return ok(await submitForm(definition, input), 201);
});

// Staff list of the submissions this person may see. Only the last four CNIC digits are returned.
export const GET = withApiHandler(async (request) => {
  const staff = await requireApiPermission(request, "submissions:read");
  const query = listSubmissionsQuerySchema.parse(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  const { items, total } = await getSubmissions(staff, query);
  return Response.json({
    data: items,
    meta: { page: query.page, pageSize: query.pageSize, total },
  });
});
