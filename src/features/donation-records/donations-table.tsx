"use client";

import { DataTable, type DataTableSorting } from "@/components/portal/data-table";
import { DonationStatusBadge } from "@/features/donation-records/donation-status-badge";
import { DONATION_PURPOSE_LABELS } from "@/lib/constants/labels";
import { formatDateTime, formatMoney } from "@/lib/format";
import type { DonationRecord } from "@/server/repositories/donation.repository";

interface DonationsTableProps {
  donations: DonationRecord[];
  sorting: DataTableSorting;
}

/** Every donation, read only: the status comes from the payment gateway, never from staff. */
export function DonationsTable({ donations, sorting }: DonationsTableProps) {
  return (
    <DataTable
      label="Donations"
      rows={donations}
      getRowId={(donation) => donation.id}
      sorting={sorting}
      columns={[
        {
          id: "created",
          header: "Started",
          sortKey: "createdAt",
          cell: (donation) => formatDateTime(donation.createdAt),
        },
        { id: "reference", header: "Reference", cell: (donation) => donation.reference },
        { id: "name", header: "Donor", cell: (donation) => donation.name },
        { id: "email", header: "Email", cell: (donation) => donation.email },
        {
          id: "purpose",
          header: "Towards",
          cell: (donation) => DONATION_PURPOSE_LABELS[donation.purpose],
        },
        {
          id: "amount",
          header: "Amount",
          cell: (donation) => formatMoney(donation.amount, donation.currency),
        },
        {
          id: "status",
          header: "Status",
          cell: (donation) => <DonationStatusBadge status={donation.status} />,
        },
        {
          id: "paid",
          header: "Paid",
          cell: (donation) => (donation.paidAt ? formatDateTime(donation.paidAt) : "—"),
        },
      ]}
    />
  );
}
