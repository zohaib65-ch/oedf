import type {
  ApplicantFields,
  Declaration,
  FieldDefinition,
  FormDefinition,
  FormSection,
  InstitutionMapping,
  MeetingSettings,
  PublicationMapping,
  ReferenceCheck,
  ShowWhen,
  VacancyMapping,
} from "@/features/forms/form-definition";
import type { RECOMMENDATION_KINDS } from "@/lib/constants/enums";

type OptionRecommendation = (typeof RECOMMENDATION_KINDS)[number];

/** A field with where it sits: its section, and on a unified form the option that shows it. */
export interface PlacedField {
  field: FieldDefinition;
  section: FormSection;
  /** Set only for fields of one option of a unified form. */
  optionValue?: string;
}

/** Every field of a form, in page order: on a unified form, each option's fields, then the shared ones. */
export function listFormFields(definition: FormDefinition): PlacedField[] {
  const shared = definition.sections.flatMap((section) =>
    section.fields.map((field) => ({ field, section })),
  );
  if (definition.layout === "standard") {
    return shared;
  }
  const optionFields = definition.options.flatMap((option) =>
    option.sections.flatMap((section) =>
      section.fields.map((field) => ({ field, section, optionValue: option.value })),
    ),
  );
  return [...optionFields, ...shared];
}

/** Every section of a form: on a unified form, each option's, then the shared ones. */
export function listSections(definition: FormDefinition): FormSection[] {
  return definition.layout === "unified"
    ? [...definition.options.flatMap((option) => option.sections), ...definition.sections]
    : [...definition.sections];
}

/** The sections shown for a choice: the chosen option's, then the shared ones. */
export function sectionsForChoice(
  definition: FormDefinition,
  choice: string | undefined,
): readonly FormSection[] {
  if (definition.layout === "standard") {
    return definition.sections;
  }
  const option = definition.options.find((candidate) => candidate.value === choice);
  return option ? [...option.sections, ...definition.sections] : [];
}

/** What applies to a submission with this choice: the chosen option's settings, else the form's. */
export interface ChoiceSettings {
  isConfidential: boolean;
  publication: PublicationMapping | undefined;
  applicant: ApplicantFields | undefined;
  declaration: Declaration | undefined;
  referenceCheck: ReferenceCheck | undefined;
  meeting: MeetingSettings | undefined;
  createsAward: boolean;
  recommendation: OptionRecommendation | undefined;
  vacancy: VacancyMapping | undefined;
  institution: InstitutionMapping | undefined;
  isPlacementCandidate: boolean;
  /** The reference code: the option's own, else the form's. */
  code: string;
}

export function settingsForChoice(
  definition: FormDefinition,
  choice: string | undefined,
): ChoiceSettings {
  const option =
    definition.layout === "unified"
      ? definition.options.find((candidate) => candidate.value === choice)
      : undefined;
  return {
    isConfidential: option?.isConfidential ?? definition.isConfidential ?? false,
    publication: option?.publication ?? definition.publication,
    applicant: option?.applicant ?? definition.applicant,
    declaration: option?.declaration ?? definition.declaration,
    referenceCheck: option?.referenceCheck ?? definition.referenceCheck,
    meeting: option?.meeting ?? definition.meeting,
    createsAward: option?.createsAward ?? definition.createsAward ?? false,
    recommendation: option?.recommendation ?? definition.recommendation,
    vacancy: option?.vacancy ?? definition.vacancy,
    institution: option?.institution ?? definition.institution,
    isPlacementCandidate: option?.isPlacementCandidate ?? definition.isPlacementCandidate ?? false,
    code: option?.code ?? definition.code,
  };
}

/** The choices a form can be sent with: each option of a unified form, or none. */
export function listChoices(definition: FormDefinition): (string | undefined)[] {
  return definition.layout === "unified"
    ? definition.options.map((option) => option.value)
    : [undefined];
}

function matches(condition: ShowWhen, value: unknown): boolean {
  const wanted: readonly (string | boolean)[] =
    typeof condition.equals === "string" || typeof condition.equals === "boolean"
      ? [condition.equals]
      : condition.equals;
  const given: readonly unknown[] = Array.isArray(value) ? value : [value];
  return given.some((item) => wanted.some((candidate) => candidate === item));
}

/**
 * Whether a field is shown for these answers. A field of an option shows only while that option is
 * chosen; a `showWhen` field only while the field it depends on is shown and has a wanted value.
 * The browser and the server use this same rule, so a hidden answer is never required or saved.
 */
export function isFieldVisible(
  placed: PlacedField,
  byKey: ReadonlyMap<string, PlacedField>,
  answers: Readonly<Record<string, unknown>>,
  choice: string | undefined,
): boolean {
  if (placed.optionValue !== undefined && placed.optionValue !== choice) {
    return false;
  }
  const condition = placed.field.showWhen;
  if (!condition) {
    return true;
  }
  const parent = byKey.get(condition.field);
  return (
    parent !== undefined &&
    isFieldVisible(parent, byKey, answers, choice) &&
    matches(condition, answers[condition.field])
  );
}

/** The form's fields by key, for `isFieldVisible`. */
export function indexFields(fields: readonly PlacedField[]): Map<string, PlacedField> {
  return new Map(fields.map((placed) => [placed.field.key, placed]));
}

/**
 * The fields of these sections that are shown for the answers so far, in page order. `byKey` must
 * index every field of the form, since a field can depend on one in another section.
 */
export function visibleSectionFields(
  section: FormSection,
  byKey: ReadonlyMap<string, PlacedField>,
  answers: Readonly<Record<string, unknown>>,
  choice: string | undefined,
): FieldDefinition[] {
  return section.fields.filter((field) => {
    const placed = byKey.get(field.key);
    return placed !== undefined && isFieldVisible(placed, byKey, answers, choice);
  });
}
