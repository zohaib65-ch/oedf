import { MailIcon, UserRoundIcon, UsersRoundIcon } from "lucide-react";
import Image from "next/image";
import { connection } from "next/server";

import { ClampedText } from "@/components/shared/clamped-text";
import { EmptyState } from "@/components/shared/empty-state";
import { getTeam } from "@/server/services/team.service";

/** The published team as cards: photo (or a placeholder), name, position, contact email and bio. */
export async function TeamGrid() {
  await connection();
  const team = await getTeam();
  if (team.length === 0) {
    return (
      <EmptyState
        icon={UsersRoundIcon}
        title="Our team is coming soon"
        description="We are adding the people behind the foundation. Please check back shortly."
      />
    );
  }

  return (
    <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {team.map((member) => (
        <li
          key={member.id}
          className="flex flex-col overflow-hidden rounded-xl border border-border bg-white shadow-card"
        >
          {member.photo ? (
            <Image
              src={member.photo.url}
              alt={member.photo.alt}
              width={member.photo.width}
              height={member.photo.height}
              sizes="(min-width: 1280px) 18rem, (min-width: 1024px) 30vw, (min-width: 640px) 45vw, 90vw"
              className="aspect-square w-full object-cover object-top"
            />
          ) : (
            <div className="flex aspect-square w-full items-center justify-center bg-navy text-gold">
              <UserRoundIcon className="size-16" aria-hidden="true" />
            </div>
          )}
          <div className="flex flex-1 flex-col border-t-4 border-gold p-6">
            <h2 className="text-lg font-bold text-foreground">{member.name}</h2>
            <p className="mt-1 text-sm font-semibold text-gold-text">{member.position}</p>
            {member.bio ? (
              <ClampedText
                text={member.bio}
                lines={4}
                className="mt-3 text-sm leading-relaxed whitespace-pre-line text-muted-foreground"
              />
            ) : null}
            {member.email ? (
              <div className="mt-auto pt-5">
                <a
                  href={`mailto:${member.email}`}
                  title={member.email}
                  className="group flex items-center gap-3 border-t border-border pt-4 outline-none focus-visible:ring-2 focus-visible:ring-gold"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-navy text-gold transition-colors group-hover:bg-gold group-hover:text-navy">
                    <MailIcon className="size-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs font-bold tracking-widest text-gold-text uppercase">
                      Email
                    </span>
                    <span className="block truncate text-sm font-medium text-foreground group-hover:text-gold-text">
                      {member.email}
                    </span>
                  </span>
                </a>
              </div>
            ) : null}
          </div>
        </li>
      ))}
    </ul>
  );
}
