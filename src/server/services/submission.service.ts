import "server-only";

import {
  DEFAULT_FILE_FORMATS,
  type ApplicantFields,
  type FileFieldDefinition,
  type FormDefinition,
  type ReferenceCheck,
} from "@/features/forms/form-definition";
import { listFormFields, settingsForChoice } from "@/features/forms/form-fields";
import { choiceLabel, formatsLabel } from "@/features/forms/form-labels";
import { findFormDefinition } from "@/features/forms/form-registry";
import type { SubmissionAnswers, SubmissionPayload } from "@/features/forms/submission-schema";
import { DEPARTMENT_REFERENCE_CODES, OFFICE_APPLY_KEYS } from "@/lib/constants/departments";
import { publicSubmissionStatus, type SubmissionStatus } from "@/lib/constants/submission-workflow";
import { REQUESTED_DOCUMENTS_FIELD_KEY, type UploadLimits } from "@/lib/constants/uploads";
import {
  internationalMobileText,
  pakistanMobileText,
  type LocationValue,
  type UploadedFile,
} from "@/lib/validations/common";
import {
  REFERENCE_CHECK_FAILED,
  type ReferenceCheckInput,
  type RequestedDocumentsInput,
  type StatusLookupInput,
} from "@/lib/validations/submission";
import { newId } from "@/server/db/object-id";
import { withTransaction } from "@/server/db/transaction";
import { sendEmail } from "@/server/email/send-email";
import { DocumentsReceivedEmail } from "@/server/email/templates/documents-received-email";
import { NewSubmissionEmail } from "@/server/email/templates/new-submission-email";
import { SubmissionReceivedEmail } from "@/server/email/templates/submission-received-email";
import { AppError } from "@/server/http/errors";
import { logger } from "@/server/lib/logger";
import { nextSequence } from "@/server/repositories/counter.repository";
import {
  findDepartmentCodeById,
  findDepartmentContact,
  findDepartmentContactById,
  type DepartmentContact,
} from "@/server/repositories/department.repository";
import { createFileAssets, FILE_OWNER_TYPES } from "@/server/repositories/file-asset.repository";
import {
  addRequestedDocuments,
  createSubmission,
  findSubmissionByReference,
  findSubmissionForLookup,
} from "@/server/repositories/submission.repository";
import { mayEmailApplicant } from "@/server/security/public-form-guard";
import { getListOptions } from "@/server/services/list.service";
import { getUploadLimits } from "@/server/services/site-settings.service";
import { verifyUploads, type VerifiedUpload } from "@/server/services/upload-verification";
import { markUploadsConfirmed } from "@/server/storage/cloudinary";

const SEQUENCE_DIGITS = 6;
/** The department option for an office that is not among them (the CEO Office). */
const OTHER_DEPARTMENT = "other";
const LOOKUP_NOT_FOUND = "We could not find a submission with that reference number and email.";
const LIST_CHOICE_GONE = "This option is no longer offered. Reload the page and choose again.";

interface FieldUpload {
  field: FileFieldDefinition;
  file: UploadedFile;
}

/** Every file answered on the form, with the field it answers. */
function collectUploads(definition: FormDefinition, answers: SubmissionAnswers): FieldUpload[] {
  return listFormFields(definition).flatMap(({ field }) => {
    const value = answers[field.key];
    if (field.type !== "file" || value === undefined) {
      return [];
    }
    const files = (Array.isArray(value) ? value : [value]) as UploadedFile[];
    return files.map((file) => ({ field, file }));
  });
}

/** Cloudinary checks the form-wide formats; each field may accept fewer, checked here. */
function assertFieldFormats(uploads: readonly FieldUpload[], verified: readonly VerifiedUpload[]) {
  const fieldErrors: Record<string, string[]> = {};
  verified.forEach((upload, index) => {
    const field = uploads[index]?.field;
    const formats: readonly string[] = field?.formats ?? DEFAULT_FILE_FORMATS;
    if (field && !formats.includes(upload.format)) {
      fieldErrors[`answers.${field.key}`] = [`Upload a ${formatsLabel(formats)} file.`];
    }
  });
  if (Object.keys(fieldErrors).length > 0) {
    throw new AppError("VALIDATION_ERROR", "Some files were not accepted.", { fieldErrors });
  }
}

/** The answers to save: files and the location are kept in their own fields of the submission. */
function splitAnswers(definition: FormDefinition, answers: SubmissionAnswers) {
  const saved: Record<string, unknown> = {};
  let location: LocationValue | undefined;
  for (const { field } of listFormFields(definition)) {
    const value = answers[field.key];
    if (value === undefined || field.type === "file") {
      continue;
    }
    if (field.type === "location") {
      location = value as LocationValue;
    } else {
      saved[field.key] = value;
    }
  }
  return { saved, location };
}

/** The applicant's details, from the fields the form (or chosen option) names. Blank ones are empty. */
function readApplicant(applicant: ApplicantFields | undefined, answers: SubmissionAnswers) {
  const text = (key: string | undefined) => {
    const value = key ? answers[key] : undefined;
    return typeof value === "string" ? value : "";
  };
  return {
    name: text(applicant?.name),
    email: text(applicant?.email),
    phone: text(applicant?.phone),
    cnic: text(applicant?.cnic),
  };
}

/**
 * Every list choice must still be an active item of its list. The answer is saved as the chosen
 * items' names, so it stays readable when an item is renamed or made inactive later.
 */
async function resolveListChoices(
  definition: FormDefinition,
  answers: SubmissionAnswers,
): Promise<SubmissionAnswers> {
  const fields = listFormFields(definition).flatMap(({ field }) =>
    field.type === "listChoice" && answers[field.key] !== undefined ? [field] : [],
  );
  if (fields.length === 0) {
    return answers;
  }
  const options = await getListOptions();
  const resolved: SubmissionAnswers = { ...answers };
  const fieldErrors: Record<string, string[]> = {};
  for (const field of fields) {
    const names = new Map(options[field.list].map((item) => [item.id, item.name]));
    const value = answers[field.key];
    const ids = Array.isArray(value) ? value.map(String) : typeof value === "string" ? [value] : [];
    const chosen = ids.flatMap((id) => {
      const name = names.get(id);
      return name === undefined ? [] : [name];
    });
    if (chosen.length !== ids.length) {
      fieldErrors[`answers.${field.key}`] = [LIST_CHOICE_GONE];
    } else {
      resolved[field.key] = Array.isArray(value) ? chosen : (chosen[0] ?? "");
    }
  }
  if (Object.keys(fieldErrors).length > 0) {
    throw new AppError("VALIDATION_ERROR", "Some choices are no longer offered.", { fieldErrors });
  }
  return resolved;
}

/** Uploads checked against their own field's size limit from Settings. */
function toUploadsToVerify(uploads: readonly FieldUpload[], limits: UploadLimits) {
  return uploads.map(({ field, file }) => ({
    field: `answers.${field.key}`,
    file,
    maxBytes: limits[field.sizeLimit ?? "form"],
  }));
}

/** Fails a reference check the same way whatever went wrong, on the reference number field. */
function referenceCheckFailed(check: ReferenceCheck): never {
  throw new AppError("VALIDATION_ERROR", REFERENCE_CHECK_FAILED, {
    fieldErrors: { [`answers.${check.reference}`]: [REFERENCE_CHECK_FAILED] },
  });
}

/** The phone as saved on submissions (+92…), read by the appeal's own phone field rules. */
function normalisePhone(definition: FormDefinition, check: ReferenceCheck, phone: string) {
  const field = listFormFields(definition).find(
    (placed) => placed.field.key === check.phone,
  )?.field;
  const schema =
    field?.type === "phone" && field.isInternational ? internationalMobileText : pakistanMobileText;
  const parsed = schema.safeParse(phone);
  return parsed.success ? parsed.data : null;
}

interface VerifiedReference {
  originalId: string;
  /** The answers filled from the original: its department (or "other" and its name) and category. */
  answers: Record<string, string>;
}

/**
 * Checks an appeal's reference number: it must exist and the mobile number must match the one on
 * that submission. Returns the original and the answers taken from it; nothing else of it leaves.
 */
async function verifyReference(
  definition: FormDefinition,
  check: ReferenceCheck,
  referenceNumber: string,
  phone: string,
): Promise<VerifiedReference> {
  const normalisedPhone = normalisePhone(definition, check, phone);
  const original = await findSubmissionByReference(referenceNumber.trim().toUpperCase());
  if (!original || !normalisedPhone || !original.phone || original.phone !== normalisedPhone) {
    referenceCheckFailed(check);
  }
  const [code, office] = await Promise.all([
    findDepartmentCodeById(original.departmentId),
    findDepartmentContactById(original.departmentId),
  ]);
  const departmentField = listFormFields(definition).find(
    (placed) => placed.field.key === check.department,
  )?.field;
  const officeValue = code ? OFFICE_APPLY_KEYS[code] : undefined;
  const isListed =
    departmentField?.type === "singleChoice" &&
    departmentField.options.some((option) => option.value === officeValue);
  const originalForm = findFormDefinition(original.formKey);
  const category = originalForm
    ? original.choice
      ? choiceLabel(originalForm, original.choice)
      : originalForm.title
    : original.formKey;
  return {
    originalId: original.id,
    answers: {
      [check.department]: isListed && officeValue ? officeValue : OTHER_DEPARTMENT,
      ...(isListed ? {} : { [check.departmentOther]: office?.name ?? "" }),
      [check.category]: category,
    },
  };
}

/** Checks an appeal's reference number before it is sent, and gives the answers to fill. */
export async function checkReference(input: ReferenceCheckInput): Promise<Record<string, string>> {
  const definition = findFormDefinition(input.formKey);
  const check = definition ? settingsForChoice(definition, input.choice).referenceCheck : undefined;
  if (!definition || !check) {
    throw new AppError("NOT_FOUND", "This form could not be found.");
  }
  const { answers } = await verifyReference(definition, check, input.referenceNumber, input.phone);
  return answers;
}

async function findOffice(definition: FormDefinition): Promise<DepartmentContact> {
  const office = await findDepartmentContact(definition.office);
  if (!office) {
    logger.error({ formKey: definition.key }, "The office of a form has no record");
    throw new AppError("INTERNAL_ERROR", "This form is not available right now.");
  }
  return office;
}

interface SavedSubmission {
  id: string;
  referenceNumber: string;
  applicantName: string;
  email: string;
  isConfidential: boolean;
}

async function notify(
  definition: FormDefinition,
  office: DepartmentContact,
  submission: SavedSubmission,
): Promise<void> {
  const { referenceNumber } = submission;
  if (submission.email && (await mayEmailApplicant(submission.email))) {
    await sendEmail({
      to: submission.email,
      subject: `We received your submission (${referenceNumber})`,
      template: SubmissionReceivedEmail({
        applicantName: submission.applicantName,
        formTitle: definition.title,
        officeName: office.name,
        referenceNumber,
      }),
    });
  }
  if (!office.notificationEmail) {
    logger.warn({ formKey: definition.key }, "The office has no notification email");
    return;
  }
  // A confidential submission's email says only that something arrived: not even which form.
  await sendEmail({
    to: office.notificationEmail,
    subject: submission.isConfidential
      ? `New confidential submission (${referenceNumber})`
      : `New ${definition.title} (${referenceNumber})`,
    template: NewSubmissionEmail({
      officeName: office.name,
      formTitle: submission.isConfidential ? null : definition.title,
      referenceNumber,
      submissionId: submission.id,
    }),
  });
}

/**
 * An appeal's reference number and mobile number, for the per-target limit the reference check has:
 * sending the appeal checks them again, so it must not be a way round that limit.
 */
export function referenceCheckTargets(
  definition: FormDefinition,
  input: SubmissionPayload,
): string[] {
  const check = settingsForChoice(definition, input.choice).referenceCheck;
  if (!check) {
    return [];
  }
  return [check.reference, check.phone].map((key) => {
    const value = input.answers[key];
    return typeof value === "string" ? value : "";
  });
}

/**
 * Saves a checked form, its files and its reference number in one transaction, then emails the
 * applicant (when they gave an email) and the office.
 */
export async function submitForm(
  definition: FormDefinition,
  input: SubmissionPayload,
): Promise<{ referenceNumber: string }> {
  const settings = settingsForChoice(definition, input.choice);
  // An appeal is checked again here: the department and category always come from the original.
  let answers = input.answers;
  let appealOfId: string | undefined;
  if (settings.referenceCheck) {
    const check = settings.referenceCheck;
    const textAnswer = (key: string) => {
      const value = answers[key];
      return typeof value === "string" ? value : "";
    };
    const verified = await verifyReference(
      definition,
      check,
      textAnswer(check.reference),
      textAnswer(check.phone),
    );
    appealOfId = verified.originalId;
    answers = {
      ...Object.fromEntries(
        Object.entries(answers).filter(([key]) => key !== check.departmentOther),
      ),
      ...verified.answers,
    };
  }
  answers = await resolveListChoices(definition, answers);
  const uploads = collectUploads(definition, answers);
  const limits = await getUploadLimits();
  const verified = await verifyUploads(toUploadsToVerify(uploads, limits), "SUBMISSION_FILE", {
    subfolder: definition.key,
    maxBytes: limits.form,
  });
  assertFieldFormats(uploads, verified);

  const office = await findOffice(definition);
  const applicant = readApplicant(settings.applicant, answers);
  const { saved, location } = splitAnswers(definition, answers);
  const submissionId = newId();
  const files = verified.map((upload, index) => ({
    upload,
    id: newId(),
    fieldKey: uploads[index]?.field.key ?? "",
  }));
  const officeCode = DEPARTMENT_REFERENCE_CODES[definition.office];
  const prefix = definition.isOfficeOnlyReference ? officeCode : `${officeCode}-${settings.code}`;
  const year = new Date().getUTCFullYear();

  const referenceNumber = await withTransaction(async (session) => {
    const sequence = await nextSequence(`${prefix}-${String(year)}`, session);
    const reference = `OEDF-${prefix}-${String(year)}-${String(sequence).padStart(SEQUENCE_DIGITS, "0")}`;
    await createFileAssets(
      files.map(({ upload, id }) => ({
        id,
        publicId: upload.file.publicId,
        resourceType: upload.file.resourceType,
        format: upload.format,
        bytes: upload.bytes,
        originalName: upload.file.originalName,
        purpose: "SUBMISSION_FILE",
        ownerType: FILE_OWNER_TYPES.submission,
        ownerId: submissionId,
      })),
      session,
    );
    await createSubmission(
      {
        id: submissionId,
        formKey: definition.key,
        departmentId: office.id,
        referenceNumber: reference,
        choice: input.choice,
        applicant,
        answers: saved,
        files: files.map(({ fieldKey, id }) => ({ fieldKey, fileId: id })),
        location,
        isConfidential: settings.isConfidential,
        appealOfId,
      },
      session,
    );
    return reference;
  });

  // Only now that the database has the files is it safe to stop the cleanup job from deleting them.
  await markUploadsConfirmed(verified.map(({ file }) => file));
  await notify(definition, office, {
    id: submissionId,
    referenceNumber,
    applicantName: applicant.name,
    email: applicant.email,
    isConfidential: settings.isConfidential,
  });
  return { referenceNumber };
}

export interface PublicSubmissionStatus {
  status: SubmissionStatus;
  /** The form, for uploading the files asked for while documents are required. */
  formKey: string;
  /** The size limit of those files, in bytes. */
  uploadMaxBytes: number;
  label: string;
  nextStep: string;
  formTitle: string;
  /** What the office asked for, while documents are required. */
  message: string | null;
}

/**
 * The status and next step of a submission, found by reference number and email. A mismatch of
 * either gives the same answer, and nothing about the applicant is returned.
 */
/** The submission found by reference number and email; a mismatch of either is the same "not found". */
async function findOwnSubmission({ referenceNumber, email }: StatusLookupInput) {
  const submission = await findSubmissionForLookup(referenceNumber);
  if (!submission?.email || submission.email !== email) {
    throw new AppError("NOT_FOUND", LOOKUP_NOT_FOUND);
  }
  return submission;
}

async function toPublicStatus(
  submission: Awaited<ReturnType<typeof findOwnSubmission>>,
): Promise<PublicSubmissionStatus> {
  const definition = findFormDefinition(submission.formKey);
  const { label, nextStep } = publicSubmissionStatus(definition?.office, submission.status);
  const limits = await getUploadLimits();
  return {
    status: submission.status,
    formKey: submission.formKey,
    uploadMaxBytes: limits.form,
    label,
    nextStep,
    formTitle: definition?.title ?? "Submission",
    message: submission.infoRequest,
  };
}

/**
 * The status and next step of a submission, found by reference number and email. A mismatch of
 * either gives the same answer, and nothing about the applicant is returned.
 */
export async function lookupSubmissionStatus(
  input: StatusLookupInput,
): Promise<PublicSubmissionStatus> {
  return toPublicStatus(await findOwnSubmission(input));
}

const NOT_ASKING_FOR_DOCUMENTS = "This submission is not asking for documents right now.";

/**
 * Saves the files the office asked for, sent by the applicant from the status page, and moves the
 * submission back to Under Review with a line in its history. The office is emailed.
 */
export async function submitRequestedDocuments(
  input: RequestedDocumentsInput,
): Promise<PublicSubmissionStatus> {
  const submission = await findOwnSubmission(input);
  if (submission.status !== "DOCUMENTS_REQUIRED") {
    throw new AppError("CONFLICT", NOT_ASKING_FOR_DOCUMENTS);
  }
  const limits = await getUploadLimits();
  const verified = await verifyUploads(
    input.files.map((file, index) => ({
      field: `files.${String(index)}`,
      file,
      maxBytes: limits.form,
    })),
    "SUBMISSION_FILE",
    { subfolder: submission.formKey, maxBytes: limits.form },
  );
  const files = verified.map((upload) => ({ upload, id: newId() }));
  await withTransaction(async (session) => {
    await createFileAssets(
      files.map(({ upload, id }) => ({
        id,
        publicId: upload.file.publicId,
        resourceType: upload.file.resourceType,
        format: upload.format,
        bytes: upload.bytes,
        originalName: upload.file.originalName,
        purpose: "SUBMISSION_FILE",
        ownerType: FILE_OWNER_TYPES.submission,
        ownerId: submission.id,
      })),
      session,
    );
    const isUpdated = await addRequestedDocuments(
      submission.id,
      files.map(({ id }) => ({ fieldKey: REQUESTED_DOCUMENTS_FIELD_KEY, fileId: id })),
      session,
    );
    if (!isUpdated) {
      throw new AppError("CONFLICT", NOT_ASKING_FOR_DOCUMENTS);
    }
  });
  await markUploadsConfirmed(verified.map(({ file }) => file));
  const office = await findDepartmentContactById(submission.departmentId);
  if (office?.notificationEmail) {
    await sendEmail({
      to: office.notificationEmail,
      subject: `Requested documents received (${input.referenceNumber})`,
      template: DocumentsReceivedEmail({
        officeName: office.name,
        referenceNumber: input.referenceNumber,
        submissionId: submission.id,
      }),
    });
  }
  return toPublicStatus({ ...submission, status: "UNDER_REVIEW", infoRequest: null });
}
