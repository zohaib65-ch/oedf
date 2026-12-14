import type {
  Declaration,
  FieldDefinition,
  SubmissionFileFormat,
} from "@/features/forms/form-definition";

/** The value of the "Other" option in a choice field. */
export const OTHER_VALUE = "other";

/** The short required box that opens when "Other" is chosen in the given field. */
export function specifyOther(key: string, choiceField: string) {
  return {
    key,
    type: "text",
    label: "Please specify",
    showWhen: { field: choiceField, equals: OTHER_VALUE },
  } as const;
}

/*
 * What the Department 01 and 02 forms share (docs/open-questions.md, F24 to F27): the declaration,
 * the personal and contact fields, and the common choices and field shapes.
 */

export const APPLICATION_DECLARATION: Declaration = {
  text: "I confirm that the information and documents provided are true and correct to the best of my knowledge, and I consent to OEDF using them to process my application.",
  agreement: "I have read and agree to the above declaration.",
};

/** Several files per field, PDF, JPG, JPEG or PNG unless a field says otherwise. */
export const DOCUMENT_FILE = { type: "file", isMultiple: true } as const;
/** A CV or a plan: also Word documents. */
export const CV_FORMATS: readonly SubmissionFileFormat[] = [
  "pdf",
  "jpg",
  "jpeg",
  "png",
  "doc",
  "docx",
];
export const PASSING_YEAR = {
  type: "number",
  isWhole: true,
  min: 1950,
  placeholder: "YYYY",
} as const;
export const RUPEES = { type: "number", isWhole: true, min: 0, placeholder: "PKR" } as const;

const GENDER_OPTIONS = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
] as const;

export const MODE_OPTIONS = [
  { value: "online", label: "Online" },
  { value: "physical", label: "Physical" },
  { value: "both", label: "Both" },
] as const;

export const EMPLOYMENT_OPTIONS = [
  { value: "full-time", label: "Full-Time" },
  { value: "part-time", label: "Part-Time" },
] as const;

export const QUALIFICATION_OPTIONS = [
  { value: "matric", label: "Matric / O Level" },
  { value: "intermediate", label: "Intermediate / A Level" },
  { value: "bachelors", label: "Bachelor's" },
  { value: "masters", label: "Master's" },
  { value: "mphil", label: "MPhil" },
  { value: "phd", label: "PhD" },
  { value: OTHER_VALUE, label: "Other" },
] as const;

export interface PersonOptions {
  /** The father's name only, or "Father's / Guardian's Name" (students). */
  fatherLabel: string;
  cnicLabel: string;
  /** Date of birth and gender, asked unless this is false. */
  hasBirthDetails?: boolean;
}

/** Full name to District / City: the personal and contact fields of an individual applicant. */
export function personFields(
  prefix: string,
  { fatherLabel, cnicLabel, hasBirthDetails = true }: PersonOptions,
): FieldDefinition[] {
  return [
    { key: `${prefix}Name`, type: "text", label: "Full Name" },
    { key: `${prefix}FatherName`, type: "text", label: fatherLabel },
    { key: `${prefix}Cnic`, type: "cnic", label: cnicLabel },
    ...(hasBirthDetails
      ? ([
          { key: `${prefix}BirthDate`, type: "date", label: "Date of Birth", range: "past" },
          {
            key: `${prefix}Gender`,
            type: "singleChoice",
            label: "Gender",
            options: GENDER_OPTIONS,
          },
        ] as const)
      : []),
    { key: `${prefix}Mobile`, type: "phone", label: "Mobile Number" },
    { key: `${prefix}Whatsapp`, type: "phone", label: "WhatsApp Number" },
    { key: `${prefix}Email`, type: "email", label: "Email Address" },
    { key: `${prefix}Address`, type: "longText", label: "Residential Address" },
    { key: `${prefix}City`, type: "text", label: "District / City" },
  ];
}

/** The applicant fields `personFields` gives under this prefix. */
export function applicantOf(prefix: string) {
  return {
    name: `${prefix}Name`,
    email: `${prefix}Email`,
    phone: `${prefix}Mobile`,
    cnic: `${prefix}Cnic`,
  };
}
