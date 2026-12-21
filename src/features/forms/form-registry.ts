import { CEO_OFFICE_FORM } from "@/features/forms/definitions/ceo-office";
import { DEPARTMENT_01_FORM } from "@/features/forms/definitions/department-01";
import { DEPARTMENT_02_FORM } from "@/features/forms/definitions/department-02";
import { DEPARTMENT_03_FORM } from "@/features/forms/definitions/department-03";
import { DEPARTMENT_04_FORM } from "@/features/forms/definitions/department-04";
import { PRESIDENT_OFFICE_FORM } from "@/features/forms/definitions/president-office";
import type { ApplicantFields, FieldType, FormDefinition } from "@/features/forms/form-definition";
import {
  listChoices,
  listFormFields,
  sectionsForChoice,
  settingsForChoice,
} from "@/features/forms/form-fields";
import type { DEPARTMENT_CODES } from "@/lib/constants/enums";

type DepartmentCode = (typeof DEPARTMENT_CODES)[number];

/**
 * Every public form, one definition file each in `definitions/`. A form is live as soon as it is
 * listed here: `/apply` offers it under its office, as one category or, for a unified form, one
 * category per option.
 */
const FORM_DEFINITIONS: readonly FormDefinition[] = [
  CEO_OFFICE_FORM,
  PRESIDENT_OFFICE_FORM,
  DEPARTMENT_01_FORM,
  DEPARTMENT_02_FORM,
  DEPARTMENT_03_FORM,
  DEPARTMENT_04_FORM,
];

const KEY_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const FIELD_KEY_PATTERN = /^[a-z][a-zA-Z0-9]*$/;
const CODE_PATTERN = /^[A-Z]{2,6}$/;

function fail(form: string, problem: string): never {
  throw new Error(`Form definition "${form}": ${problem}`);
}

function checkFieldKeys(definition: FormDefinition): void {
  const fields = listFormFields(definition);
  const keys = new Set<string>();
  for (const { field } of fields) {
    if (!FIELD_KEY_PATTERN.test(field.key)) {
      fail(definition.key, `field key "${field.key}" must be camelCase`);
    }
    if (keys.has(field.key)) {
      fail(definition.key, `field key "${field.key}" is used twice`);
    }
    keys.add(field.key);
  }
  for (const { field } of fields) {
    if (field.showWhen && !keys.has(field.showWhen.field)) {
      fail(definition.key, `"${field.key}" depends on unknown field "${field.showWhen.field}"`);
    }
  }
}

/** The field type each applicant detail must come from, so it is saved already checked. */
const APPLICANT_FIELD_TYPES = {
  name: "text",
  email: "email",
  phone: "phone",
  cnic: "cnic",
} as const satisfies Record<keyof ApplicantFields, FieldType>;

/**
 * Every way through the form (each option of a unified form) must name its applicant and have a
 * declaration, and the fields its settings point at must be on that path, of the right type.
 */
function checkChoice(definition: FormDefinition, choice: string | undefined): void {
  const where = choice === undefined ? "the form" : `option "${choice}"`;
  const sections = sectionsForChoice(definition, choice);
  const typeByKey = new Map(
    sections.flatMap((section) => section.fields.map((field) => [field.key, field.type])),
  );
  const expect = (key: string | undefined, types: readonly FieldType[], role: string) => {
    const type = key === undefined ? undefined : typeByKey.get(key);
    if (type === undefined || !types.includes(type)) {
      fail(
        definition.key,
        `${where}: ${role} "${key ?? ""}" must be a ${types.join(" or ")} field`,
      );
    }
  };
  const { applicant, declaration, publication, referenceCheck, meeting, vacancy, institution } =
    settingsForChoice(definition, choice);
  if (!applicant) {
    fail(definition.key, `${where} has no applicant fields`);
  }
  if (!declaration) {
    fail(definition.key, `${where} has no declaration`);
  }
  for (const role of Object.keys(APPLICANT_FIELD_TYPES) as (keyof ApplicantFields)[]) {
    if (role === "name" || applicant[role] !== undefined) {
      expect(applicant[role], [APPLICANT_FIELD_TYPES[role]], `applicant ${role}`);
    }
  }
  if (publication) {
    expect(publication.title, ["text"], "publication title");
    expect(publication.summary, ["text", "longText"], "publication summary");
    if (publication.coAuthors !== undefined) {
      expect(publication.coAuthors, ["text", "longText"], "publication co-authors");
    }
    if (publication.tag !== undefined) {
      expect(publication.tag, ["singleChoice"], "publication tag");
    }
  }
  if (referenceCheck) {
    expect(referenceCheck.reference, ["text"], "reference check reference");
    expect(referenceCheck.phone, ["phone"], "reference check phone");
    expect(referenceCheck.department, ["singleChoice"], "reference check department");
    expect(referenceCheck.departmentOther, ["text"], "reference check other department");
    expect(referenceCheck.category, ["text"], "reference check category");
  }
  if (meeting) {
    expect(meeting.type, ["singleChoice"], "meeting type");
  }
  if (vacancy) {
    for (const key of [vacancy.title, vacancy.employer, vacancy.city]) {
      expect(key, ["text"], "vacancy text");
    }
    expect(vacancy.employmentType, ["singleChoice"], "vacancy employment type");
    expect(vacancy.deadline, ["date"], "vacancy deadline");
    expect(vacancy.description, ["longText"], "vacancy description");
    for (const key of [...vacancy.details, ...vacancy.requirements]) {
      if (!typeByKey.has(key) || typeByKey.get(key) === "file") {
        fail(definition.key, `${where}: vacancy detail "${key}" must be an answer on this path`);
      }
    }
  }
  if ([...typeByKey.values()].filter((type) => type === "location").length > 1) {
    fail(definition.key, `${where} can have at most one location field`);
  }
  if (institution) {
    expect(institution.name, ["text"], "institution name");
    expect(institution.type, ["singleChoice"], "institution type");
    expect(institution.address, ["longText"], "institution address");
    expect(institution.district, ["text"], "institution district");
  }
  for (const section of sections) {
    const own = new Set(section.fields.map((field) => field.key));
    for (const rule of section.atLeastOne ?? []) {
      if (rule.fields.length < 2 || rule.fields.some((key) => !own.has(key))) {
        fail(definition.key, `section "${section.id}": "at least one" needs two of its own fields`);
      }
    }
  }
}

/** No two categories of one office share a value, since the value is the `category` URL parameter. */
function checkCategories(definitions: readonly FormDefinition[]): void {
  const seen = new Set<string>();
  for (const definition of definitions) {
    for (const category of categoriesOf(definition)) {
      const id = `${definition.office}:${category.value}`;
      if (seen.has(id)) {
        fail(definition.key, `category "${category.value}" is used twice in its office`);
      }
      seen.add(id);
    }
  }
}

/** Catches a mistake in a definition when the app starts or builds, never in front of a visitor. */
function checkDefinitions(definitions: readonly FormDefinition[]): void {
  const formKeys = new Set<string>();
  const references = new Set<string>();
  for (const definition of definitions) {
    if (!KEY_PATTERN.test(definition.key)) {
      fail(definition.key, "the key must be kebab-case");
    }
    if (formKeys.has(definition.key)) {
      fail(definition.key, "the key is used by another form");
    }
    formKeys.add(definition.key);
    // The form's code, or each option's own: unique within the office, so references never clash.
    const codes = new Set(
      listChoices(definition).map((choice) => settingsForChoice(definition, choice).code),
    );
    for (const code of codes) {
      if (!CODE_PATTERN.test(code)) {
        fail(definition.key, `the code "${code}" must be 2 to 6 capital letters`);
      }
      const reference = `${definition.office}-${code}`;
      if (references.has(reference)) {
        fail(definition.key, `another form of this office uses the code "${code}"`);
      }
      references.add(reference);
    }
    const isAlone = definitions.filter((other) => other.office === definition.office).length === 1;
    if (definition.isOfficeOnlyReference && (!isAlone || definition.layout === "unified")) {
      fail(definition.key, "an office-only reference needs the office's one standard form");
    }
    if (definition.layout === "unified" && definition.options.length < 2) {
      fail(definition.key, "a unified form needs at least two options");
    }
    checkFieldKeys(definition);
    for (const choice of listChoices(definition)) {
      checkChoice(definition, choice);
    }
  }
}

checkDefinitions(FORM_DEFINITIONS);
checkCategories(FORM_DEFINITIONS);

const BY_KEY = new Map(FORM_DEFINITIONS.map((definition) => [definition.key, definition]));

export function findFormDefinition(key: string): FormDefinition | undefined {
  return BY_KEY.get(key);
}

/** One office's forms, in the order they are listed. */
export function listOfficeForms(office: DepartmentCode): FormDefinition[] {
  return FORM_DEFINITIONS.filter((definition) => definition.office === office);
}

/** Shown above an office's categories unless its only form is unified and names its own question. */
const CATEGORY_LABEL = "Choose a category";

/** One thing an applicant can ask an office for on `/apply`: a form, or one option of a unified form. */
export interface OfficeCategory {
  /** The `category` URL parameter: the option's value, or the form's key. */
  value: string;
  label: string;
  description?: string;
  isConfidential: boolean;
  formKey: string;
  /** The option chosen on a unified form. */
  choice?: string;
}

/** Every category of an office, and the question shown above them. */
export function listOfficeCategories(office: DepartmentCode): {
  label: string;
  categories: OfficeCategory[];
} {
  const forms = listOfficeForms(office);
  const [only] = forms;
  return {
    label:
      forms.length === 1 && only?.layout === "unified"
        ? (only.choiceLabel ?? CATEGORY_LABEL)
        : CATEGORY_LABEL,
    categories: forms.flatMap(categoriesOf),
  };
}

function categoriesOf(definition: FormDefinition): OfficeCategory[] {
  if (definition.layout === "standard") {
    return [
      {
        value: definition.key,
        label: definition.title,
        description: definition.description,
        isConfidential: definition.isConfidential ?? false,
        formKey: definition.key,
      },
    ];
  }
  return definition.options.map((option) => ({
    value: option.value,
    label: option.label,
    ...(option.description ? { description: option.description } : {}),
    isConfidential: option.isConfidential ?? definition.isConfidential ?? false,
    formKey: definition.key,
    choice: option.value,
  }));
}

/** Every form, for the portal's form titles. */
export function listAllForms(): readonly FormDefinition[] {
  return FORM_DEFINITIONS;
}

/**
 * The portal's category filter for these forms: one entry per form, or per option of a unified
 * form. The value is the `category` query parameter, `formKey` or `formKey:choice`.
 */
export function listCategoryFilters(
  forms: readonly FormDefinition[],
): { value: string; label: string }[] {
  return listFormCategories(forms).map((category) => ({
    value: categoryFilterValue(category),
    label: category.label,
  }));
}

/** Every category of these forms, in order. */
export function listFormCategories(forms: readonly FormDefinition[]): OfficeCategory[] {
  return forms.flatMap(categoriesOf);
}

/** A category's `category` query parameter on the submissions list. */
export function categoryFilterValue(category: { formKey: string; choice?: string }): string {
  return category.choice ? `${category.formKey}:${category.choice}` : category.formKey;
}
