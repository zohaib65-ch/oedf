import { z } from "zod";

import { MAX_FORM_UPLOAD_MB, megabytesToBytes, UPLOAD_PURPOSES } from "@/lib/constants/uploads";

/**
 * What the browser sends to ask for permission to upload one file. A form file names its form and
 * field, so it lands in that form's folder and is checked against the field's size limit.
 */
export const uploadRequestSchema = z.object({
  purpose: z.enum(UPLOAD_PURPOSES),
  fileName: z.string().trim().min(1).max(255),
  bytes: z
    .number()
    .int()
    .positive()
    .max(megabytesToBytes(MAX_FORM_UPLOAD_MB), "This file is too large"),
  formKey: z
    .string()
    .max(100)
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  fieldKey: z
    .string()
    .max(100)
    .regex(/^[a-z][a-zA-Z0-9]*$/)
    .optional(),
});

export type UploadRequest = z.infer<typeof uploadRequestSchema>;

/** What the server answers: everything the browser needs to upload one file straight to Cloudinary. */
export interface UploadPermission {
  uploadUrl: string;
  apiKey: string;
  timestamp: number;
  signature: string;
  publicId: string;
  type: string;
  tags: string;
  allowedFormats: string;
  resourceType: "image" | "raw";
}
