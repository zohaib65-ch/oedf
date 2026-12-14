import { submissionStatusChangeSchema } from "@/lib/validations/submission";
import { requireApiSession } from "@/server/auth/api-session";
import { withApiHandler } from "@/server/http/handler";
import { readJson } from "@/server/http/request";
import { ok } from "@/server/http/responses";
import { changeSubmissionStatus } from "@/server/services/submission-review.service";

// Who may make a move depends on the move, the office and the form, so the service checks it.
export const POST = withApiHandler(
  async (request, { params }: RouteContext<"/api/v1/submissions/[id]/status">) => {
    const staff = await requireApiSession(request);
    const { id } = await params;
    const input = await readJson(request, submissionStatusChangeSchema);
    return ok(await changeSubmissionStatus(staff, id, input));
  },
);
