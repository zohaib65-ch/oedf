import { requireApiPermission } from "@/server/auth/api-session";
import { withApiHandler } from "@/server/http/handler";
import { ok } from "@/server/http/responses";
import { openSubmission } from "@/server/services/submission-review.service";

export const GET = withApiHandler(
  async (request, { params }: RouteContext<"/api/v1/submissions/[id]">) => {
    const staff = await requireApiPermission(request, "submissions:read");
    const { id } = await params;
    return ok(await openSubmission(staff, id));
  },
);
