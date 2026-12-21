import type { Metadata } from "next";
import Link from "next/link";

import { DetailList } from "@/components/portal/detail-list";
import { ForbiddenView } from "@/components/portal/forbidden-view";
import { NoteForm } from "@/components/portal/note-form";
import { PageHeader } from "@/components/portal/page-header";
import { StatusBadge } from "@/components/portal/status-badge";
import { Timeline, type TimelineItem } from "@/components/portal/timeline";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { settingsForChoice } from "@/features/forms/form-fields";
import { choiceLabel } from "@/features/forms/form-labels";
import { findFormDefinition } from "@/features/forms/form-registry";
import { MatchCandidateDialog } from "@/features/placements/match-candidate-dialog";
import { CreateInstitutionButton } from "@/features/submission-review/create-institution-button";
import { PublishVacancyButton } from "@/features/submission-review/publish-vacancy-button";
import { SubmissionAnswers } from "@/features/submission-review/submission-answers";
import { SubmissionReviewNoteForm } from "@/features/submission-review/submission-review-note-form";
import { SubmissionStatusDialog } from "@/features/submission-review/submission-status-dialog";
import type { DEPARTMENT_CODES } from "@/lib/constants/enums";
import { MEETING_TYPES } from "@/lib/constants/enums";
import {
  MEETING_TYPE_LABELS,
  SUBMISSION_NOTE_KIND_LABELS,
  SUBMISSION_STATUS_LABELS,
} from "@/lib/constants/labels";
import { hasPermission } from "@/lib/constants/permissions";
import { submissionStatusLabel, submissionStatusTone } from "@/lib/constants/submission-workflow";
import { formatDateTime } from "@/lib/format";
import { checkPagePermission } from "@/server/auth/session";
import { orNotFound } from "@/server/http/or-not-found";
import type { SubmissionDetail } from "@/server/repositories/submission.repository";
import { getDepartments } from "@/server/services/department.service";
import {
  allowedSubmissionMoves,
  canBePublished,
  canDecideSubmission,
  canReviewSubmission,
} from "@/server/services/submission-access";
import {
  canCreateSubmissionInstitution,
  canPublishSubmissionVacancy,
  getAppealedSubmission,
  openSubmission,
  type AppealedSubmission,
} from "@/server/services/submission-review.service";
import { getMatchableVacancyOptions } from "@/server/services/vacancy-management.service";

export const metadata: Metadata = { title: "Submission" };

type DepartmentCode = (typeof DEPARTMENT_CODES)[number];

function describeChange(
  entry: SubmissionDetail["timeline"][number],
  office: DepartmentCode | undefined,
): string | undefined {
  if (entry.kind !== "STATUS" || !entry.to) {
    return undefined;
  }
  const to = submissionStatusLabel(office, entry.to);
  return entry.from ? `${submissionStatusLabel(office, entry.from)} → ${to}` : to;
}

function toTimelineItems(
  submission: SubmissionDetail,
  office: DepartmentCode | undefined,
): TimelineItem[] {
  return submission.timeline.map((entry, index) => ({
    id: `${entry.at}-${String(index)}`,
    at: entry.at,
    actorName: entry.actorName,
    change: describeChange(entry, office),
    title:
      entry.noteKind && entry.noteKind !== "NOTE" && entry.noteKind in SUBMISSION_NOTE_KIND_LABELS
        ? SUBMISSION_NOTE_KIND_LABELS[entry.noteKind as keyof typeof SUBMISSION_NOTE_KIND_LABELS]
        : undefined,
    text: entry.text,
  }));
}

const NOTE_KINDS_FOR_RESEARCH = ["NOTE", "ACADEMIC_REVIEW", "EDITORIAL_REVIEW"] as const;
const RECOMMENDATION_NOTICE =
  "A recommendation is a record only: final approval and any financial or institutional commitment follow OEDF policy. It appoints, pays or agrees to nothing.";

/** The applicant's preferred meeting type, when it is one of the meeting types. */
function preferredMeetingType(submission: SubmissionDetail, typeField: string) {
  const value = submission.answers[typeField];
  return MEETING_TYPES.find((type) => type === value) ?? "";
}

function AppealedSubmissionCard({ original }: { original: AppealedSubmission }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Appealed submission</CardTitle>
        <CardDescription>
          {original.history
            ? "The decision this appeal asks to review."
            : "Confidential: only its office, category and status are shown."}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <DetailList
          items={[
            {
              label: "Reference",
              value: original.canOpen ? (
                <Link
                  href={`/portal/submissions/${original.id}`}
                  className="font-semibold text-navy underline underline-offset-2"
                >
                  {original.referenceNumber}
                </Link>
              ) : (
                original.referenceNumber
              ),
            },
            { label: "Office", value: original.officeName },
            { label: "Category", value: original.category },
            { label: "Status", value: SUBMISSION_STATUS_LABELS[original.status] },
          ]}
        />
        {original.history ? (
          <Timeline
            items={original.history.map((entry, index) => ({
              id: `${entry.at}-${String(index)}`,
              at: entry.at,
              actorName: entry.actorName,
              change: entry.from
                ? `${SUBMISSION_STATUS_LABELS[entry.from]} → ${SUBMISSION_STATUS_LABELS[entry.to]}`
                : SUBMISSION_STATUS_LABELS[entry.to],
              text: entry.reason,
            }))}
            emptyText="No decisions recorded."
          />
        ) : null}
      </CardContent>
    </Card>
  );
}

export default async function SubmissionPage({ params }: PageProps<"/portal/submissions/[id]">) {
  const access = await checkPagePermission("submissions:read");
  if (!access.isAllowed) {
    return <ForbiddenView />;
  }
  const { staff } = access;
  const { id } = await params;
  const [submission, offices] = await Promise.all([
    orNotFound(openSubmission(staff, id)),
    getDepartments(),
  ]);
  const definition = findFormDefinition(submission.formKey);
  const original = await getAppealedSubmission(staff, submission);
  const settings = definition
    ? settingsForChoice(definition, submission.choice ?? undefined)
    : undefined;
  const meetingSettings = settings?.meeting;
  const moves = allowedSubmissionMoves(staff, submission, definition);
  const isResearch = canBePublished(definition, submission.choice);
  const isArchived = submission.status === "ARCHIVED";
  const office = definition?.office;
  const canPublishVacancy = canPublishSubmissionVacancy(staff, submission, definition);
  const canCreateInstitution = canCreateSubmissionInstitution(staff, submission, definition);
  const canMatch =
    settings?.isPlacementCandidate === true &&
    !isArchived &&
    submission.status !== "REJECTED" &&
    hasPermission(staff, "placements:manage");
  const vacancies = canMatch ? await getMatchableVacancyOptions() : [];
  const canAddNote =
    canReviewSubmission(staff, submission) && !isArchived && submission.status !== "CLOSED";
  const recommendation =
    settings?.recommendation && canDecideSubmission(staff, submission)
      ? settings.recommendation
      : undefined;
  const mayRecommend = recommendation !== undefined;
  const noteKinds = isResearch
    ? NOTE_KINDS_FOR_RESEARCH
    : recommendation
      ? (["NOTE", recommendation] as const)
      : null;
  const formTitle = definition?.title ?? submission.formKey;
  const option =
    definition && submission.choice ? choiceLabel(definition, submission.choice) : null;
  const officeName = offices.find((office) => office.id === submission.departmentId)?.name ?? "";

  return (
    <>
      <PageHeader
        title={submission.referenceNumber}
        description={`${formTitle} from ${submission.applicant.name}, submitted ${formatDateTime(submission.createdAt)}.`}
        actions={
          <>
            {submission.isConfidential ? <Badge variant="outline">Confidential</Badge> : null}
            <StatusBadge
              label={submissionStatusLabel(office, submission.status)}
              tone={submissionStatusTone(submission.status)}
            />
          </>
        }
      />

      {moves.length > 0 || canPublishVacancy || canCreateInstitution || canMatch ? (
        <section aria-label="Submission actions" className="flex flex-wrap gap-2">
          {canPublishVacancy ? <PublishVacancyButton submissionId={submission.id} /> : null}
          {canCreateInstitution ? <CreateInstitutionButton submissionId={submission.id} /> : null}
          {canMatch ? (
            <MatchCandidateDialog
              vacancies={vacancies.map((vacancy) => ({ value: vacancy.id, label: vacancy.title }))}
              referenceNumber={submission.referenceNumber}
            />
          ) : null}
          {moves.map((target) => (
            <SubmissionStatusDialog
              key={target}
              submissionId={submission.id}
              from={submission.status}
              target={target}
              isResearch={isResearch}
              office={office}
              createsAward={settings?.createsAward === true}
              {...(meetingSettings
                ? {
                    meeting: {
                      preferredType: preferredMeetingType(submission, meetingSettings.type),
                    },
                  }
                : {})}
            />
          ))}
        </section>
      ) : null}

      {submission.archivedAt ? (
        <Alert>
          <AlertTitle>Archived on {formatDateTime(submission.archivedAt)}</AlertTitle>
          <AlertDescription>Restore it to change its status or add a note.</AlertDescription>
        </Alert>
      ) : null}

      {submission.status === "DOCUMENTS_REQUIRED" && submission.infoRequest ? (
        <Alert>
          <AlertTitle>
            Waiting for the applicant since {formatDateTime(submission.infoRequest.requestedAt)}
          </AlertTitle>
          <AlertDescription>
            <p className="whitespace-pre-line">{submission.infoRequest.message}</p>
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <DetailList
                items={[
                  { label: "Form", value: formTitle },
                  ...(option ? [{ label: "Chosen option", value: option }] : []),
                  { label: "Office", value: officeName },
                  { label: "Applicant", value: submission.applicant.name },
                  { label: "Email", value: submission.applicant.email },
                  { label: "Phone", value: submission.applicant.phone },
                  { label: "CNIC or B-Form", value: submission.applicant.cnic },
                  ...(submission.meeting
                    ? [
                        {
                          label: "Agreed meeting",
                          value: `${formatDateTime(submission.meeting.at)}, ${MEETING_TYPE_LABELS[submission.meeting.type]}`,
                        },
                      ]
                    : []),
                  ...(submission.vacancyId
                    ? [
                        {
                          label: "Vacancy",
                          value: (
                            <Link
                              href={`/portal/vacancies/${submission.vacancyId}`}
                              className="font-semibold text-navy underline underline-offset-2"
                            >
                              Open in Vacancies
                            </Link>
                          ),
                        },
                      ]
                    : []),
                  ...(submission.institutionId
                    ? [
                        {
                          label: "Institution",
                          value: (
                            <Link
                              href={`/portal/institutions/${submission.institutionId}`}
                              className="font-semibold text-navy underline underline-offset-2"
                            >
                              Open in Institutions
                            </Link>
                          ),
                        },
                      ]
                    : []),
                  ...(submission.publicationId
                    ? [
                        {
                          label: "Publication",
                          value: (
                            <Link
                              href={`/portal/publications/${submission.publicationId}`}
                              className="font-semibold text-navy underline underline-offset-2"
                            >
                              Open in Publications
                            </Link>
                          ),
                        },
                      ]
                    : []),
                ]}
              />
            </CardContent>
          </Card>
          {original ? <AppealedSubmissionCard original={original} /> : null}
          <SubmissionAnswers submission={submission} definition={definition} />
        </div>
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>History and notes</CardTitle>
              <CardDescription>Internal. Applicants never see this.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {canAddNote && noteKinds ? (
                <SubmissionReviewNoteForm
                  submissionId={submission.id}
                  kinds={noteKinds}
                  {...(mayRecommend ? { description: RECOMMENDATION_NOTICE } : {})}
                />
              ) : null}
              {canAddNote && !noteKinds ? (
                <NoteForm
                  endpoint={`/submissions/${submission.id}/notes`}
                  label="Internal note"
                  placeholder="Only staff can see this note"
                />
              ) : null}
              <Timeline
                items={toTimelineItems(submission, office)}
                emptyText="Nothing recorded yet."
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
