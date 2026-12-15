import { STAFF_UPLOAD_PURPOSES } from "@/lib/constants/uploads";
import { uploadRequestSchema } from "@/lib/validations/upload";
import { requireApiSession } from "@/server/auth/api-session";
import { withApiHandler } from "@/server/http/handler";
import { readJson } from "@/server/http/request";
import { ok } from "@/server/http/responses";
import { guardPublicRequest, UPLOAD_RATE_LIMIT } from "@/server/security/public-form-guard";
import { enforceRateLimit } from "@/server/security/rate-limit";
import { createUploadPermission } from "@/server/services/upload.service";

const STAFF_PURPOSES: ReadonlySet<string> = new Set(STAFF_UPLOAD_PURPOSES);
const STAFF_UPLOAD_RATE_LIMIT = { limit: 60, windowMs: 10 * 60 * 1000 } as const;

// Visitors' uploads are rate-limited, and the file itself is checked after the upload. Staff
// purposes (images, agreements) need a signed-in staff member; the record the file is saved to
// checks the permission.
export const POST = withApiHandler(async (request) => {
  const input = await readJson(request, uploadRequestSchema);
  if (STAFF_PURPOSES.has(input.purpose)) {
    const staff = await requireApiSession(request);
    await enforceRateLimit({
      scope: "staff-upload",
      subject: staff.id,
      ...STAFF_UPLOAD_RATE_LIMIT,
    });
  } else {
    await guardPublicRequest(request, {
      scope: "upload",
      ...UPLOAD_RATE_LIMIT,
    });
  }
  return ok(await createUploadPermission(input));
});
