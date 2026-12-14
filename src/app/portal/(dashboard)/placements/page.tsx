import { HandshakeIcon } from "lucide-react";
import type { Metadata } from "next";

import { ExportCsvButton } from "@/components/portal/export-csv-button";
import { ForbiddenView } from "@/components/portal/forbidden-view";
import { PageHeader } from "@/components/portal/page-header";
import { PortalPagination } from "@/components/portal/portal-pagination";
import { EmptyState } from "@/components/shared/empty-state";
import { MatchCandidateDialog } from "@/features/placements/match-candidate-dialog";
import { PlacementsFilter } from "@/features/placements/placements-filter";
import { PlacementsTable } from "@/features/placements/placements-table";
import { hasPermission } from "@/lib/constants/permissions";
import { buildHref } from "@/lib/query-string";
import { listPlacementsQuerySchema } from "@/lib/validations/placement";
import { checkPagePermission } from "@/server/auth/session";
import { getPlacements } from "@/server/services/placement.service";
import { getMatchableVacancyOptions } from "@/server/services/vacancy-management.service";

export const metadata: Metadata = { title: "Job placements" };

const BASE_PATH = "/portal/placements";

export default async function PlacementsPage({ searchParams }: PageProps<"/portal/placements">) {
  const access = await checkPagePermission("placements:read");
  if (!access.isAllowed) {
    return <ForbiddenView />;
  }
  const { staff } = access;
  const query = listPlacementsQuerySchema.parse(await searchParams);
  const [{ items, total }, vacancies] = await Promise.all([
    getPlacements(query),
    getMatchableVacancyOptions(),
  ]);
  const vacancyOptions = vacancies.map((vacancy) => ({ value: vacancy.id, label: vacancy.title }));
  const params = {
    q: query.q,
    status: query.status,
    vacancyId: query.vacancyId,
    from: query.from,
    to: query.to,
  };

  return (
    <>
      <PageHeader
        title="Job placements"
        description="Registered job seekers matched with vacancies: referrals, interviews, employer feedback and outcomes. Records only; nothing here employs or pays anyone."
        actions={
          <>
            {hasPermission(staff, "placements:manage") ? (
              <MatchCandidateDialog vacancies={vacancyOptions} />
            ) : null}
            {hasPermission(staff, "placements:export") ? (
              <ExportCsvButton
                href={buildHref("/api/v1/placements/export", { ...params, sort: query.sort })}
              />
            ) : null}
          </>
        }
      />
      <PlacementsFilter query={query} vacancies={vacancyOptions} />
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {total === 1 ? "1 placement" : `${String(total)} placements`}
      </p>
      {items.length === 0 ? (
        <EmptyState
          icon={HandshakeIcon}
          title="No placements found"
          description="Match a registered job seeker with a vacancy to start one, or clear the filters."
        />
      ) : (
        <PlacementsTable
          placements={items}
          sorting={{ basePath: BASE_PATH, sort: query.sort, params }}
        />
      )}
      <PortalPagination
        page={query.page}
        pageSize={query.pageSize}
        total={total}
        getHref={(page) => buildHref(BASE_PATH, { ...params, sort: query.sort, page })}
      />
    </>
  );
}
