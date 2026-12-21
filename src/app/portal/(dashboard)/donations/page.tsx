import { HandHeartIcon } from "lucide-react";
import type { Metadata } from "next";

import { ForbiddenView } from "@/components/portal/forbidden-view";
import { PageHeader } from "@/components/portal/page-header";
import { PortalPagination } from "@/components/portal/portal-pagination";
import { EmptyState } from "@/components/shared/empty-state";
import { DonationsFilter } from "@/features/donation-records/donations-filter";
import { DonationsTable } from "@/features/donation-records/donations-table";
import { formatMoney } from "@/lib/format";
import { buildHref } from "@/lib/query-string";
import { listDonationsQuerySchema } from "@/lib/validations/donation";
import { checkPagePermission } from "@/server/auth/session";
import { getDonations, getPaidTotals } from "@/server/services/donation.service";

export const metadata: Metadata = { title: "Donations" };

const BASE_PATH = "/portal/donations";

export default async function DonationsPage({ searchParams }: PageProps<"/portal/donations">) {
  const access = await checkPagePermission("donations:read");
  if (!access.isAllowed) {
    return <ForbiddenView />;
  }
  const query = listDonationsQuerySchema.parse(await searchParams);
  const [{ items, total }, paidTotals] = await Promise.all([getDonations(query), getPaidTotals()]);
  const params = {
    q: query.q,
    status: query.status,
    purpose: query.purpose,
    currency: query.currency,
  };

  return (
    <>
      <PageHeader
        title="Donations"
        description="Online donations from the donate page. Statuses come from the payment gateway."
      />
      <p className="text-sm text-muted-foreground">
        Paid so far:{" "}
        <strong className="text-foreground">
          {paidTotals.length === 0
            ? "nothing yet"
            : paidTotals.map((row) => formatMoney(row.total, row.currency)).join(", ")}
        </strong>
      </p>
      <DonationsFilter query={query} />
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {total === 1 ? "1 donation" : `${String(total)} donations`}
      </p>
      {items.length === 0 ? (
        <EmptyState
          icon={HandHeartIcon}
          title="No donations found"
          description="Nothing matches these filters. Clear them to see every donation."
        />
      ) : (
        <DonationsTable
          donations={items}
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
