import { requireApiPermission } from "@/server/auth/api-session";
import { withApiHandler } from "@/server/http/handler";
import { ok } from "@/server/http/responses";
import { publishSubmissionVacancy } from "@/server/services/submission-review.service";

// Publishes the vacancy of a verified employer's registration on /careers. Audit-logged.
export const POST = withApiHandler(
  async (request, { params }: RouteContext<"/api/v1/submissions/[id]/vacancy">) => {
    const staff = await requireApiPermission(request, "vacancies:publish");
    const { id } = await params;
    return ok(await publishSubmissionVacancy(staff, id), 201);
  },
);
