import { FilterBar, FilterInput, FilterSelect } from "@/components/portal/list-filters";
import { DONATION_CURRENCIES } from "@/lib/constants/enums";
import { DONATION_PURPOSE_LABELS, DONATION_STATUS_LABELS, toOptions } from "@/lib/constants/labels";
import type { ListDonationsQuery } from "@/lib/validations/donation";

const CURRENCY_OPTIONS = DONATION_CURRENCIES.map((value) => ({ value, label: value }));

export function DonationsFilter({ query }: { query: ListDonationsQuery }) {
  return (
    <FilterBar
      basePath="/portal/donations"
      label="Filter donations"
      resetKey={[query.q, query.status, query.purpose, query.currency].join("|")}
      sort={query.sort}
    >
      <FilterInput
        id="donations-q"
        name="q"
        label="Search"
        value={query.q}
        placeholder="Name, email or reference"
      />
      <FilterSelect
        id="donations-status"
        name="status"
        label="Status"
        value={query.status}
        options={toOptions(DONATION_STATUS_LABELS)}
        allLabel="All statuses"
      />
      <FilterSelect
        id="donations-purpose"
        name="purpose"
        label="Towards"
        value={query.purpose}
        options={toOptions(DONATION_PURPOSE_LABELS)}
        allLabel="All purposes"
      />
      <FilterSelect
        id="donations-currency"
        name="currency"
        label="Currency"
        value={query.currency}
        options={CURRENCY_OPTIONS}
        allLabel="All currencies"
      />
    </FilterBar>
  );
}
