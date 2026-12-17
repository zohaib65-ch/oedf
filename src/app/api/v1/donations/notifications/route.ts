import { z } from "zod";

import { withApiHandler } from "@/server/http/handler";
import { readJsonBody } from "@/server/http/request";
import { ok } from "@/server/http/responses";
import { syncPaymentStatus } from "@/server/services/donation.service";

// N-Genius's webhook. The body is only a hint of which donation changed: the status is read back
// from the N-Genius API, so a forged call changes nothing. Not a browser, so no same-origin check.
const webhookSchema = z.object({
  order: z.object({ merchantOrderReference: z.string().regex(/^OEDF-DON-\d{4}-\d{6,}$/) }),
});

export const POST = withApiHandler(
  async (request) => {
    const parsed = webhookSchema.safeParse(await readJsonBody(request));
    if (parsed.success) {
      await syncPaymentStatus(parsed.data.order.merchantOrderReference);
    }
    return ok({ received: true });
  },
  { isServerToServer: true },
);
