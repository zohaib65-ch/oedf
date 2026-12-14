import { requireApiPermission } from "@/server/auth/api-session";
import { withApiHandler } from "@/server/http/handler";
import { ok } from "@/server/http/responses";
import { createSubmissionInstitution } from "@/server/services/submission-review.service";

// Creates the Institution record of an approved branch or affiliation application. Audit-logged.
export const POST = withApiHandler(
  async (request, { params }: RouteContext<"/api/v1/submissions/[id]/institution">) => {
    const staff = await requireApiPermission(request, "institutions:publish");
    const { id } = await params;
    return ok(await createSubmissionInstitution(staff, id), 201);
  },
);
