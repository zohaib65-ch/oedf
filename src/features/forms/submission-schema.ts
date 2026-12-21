import type { Control } from "react-hook-form";
import { z } from "zod";

import {
  DEFAULT_MAX_FILES,
  type FieldDefinition,
  type FormDefinition,
} from "@/features/forms/form-definition";
import {
  indexFields,
  isFieldVisible,
  listFormFields,
  listSections,
  type PlacedField,
} from "@/features/forms/form-fields";
import {
  cnicText,
  emailText,
  isoDateText,
  locationSchema,
  internationalMobileText,
  objectIdText,
  pakistanMobileText,
  spamProtectionShape,
  uploadedFileSchema,
  type LocationValue,
  type UploadedFile,
} from "@/lib/validations/common";

const MAX_TEXT_LENGTH = 200;
const MAX_LONG_TEXT_LENGTH = 4000;

/** A checked answer. Files and the location are taken out of the answers when they are saved. */
type AnswerValue =
  string | number | boolean | string[] | UploadedFile | UploadedFile[] | LocationValue;

export type SubmissionAnswers = Record<string, AnswerValue>;

/** What the browser form holds while it is being filled in. */
export interface SubmissionFormValues {
  formKey: string;
  /**
   * The answer to "How can we help you?" on a unified form; empty on a standard form. Optional, like
   * `faxNumber`, so the checked payload still fits the form's own value type.
   */
  choice?: string | undefined;
  answers: Record<string, unknown>;
  declaration: boolean;
  faxNumber?: string | undefined;
}

/** The browser form's control, as every field of a form definition receives it. */
export type SubmissionControl = Control<SubmissionFormValues, unknown, SubmissionPayload>;

/** What the API accepts once checked: only the answers of fields that were shown. */
export interface SubmissionPayload {
  formKey: string;
  choice: string | undefined;
  answers: SubmissionAnswers;
  declaration: true;
  faxNumber?: string | undefined;
}

const today = () => new Date().toISOString().slice(0, 10);

function dateSchema(range: "past" | "future" | undefined) {
  if (range === "past") {
    return isoDateText.refine((value) => value <= today(), "Choose today or an earlier date");
  }
  if (range === "future") {
    return isoDateText.refine((value) => value >= today(), "Choose today or a later date");
  }
  return isoDateText;
}

function numberSchema(field: Extract<FieldDefinition, { type: "number" }>) {
  let schema = z.coerce.number(`Enter a number for ${field.label.toLowerCase()}`);
  if (field.min !== undefined) {
    schema = schema.min(field.min, `Enter ${String(field.min)} or more`);
  }
  if (field.max !== undefined) {
    schema = schema.max(field.max, `Enter ${String(field.max)} or less`);
  }
  return field.isWhole ? schema.int("Enter a whole number") : schema;
}

function oneOf(values: readonly string[]) {
  return z.string().refine((value) => values.includes(value), "Choose one of the options");
}

/** The rules for an answer that was given. Whether it may be left out is checked separately. */
function answerSchema(field: FieldDefinition): z.ZodType {
  switch (field.type) {
    case "text":
    case "longText": {
      const max =
        field.maxLength ?? (field.type === "text" ? MAX_TEXT_LENGTH : MAX_LONG_TEXT_LENGTH);
      return z
        .string()
        .trim()
        .max(max, `Keep this under ${max.toLocaleString("en")} characters`);
    }
    case "email":
      return emailText;
    case "phone":
      return field.isInternational ? internationalMobileText : pakistanMobileText;
    case "cnic":
      return cnicText;
    case "date":
      return dateSchema(field.range);
    case "number":
      return numberSchema(field);
    case "singleChoice":
      return oneOf(field.options.map((option) => option.value));
    case "multipleChoice": {
      const choices = z.array(oneOf(field.options.map((option) => option.value)));
      return field.maxChoices
        ? choices.max(field.maxChoices, `Choose at most ${String(field.maxChoices)}`)
        : choices;
    }
    case "listChoice": {
      if (!field.isMultiple) {
        return objectIdText;
      }
      const items = z.array(objectIdText);
      return field.maxChoices
        ? items.max(field.maxChoices, `Choose at most ${String(field.maxChoices)}`)
        : items;
    }
    case "checkbox":
      return z.boolean();
    case "file":
      if (!field.isMultiple) {
        return uploadedFileSchema;
      }
      return z
        .array(uploadedFileSchema)
        .max(
          field.maxFiles ?? DEFAULT_MAX_FILES,
          `Upload at most ${String(field.maxFiles ?? DEFAULT_MAX_FILES)} files`,
        );
    case "location":
      return locationSchema;
  }
}

/** An empty input (blank text, nothing chosen, a removed file) means "no answer". */
function isBlank(value: unknown): boolean {
  if (value === undefined || value === null) {
    return true;
  }
  if (typeof value === "string") {
    return value.trim() === "";
  }
  return Array.isArray(value) && value.length === 0;
}

/** A required checkbox must be ticked; any other required field must not be blank. */
function isMissing(field: FieldDefinition, value: unknown): boolean {
  return field.type === "checkbox" ? value !== true : isBlank(value);
}

function requiredMessage(field: FieldDefinition): string {
  switch (field.type) {
    case "file":
      return field.isMultiple ? "Upload at least one file" : "Upload this file";
    case "singleChoice":
      return "Choose an option";
    case "multipleChoice":
      return "Choose at least one option";
    case "listChoice":
      return field.isMultiple ? "Choose at least one option" : "Choose an option";
    case "checkbox":
      return "Tick this box to continue";
    case "location":
      return "Share your location";
    case "date":
      return "Choose a date";
    default:
      return `${field.label} is required`;
  }
}

function lenientSchema(field: FieldDefinition): z.ZodType {
  return z.preprocess(
    (value) => (isBlank(value) ? undefined : value),
    answerSchema(field).optional(),
  );
}

/** Only the answers of fields that were shown, without empty ones. */
function keepShownAnswers(
  fields: readonly PlacedField[],
  byKey: ReadonlyMap<string, PlacedField>,
  answers: Readonly<Record<string, unknown>>,
  choice: string | undefined,
): SubmissionAnswers {
  const kept: SubmissionAnswers = {};
  for (const placed of fields) {
    const value = answers[placed.field.key];
    if (value !== undefined && isFieldVisible(placed, byKey, answers, choice)) {
      // The field's own schema has checked this value.
      kept[placed.field.key] = value as AnswerValue;
    }
  }
  return kept;
}

function hasAnswersObject(value: unknown): boolean {
  return (
    typeof value === "object" &&
    value !== null &&
    "answers" in value &&
    typeof value.answers === "object" &&
    value.answers !== null
  );
}

interface AnswerIssue {
  key: string;
  message: string;
}

/**
 * Required fields left blank while they are shown. A field of an "at least one" rule is required
 * only through its rule.
 */
function findMissingAnswers(
  fields: readonly PlacedField[],
  byKey: ReadonlyMap<string, PlacedField>,
  answers: Readonly<Record<string, unknown>>,
  choice: string | undefined,
  ruleKeys: ReadonlySet<string>,
): AnswerIssue[] {
  return fields
    .filter(
      (placed) =>
        !placed.field.isOptional &&
        !ruleKeys.has(placed.field.key) &&
        isFieldVisible(placed, byKey, answers, choice) &&
        isMissing(placed.field, answers[placed.field.key]),
    )
    .map(({ field }) => ({ key: field.key, message: requiredMessage(field) }));
}

/**
 * "At least one of these" rules of the sections that are shown: when every shown field of a rule
 * is blank, the first one carries the message.
 */
function findUnmetRules(
  definition: FormDefinition,
  byKey: ReadonlyMap<string, PlacedField>,
  answers: Readonly<Record<string, unknown>>,
  choice: string | undefined,
): AnswerIssue[] {
  return listSections(definition).flatMap((section) =>
    (section.atLeastOne ?? []).flatMap((rule) => {
      const shown = rule.fields.filter((key) => {
        const placed = byKey.get(key);
        return placed !== undefined && isFieldVisible(placed, byKey, answers, choice);
      });
      const [first] = shown;
      return first !== undefined && shown.every((key) => isBlank(answers[key]))
        ? [{ key: first, message: rule.message }]
        : [];
    }),
  );
}

/**
 * Zod skips a refinement once another rule has failed outright (an unticked declaration, for
 * example). The required checks must still run, so each step of a long form shows its own missing
 * answers; it only needs the answers to be an object.
 */
const REQUIRED_CHECK_PARAMS = {
  when: (payload: { value: unknown }) => hasAnswersObject(payload.value),
};

/**
 * The one schema of a form, used by the browser (react-hook-form) and again by the API. Every field
 * is checked by its type; a field is required only while it is shown (its option is chosen and its
 * `showWhen` matches), as are its section's "at least one" rules, and the answers of hidden fields
 * are dropped.
 */
export function buildSubmissionSchema(
  definition: FormDefinition,
): z.ZodType<SubmissionPayload, SubmissionFormValues> {
  const fields = listFormFields(definition);
  const byKey = indexFields(fields);
  const ruleKeys = new Set(
    listSections(definition).flatMap((section) =>
      (section.atLeastOne ?? []).flatMap((rule) => rule.fields),
    ),
  );
  const choiceSchema =
    definition.layout === "unified"
      ? z
          .string("Choose how we can help you")
          .refine(
            (value) => definition.options.some((option) => option.value === value),
            "Choose how we can help you",
          )
      : // A form without categories (the President's Office) sends no choice at all.
        z
          .unknown()
          .optional()
          .transform(() => undefined);

  const schema = z
    .object({
      formKey: z.literal(definition.key),
      choice: choiceSchema,
      answers: z.object(
        Object.fromEntries(fields.map(({ field }) => [field.key, lenientSchema(field)])),
      ),
      declaration: z.literal(true, "You must confirm the declaration"),
      ...spamProtectionShape,
    })
    .superRefine((value, context) => {
      const missing = findMissingAnswers(fields, byKey, value.answers, value.choice, ruleKeys);
      const unmet = findUnmetRules(definition, byKey, value.answers, value.choice);
      for (const { key, message } of [...missing, ...unmet]) {
        context.addIssue({ code: "custom", path: ["answers", key], message });
      }
    }, REQUIRED_CHECK_PARAMS)
    .transform((value): SubmissionPayload => ({
      formKey: value.formKey,
      choice: value.choice,
      answers: keepShownAnswers(fields, byKey, value.answers, value.choice),
      declaration: value.declaration,
      faxNumber: value.faxNumber,
    }));
  // The object is built from the definition at run time, so TypeScript cannot see its fields; the
  // form and the API agree on these two named shapes instead.
  return schema as unknown as z.ZodType<SubmissionPayload, SubmissionFormValues>;
}

/** An empty value of the right kind for each field, so every input starts controlled. */
function emptyAnswer(field: FieldDefinition): unknown {
  switch (field.type) {
    case "multipleChoice":
      return [];
    case "listChoice":
      return field.isMultiple ? [] : "";
    case "checkbox":
      return false;
    case "file":
      return field.isMultiple ? [] : null;
    case "location":
      return null;
    default:
      return "";
  }
}

/** The values a new, empty form starts with. */
export function buildDefaultValues(definition: FormDefinition): SubmissionFormValues {
  return {
    formKey: definition.key,
    choice: "",
    answers: Object.fromEntries(
      listFormFields(definition).map(({ field }) => [field.key, emptyAnswer(field)]),
    ),
    declaration: false,
    faxNumber: "",
  };
}
