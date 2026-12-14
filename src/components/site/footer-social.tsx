import { connection } from "next/server";

import { SocialIcon, type SocialNetwork } from "@/components/site/social-icons";
import { getPublicSiteSettings } from "@/server/services/site-settings.service";

const SOCIAL_LABELS: Record<SocialNetwork, string> = {
  facebook: "Facebook",
  instagram: "Instagram",
  linkedin: "LinkedIn",
  x: "X",
  youtube: "YouTube",
};

/** Links to the foundation's social profiles. Nothing is shown until a link is added in Settings. */
export async function FooterSocial() {
  await connection();
  const settings = await getPublicSiteSettings();
  const links = (Object.keys(SOCIAL_LABELS) as SocialNetwork[]).flatMap((network) => {
    const url = settings?.social[network];
    return url ? [{ network, label: SOCIAL_LABELS[network], url }] : [];
  });
  if (links.length === 0) {
    return null;
  }

  return (
    <div>
      <p className="text-sm font-bold tracking-widest text-gold uppercase">Connect with us</p>
      <ul className="mt-4 flex flex-wrap gap-3">
        {links.map(({ network, label, url }) => (
          <li key={network}>
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              title={label}
              className="flex size-10 items-center justify-center rounded-full border border-white/10 bg-white/5 text-white transition-colors hover:border-gold hover:bg-gold hover:text-navy"
            >
              <SocialIcon network={network} className="size-4.5" />
              <span className="sr-only">{label} (opens in a new tab)</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
