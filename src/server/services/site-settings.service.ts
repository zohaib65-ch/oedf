import "server-only";
import { cacheLife, cacheTag } from "next/cache";

import { CACHE_TAGS } from "@/lib/constants/cache-tags";
import {
  DEFAULT_FORM_UPLOAD_MB,
  DEFAULT_RESEARCH_UPLOAD_MB,
  megabytesToBytes,
  type UploadLimits,
} from "@/lib/constants/uploads";
import {
  findPublicSiteSettings,
  type PublicSiteSettingsRecord,
} from "@/server/repositories/site-settings.repository";

/** Settings shown in the public header and footer. Cached until the settings are saved. */
export async function getPublicSiteSettings(): Promise<PublicSiteSettingsRecord | null> {
  "use cache";
  cacheTag(CACHE_TAGS.settings);
  cacheLife("hours");
  return findPublicSiteSettings();
}

/**
 * The largest file a public form accepts, from Settings: the form-file limit (5 MB until it is
 * changed) and the research-file limit (10 MB until it is changed).
 */
export async function getUploadLimits(): Promise<UploadLimits> {
  const settings = await getPublicSiteSettings();
  return {
    form: megabytesToBytes(settings?.maxUploadMb ?? DEFAULT_FORM_UPLOAD_MB),
    research: megabytesToBytes(settings?.maxResearchUploadMb ?? DEFAULT_RESEARCH_UPLOAD_MB),
  };
}
