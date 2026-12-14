import { submissionNoteSchema } from "@/lib/validations/submission";
import { requireApiPermission } from "@/server/auth/api-session";
import { withApiHandler } from "@/server/http/handler";
import { readJson } from "@/server/http/request";
import { ok } from "@/server/http/responses";
import { addSubmissionNote } from "@/server/services/submission-review.service";

export const POST = withApiHandler(
  async (request, { params }: RouteContext<"/api/v1/submissions/[id]/notes">) => {
    const staff = await requireApiPermission(request, "submissions:review");
    const { id } = await params;
    const note = await readJson(request, submissionNoteSchema);
    return ok(await addSubmissionNote(staff, id, note), 201);
  },
);
