import { FilterBar, FilterDate, FilterInput, FilterSelect } from "@/components/portal/list-filters";
import type { ListSubmissionsQuery } from "@/lib/validations/submission";

type Option = { value: string; label: string };

interface SubmissionsFilterProps {
  query: ListSubmissionsQuery;
  /** One per form, or per option of a unified form (student registration, scholarship, …). */
  categories: readonly Option[];
  /** The statuses the listed office uses, in its own words (every office's when it is several). */
  statuses: readonly Option[];
  /** Only for people who see every office; otherwise the list is already one office. */
  offices: readonly Option[] | null;
}

export function SubmissionsFilter({
  query,
  categories,
  statuses,
  offices,
}: SubmissionsFilterProps) {
  const resetKey = [query.q, query.category, query.status, query.office, query.from, query.to].join(
    "|",
  );
  return (
    <FilterBar
      basePath="/portal/submissions"
      label="Filter submissions"
      resetKey={resetKey}
      sort={query.sort}
    >
      <FilterInput
        id="submissions-q"
        name="q"
        label="Search"
        value={query.q}
        placeholder="Name, reference or CNIC"
        size="lg"
      />
      <FilterSelect
        id="submissions-category"
        name="category"
        label="Category"
        value={query.category}
        options={categories}
        allLabel="All categories"
        size="lg"
      />
      <FilterSelect
        id="submissions-status"
        name="status"
        label="Status"
        value={query.status}
        options={statuses}
        allLabel="All but archived"
      />
      {offices ? (
        <FilterSelect
          id="submissions-office"
          name="office"
          label="Office"
          value={query.office}
          options={offices}
          allLabel="All offices"
          size="lg"
        />
      ) : null}
      <FilterDate id="submissions-from" name="from" label="Submitted from" value={query.from} />
      <FilterDate id="submissions-to" name="to" label="Submitted to" value={query.to} />
    </FilterBar>
  );
}
