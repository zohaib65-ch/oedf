import type {
  DEPARTMENT_CODES,
  EMPLOYMENT_TYPES,
  INSTITUTION_TYPES,
  PUBLICATION_TYPES,
  RECOMMENDATION_KINDS,
} from "@/lib/constants/enums";
import type { ListKey } from "@/lib/constants/lists";
import type { UPLOAD_RULES, UploadSizeLimit } from "@/lib/constants/uploads";

/**
 * The shape of a public form. Every form is one definition file in `definitions/`, listed in
 * `form-registry.ts`. One definition drives the page, the browser checks, the API checks (both
 * from `buildSubmissionSchema`), the portal's detail page and the reference number.
 */

/** File types a form may accept (the upload rules'). Each upload field narrows them with `formats`. */
export type SubmissionFileFormat = (typeof UPLOAD_RULES.SUBMISSION_FILE.formats)[number];

/** PDF, JPG and PNG, unless a field says otherwise (docs/open-questions.md, C14). */
export const DEFAULT_FILE_FORMATS: readonly SubmissionFileFormat[] = ["pdf", "jpg", "jpeg", "png"];
export const DEFAULT_MAX_FILES = 5;
export const DEFAULT_CHOICE_LABEL = "How can we help you?";

interface ChoiceOption {
  value: string;
  label: string;
}

/**
 * Shows a field only while another field of the same form has one of the given values. For a
 * multiple-choice field, any chosen value counts; for a checkbox, `true` or `false`.
 */
export interface ShowWhen {
  field: string;
  equals: string | boolean | readonly string[];
}

interface FieldBase {
  /** The answer's name: camelCase, unique within the form (across every option of a unified form). */
  key: string;
  label: string;
  description?: string;
  /** Fields are required unless this says otherwise. A hidden field is never required. */
  isOptional?: boolean;
  showWhen?: ShowWhen;
}

interface TypedField extends FieldBase {
  placeholder?: string;
}

type TextFieldDefinition = TypedField & { type: "text"; maxLength?: number };
type LongTextFieldDefinition = TypedField & { type: "longText"; maxLength?: number };
type EmailFieldDefinition = TypedField & { type: "email" };
/**
 * A mobile number, saved in international form (+923XXXXXXXXX). Pakistani only (03XX XXXXXXX or
 * +92 3XX XXXXXXX) unless `isInternational`, which also takes other countries' numbers with their code.
 */
type PhoneFieldDefinition = TypedField & { type: "phone"; isInternational?: boolean };
/** A CNIC or B-Form number: 13 digits, with or without dashes, saved without them. */
type CnicFieldDefinition = TypedField & { type: "cnic" };
/** A day (YYYY-MM-DD). `range` limits it to today and earlier, or today and later. */
type DateFieldDefinition = FieldBase & { type: "date"; range?: "past" | "future" };
type NumberFieldDefinition = TypedField & {
  type: "number";
  min?: number;
  max?: number;
  /** Whole numbers only (counts, rupees). */
  isWhole?: boolean;
};
type SingleChoiceFieldDefinition = FieldBase & {
  type: "singleChoice";
  options: readonly ChoiceOption[];
  /** Radio buttons (the default, for short lists) or a drop-down (for long lists). */
  display?: "radio" | "select";
};
type MultipleChoiceFieldDefinition = FieldBase & {
  type: "multipleChoice";
  options: readonly ChoiceOption[];
  maxChoices?: number;
};
/**
 * Choices from a list the office manages in the portal (Lists): only its active items, grouped by
 * category with their details when the list has them (courses). The server checks every choice is
 * still active and saves the chosen items' names, so the answer stays readable if an item changes.
 */
type ListChoiceFieldDefinition = FieldBase & {
  type: "listChoice";
  list: ListKey;
  isMultiple?: boolean;
  maxChoices?: number;
};
/** One tick box. When required, it must be ticked. */
type CheckboxFieldDefinition = FieldBase & { type: "checkbox" };
export type FileFieldDefinition = FieldBase & {
  type: "file";
  isMultiple?: boolean;
  /** For several files; 5 when not set. */
  maxFiles?: number;
  formats?: readonly SubmissionFileFormat[];
  /** Which size limit from Settings applies: the form-file limit (the default) or the research one. */
  sizeLimit?: UploadSizeLimit;
};
/** The browser's GPS position, with an "Open in Google Maps" link. At most one per option. */
export type LocationFieldDefinition = FieldBase & { type: "location" };

export type FieldDefinition =
  | TextFieldDefinition
  | LongTextFieldDefinition
  | EmailFieldDefinition
  | PhoneFieldDefinition
  | CnicFieldDefinition
  | DateFieldDefinition
  | NumberFieldDefinition
  | SingleChoiceFieldDefinition
  | MultipleChoiceFieldDefinition
  | ListChoiceFieldDefinition
  | CheckboxFieldDefinition
  | FileFieldDefinition
  | LocationFieldDefinition;

export type FieldType = FieldDefinition["type"];

/** At least one of these fields of the section must be answered while it is shown. */
interface AtLeastOneRule {
  fields: readonly string[];
  message: string;
}

export interface FormSection {
  /** Unique within the form; a long form shows one section per step. */
  id: string;
  title: string;
  description?: string;
  /** A notice the applicant must not miss (a disclaimer), shown as an alert above the fields. */
  notice?: string;
  fields: readonly FieldDefinition[];
  atLeastOne?: readonly AtLeastOneRule[];
}

/** The text the applicant confirms before sending, and the words of the mandatory checkbox. */
export interface Declaration {
  /** Paragraphs are separated by line breaks. */
  text: string;
  agreement: string;
}

/**
 * The fields that name and reach the applicant, used for the list, search, the status lookup and
 * emails. `name` is required on every path through the form; the others are optional.
 */
export interface ApplicantFields {
  name: string;
  email?: string;
  phone?: string;
  cnic?: string;
}

/**
 * How an accepted research submission becomes a Publication when the office publishes it. The
 * applicant (the `applicant.name` field) is always the first author, followed by the co-authors.
 */
export interface PublicationMapping {
  type: (typeof PUBLICATION_TYPES)[number];
  /** Text fields giving the publication's title and summary. */
  title: string;
  summary: string;
  /** A long-text field with the co-authors' names, one per line or separated by commas. */
  coAuthors?: string;
  /** A single-choice field whose chosen label becomes the publication's tag. */
  tag?: string;
}

/**
 * An appeal names an earlier submission. The server checks that its reference number exists and
 * that the mobile number matches the one given on it, then fills the department and category from
 * that record; the applicant cannot type them. The appeal is saved linked to the original.
 */
export interface ReferenceCheck {
  /** The text field holding the original reference number. */
  reference: string;
  /** The phone field compared with the original's applicant phone. */
  phone: string;
  /** A single-choice field whose option values are the offices' `OFFICE_APPLY_KEYS`, plus "other". */
  department: string;
  /** The text field naming the office when it is not among the department options. */
  departmentOther: string;
  /** A text field filled with the original's category (its option, or its form's title). */
  category: string;
}

/**
 * How an employer's verified submission becomes a published vacancy on /careers. Field keys of the
 * same option; the employer's name is shown with the vacancy.
 */
export interface VacancyMapping {
  /** Text fields: the job title, the employer's name and the job's city. */
  title: string;
  employer: string;
  city: string;
  /** A single-choice field, and the employment type each of its values means. */
  employmentType: string;
  employmentTypes: Readonly<Record<string, (typeof EMPLOYMENT_TYPES)[number]>>;
  /** A date field (today or later) with the application deadline. */
  deadline: string;
  /** A long-text field: the vacancy's description. */
  description: string;
  /** Fields added under the description, one "Label: answer" line each. */
  details: readonly string[];
  /** Fields listed as the vacancy's requirements, one "Label: answer" line each. */
  requirements: readonly string[];
}

/**
 * How an approved affiliation or branch application becomes an Institution record (Proposed, not
 * public) when the Director creates it. Field keys of the same option.
 */
export interface InstitutionMapping {
  /** A text field: the institution's or branch's name. */
  name: string;
  /** A single-choice field, and the institution type each of its values means. */
  type: string;
  types: Readonly<Record<string, (typeof INSTITUTION_TYPES)[number]>>;
  /** A long-text field: the full address. */
  address: string;
  /** A text field: the district, saved as the institution's city. */
  district: string;
}

/** A meeting request: accepting it records the agreed date, time and type, emailed to the applicant. */
export interface MeetingSettings {
  /** The single-choice field with the preferred meeting type, its values from `MEETING_TYPES`. */
  type: string;
}

/**
 * What can differ between the options of a unified form. An option's own value replaces the
 * form's; what neither sets is off (not confidential, nothing to publish).
 */
interface OptionSettings {
  /** Hidden from the CEO Office: only the owning office and Super Admin open these submissions. */
  isConfidential?: boolean;
  /** Research: the office may publish an accepted submission as a Publication. */
  publication?: PublicationMapping;
  applicant?: ApplicantFields;
  declaration?: Declaration;
  referenceCheck?: ReferenceCheck;
  meeting?: MeetingSettings;
  /** A scholarship: approving it records its scholarship award (amount, period and dates) with it. */
  createsAward?: boolean;
  /**
   * The recommendation the office's Director may record on these submissions as a note (a teacher's
   * appointment, a placement, an initiative or a proposal). A record only: it creates no
   * appointment, payment, partnership or other financial or institutional commitment.
   */
  recommendation?: (typeof RECOMMENDATION_KINDS)[number];
  /** An employer's registration: once verified or approved, the Director may publish its vacancy. */
  vacancy?: VacancyMapping;
  /** A branch or affiliation application: once approved, the Director may create its institution. */
  institution?: InstitutionMapping;
  /** A job seeker: Job Placement Management can match these submissions with vacancies. */
  isPlacementCandidate?: boolean;
}

/**
 * One answer to "How can we help you?" on a unified form, with the sections it shows. On `/apply`
 * each option is one of its office's categories, and its value is the `category` URL parameter.
 */
interface UnifiedOption extends OptionSettings {
  value: string;
  /** The option's own reference code (2 to 6 capital letters), replacing the form's. */
  code?: string;
  label: string;
  description?: string;
  sections: readonly FormSection[];
}

interface FormDefinitionBase extends OptionSettings {
  /** The form's id in submissions and its upload folder: kebab-case, unique. */
  key: string;
  /** The form's part of the reference number, 2 to 6 capital letters, for example `STU`. */
  code: string;
  /**
   * The reference number names only the office, without the form's code: OEDF-PRE-2026-000001. For
   * an office with one form; the registry refuses it on an office with more.
   */
  isOfficeOnlyReference?: boolean;
  office: (typeof DEPARTMENT_CODES)[number];
  title: string;
  /** One or two sentences for the Apply page and the top of the form. */
  description: string;
  submitLabel: string;
}

/**
 * A form on its own page: one section, or several shown one step at a time with a review, unless
 * `isSinglePage` shows them all on one page.
 */
interface StandardFormDefinition extends FormDefinitionBase {
  layout: "standard";
  sections: readonly FormSection[];
  isSinglePage?: boolean;
}

/**
 * One page with a choice at the top; only the chosen option's sections show, followed by the
 * shared sections (contact details, for example) that every option asks for.
 */
interface UnifiedFormDefinition extends FormDefinitionBase {
  layout: "unified";
  choiceLabel?: string;
  options: readonly UnifiedOption[];
  sections: readonly FormSection[];
}

export type FormDefinition = StandardFormDefinition | UnifiedFormDefinition;
