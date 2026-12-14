"use client";

import Link from "next/link";

import {
  DataTable,
  type DataTableColumn,
  type DataTableSorting,
} from "@/components/portal/data-table";
import { StatusBadge } from "@/components/portal/status-badge";
import { PLACEMENT_STATUS_LABELS } from "@/lib/constants/labels";
import { placementStatusTone } from "@/lib/constants/placement-workflow";
import { formatDateTime } from "@/lib/format";
import type { PlacementListItem } from "@/server/repositories/job-placement.repository";

const columns: DataTableColumn<PlacementListItem>[] = [
  {
    id: "candidate",
    header: "Candidate",
    sortKey: "candidateName",
    cell: (placement) => (
      <Link
        href={`/portal/placements/${placement.id}`}
        className="font-semibold text-navy underline underline-offset-2"
      >
        {placement.candidateName}
      </Link>
    ),
  },
  { id: "reference", header: "Reference", cell: (placement) => placement.referenceNumber },
  { id: "vacancy", header: "Vacancy", cell: (placement) => placement.vacancyTitle },
  {
    id: "employer",
    header: "Employer",
    cell: (placement) => placement.employerName || "OEDF",
  },
  {
    id: "status",
    header: "Status",
    sortKey: "status",
    cell: (placement) => (
      <StatusBadge
        label={PLACEMENT_STATUS_LABELS[placement.status]}
        tone={placementStatusTone(placement.status)}
      />
    ),
  },
  {
    id: "interview",
    header: "Latest interview",
    cell: (placement) =>
      placement.interviewAt ? formatDateTime(placement.interviewAt) : "Not set",
  },
  {
    id: "updated",
    header: "Last changed",
    sortKey: "updatedAt",
    cell: (placement) => formatDateTime(placement.updatedAt),
  },
];

interface PlacementsTableProps {
  placements: PlacementListItem[];
  sorting: DataTableSorting;
}

export function PlacementsTable({ placements, sorting }: PlacementsTableProps) {
  return (
    <DataTable
      label="Job placements"
      columns={columns}
      rows={placements}
      getRowId={(placement) => placement.id}
      sorting={sorting}
    />
  );
}
