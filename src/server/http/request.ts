import "server-only";
import type { z } from "zod";

import { AppError } from "@/server/http/errors";

const MAX_BODY_BYTES = 100_000;

function tooLarge(): AppError {
  return new AppError("PAYLOAD_TOO_LARGE", "The request is too large.");
}

/**
 * Reads the body as text, counting bytes, and stops as soon as it passes 100 KB, so a huge body
 * is never held in memory. A declared `Content-Length` over the limit is refused before reading.
 */
async function readLimitedText(request: Request): Promise<string> {
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) {
    throw tooLarge();
  }
  if (!request.body) {
    return "";
  }
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    total += value.byteLength;
    if (total > MAX_BODY_BYTES) {
      await reader.cancel();
      throw tooLarge();
    }
    chunks.push(value);
  }
  return new TextDecoder().decode(Buffer.concat(chunks));
}

/**
 * Reads a JSON body of at most 100 KB without checking its shape, for a route that must look at
 * part of it before it knows which schema applies.
 */
export async function readJsonBody(request: Request): Promise<unknown> {
  const text = await readLimitedText(request);
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    throw new AppError("VALIDATION_ERROR", "The request must be valid JSON.");
  }
  return body;
}

/** Reads a JSON body of at most 100 KB and validates it. Failures are readable `AppError`s. */
export async function readJson<T extends z.ZodType>(
  request: Request,
  schema: T,
): Promise<z.infer<T>> {
  return schema.parse(await readJsonBody(request));
}
