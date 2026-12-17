import { StatusBadge } from "@/components/portal/status-badge";
import type { DONATION_STATUSES } from "@/lib/constants/enums";
import { DONATION_STATUS_LABELS } from "@/lib/constants/labels";

const TONE = {
  PENDING: "progress",
  PAID: "positive",
  FAILED: "closed",
  CANCELLED: "closed",
} as const;

export function DonationStatusBadge({ status }: { status: (typeof DONATION_STATUSES)[number] }) {
  return <StatusBadge label={DONATION_STATUS_LABELS[status]} tone={TONE[status]} />;
}
