import { FilterBar, FilterDate, FilterInput, FilterSelect } from "@/components/portal/list-filters";
import { PLACEMENT_STATUS_LABELS, toOptions } from "@/lib/constants/labels";
import type { ListPlacementsQuery } from "@/lib/validations/placement";

interface PlacementsFilterProps {
  query: ListPlacementsQuery;
  vacancies: readonly { value: string; label: string }[];
}

export function PlacementsFilter({ query, vacancies }: PlacementsFilterProps) {
  const resetKey = [query.q, query.status, query.vacancyId, query.from, query.to].join("|");
  return (
    <FilterBar
      basePath="/portal/placements"
      label="Filter placements"
      resetKey={resetKey}
      sort={query.sort}
    >
      <FilterInput
        id="placements-q"
        name="q"
        label="Search"
        value={query.q}
        placeholder="Candidate, reference, vacancy or employer"
        size="lg"
      />
      <FilterSelect
        id="placements-status"
        name="status"
        label="Status"
        value={query.status}
        options={toOptions(PLACEMENT_STATUS_LABELS)}
        allLabel="All statuses"
        size="lg"
      />
      <FilterSelect
        id="placements-vacancy"
        name="vacancyId"
        label="Vacancy"
        value={query.vacancyId}
        options={vacancies}
        allLabel="All vacancies"
        size="lg"
      />
      <FilterDate id="placements-from" name="from" label="Matched from" value={query.from} />
      <FilterDate id="placements-to" name="to" label="Matched to" value={query.to} />
    </FilterBar>
  );
}
