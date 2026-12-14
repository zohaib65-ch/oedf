import type { Metadata } from "next";
import Link from "next/link";

import { DetailList } from "@/components/portal/detail-list";
import { ForbiddenView } from "@/components/portal/forbidden-view";
import { PageHeader } from "@/components/portal/page-header";
import { StatusBadge } from "@/components/portal/status-badge";
import { Timeline, type TimelineItem } from "@/components/portal/timeline";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PlacementNoteForm } from "@/features/placements/placement-note-form";
import { PlacementStatusDialog } from "@/features/placements/placement-status-dialog";
import { PLACEMENT_NOTE_KINDS } from "@/lib/constants/enums";
import {
  MEETING_TYPE_LABELS,
  PLACEMENT_NOTE_KIND_LABELS,
  PLACEMENT_STATUS_LABELS,
} from "@/lib/constants/labels";
import { hasPermission } from "@/lib/constants/permissions";
import { placementStatusTone } from "@/lib/constants/placement-workflow";
import { formatDateTime } from "@/lib/format";
import { checkPagePermission } from "@/server/auth/session";
import { orNotFound } from "@/server/http/or-not-found";
import type { PlacementDetail } from "@/server/repositories/job-placement.repository";
import { getPlacementDetail } from "@/server/services/placement.service";

export const metadata: Metadata = { title: "Job placement" };

const linkClass = "font-semibold text-navy underline underline-offset-2";

const noteTitle = (kind: string | undefined) =>
  PLACEMENT_NOTE_KINDS.find((candidate) => candidate === kind && candidate !== "NOTE");

function toTimelineItems(placement: PlacementDetail): TimelineItem[] {
  return placement.timeline.map((entry, index) => {
    const kind = noteTitle(entry.noteKind);
    return {
      id: `${entry.at}-${String(index)}`,
      at: entry.at,
      actorName: entry.actorName,
      change:
        entry.kind === "STATUS" && entry.to
          ? entry.from
            ? `${PLACEMENT_STATUS_LABELS[entry.from]} → ${PLACEMENT_STATUS_LABELS[entry.to]}`
            : PLACEMENT_STATUS_LABELS[entry.to]
          : undefined,
      title: kind ? PLACEMENT_NOTE_KIND_LABELS[kind] : undefined,
      text: entry.text,
    };
  });
}

export default async function PlacementPage({ params }: PageProps<"/portal/placements/[id]">) {
  const access = await checkPagePermission("placements:read");
  if (!access.isAllowed) {
    return <ForbiddenView />;
  }
  const { staff } = access;
  const { id } = await params;
  const placement = await orNotFound(getPlacementDetail(id));
  const canManage = hasPermission(staff, "placements:manage");
  const noteKinds = PLACEMENT_NOTE_KINDS.filter(
    (kind) => kind !== "RECOMMENDATION" || hasPermission(staff, "placements:recommend"),
  );

  return (
    <>
      <PageHeader
        title={placement.candidateName}
        description={`Matched with ${placement.vacancyTitle}${placement.employerName ? ` at ${placement.employerName}` : ""} on ${formatDateTime(placement.createdAt)}.`}
        actions={
          <StatusBadge
            label={PLACEMENT_STATUS_LABELS[placement.status]}
            tone={placementStatusTone(placement.status)}
          />
        }
      />
      {canManage ? (
        <section aria-label="Placement actions" className="flex flex-wrap gap-2">
          <PlacementStatusDialog placementId={placement.id} current={placement.status} />
        </section>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Summary</CardTitle>
              <CardDescription>
                The job seeker&apos;s details and documents are on their registration.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <DetailList
                items={[
                  {
                    label: "Job seeker",
                    value: (
                      <Link
                        href={`/portal/submissions/${placement.candidateSubmissionId}`}
                        className={linkClass}
                      >
                        {placement.referenceNumber}
                      </Link>
                    ),
                  },
                  {
                    label: "Vacancy",
                    value: (
                      <Link href={`/portal/vacancies/${placement.vacancyId}`} className={linkClass}>
                        {placement.vacancyTitle}
                      </Link>
                    ),
                  },
                  { label: "Employer", value: placement.employerName || "OEDF" },
                  {
                    label: "Referred to employer",
                    value: placement.referredAt ? formatDateTime(placement.referredAt) : "Not yet",
                  },
                  {
                    label: "Placement completed",
                    value: placement.completedAt
                      ? formatDateTime(placement.completedAt)
                      : "Not yet",
                  },
                ]}
              />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Interviews</CardTitle>
              <CardDescription>
                Recorded each time the placement moves to Interview Scheduled.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {placement.interviews.length === 0 ? (
                <p className="text-muted-foreground">No interviews scheduled yet.</p>
              ) : (
                <DetailList
                  columns={1}
                  items={placement.interviews.map((interview, index) => ({
                    label: `Interview ${String(index + 1)}`,
                    value: `${formatDateTime(interview.at)}, ${MEETING_TYPE_LABELS[interview.type]} (scheduled by ${interview.actorName})`,
                  }))}
                />
              )}
            </CardContent>
          </Card>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>History, feedback and notes</CardTitle>
            <CardDescription>Internal. Candidates and employers never see this.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {canManage ? <PlacementNoteForm placementId={placement.id} kinds={noteKinds} /> : null}
            <Timeline items={toTimelineItems(placement)} emptyText="Nothing recorded yet." />
          </CardContent>
        </Card>
      </div>
    </>
  );
}
