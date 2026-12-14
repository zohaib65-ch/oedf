"use client";

import { CheckboxField } from "@/components/forms/checkbox-field";
import { CheckboxListField } from "@/components/forms/checkbox-list-field";
import { DateField } from "@/components/forms/date-field";
import { RadioGroupField } from "@/components/forms/radio-group-field";
import { SelectField } from "@/components/forms/select-field";
import { TextField } from "@/components/forms/text-field";
import { TextareaField } from "@/components/forms/textarea-field";
import type { FieldDefinition } from "@/features/forms/form-definition";
import { fieldLabel } from "@/features/forms/form-labels";
import { ListChoiceField } from "@/features/forms/list-choice-field";
import { LocationField } from "@/features/forms/location-field";
import { SubmissionFileField } from "@/features/forms/submission-file-field";
import type { SubmissionControl } from "@/features/forms/submission-schema";
import type { ListOptions } from "@/lib/constants/lists";
import type { UploadLimits } from "@/lib/constants/uploads";

interface FormFieldInputProps {
  control: SubmissionControl;
  field: FieldDefinition;
  formKey: string;
  uploadLimits: UploadLimits;
  /** The active items of the lists managed in the portal, for list choices. */
  lists: ListOptions;
}

/** What a typed field shows until something is entered, unless the definition gives its own. */
const DEFAULT_PLACEHOLDERS = {
  text: "Type your answer",
  longText: "Type your answer",
  email: "name@example.com",
  phone: "03XX XXXXXXX",
  cnic: "XXXXX-XXXXXXX-X",
  number: "0",
} as const;

/** Draws one field of a form definition with the matching form control. */
export function FormFieldInput({
  control,
  field,
  formKey,
  uploadLimits,
  lists,
}: FormFieldInputProps) {
  const name = `answers.${field.key}` as const;
  // A required question is marked with an asterisk, explained at the top of the form.
  const label = field.isOptional ? fieldLabel(field) : `${field.label} *`;
  switch (field.type) {
    case "text":
      return (
        <TextField
          control={control}
          name={name}
          label={label}
          description={field.description}
          placeholder={field.placeholder ?? DEFAULT_PLACEHOLDERS.text}
          maxLength={field.maxLength}
        />
      );
    case "longText":
      return (
        <TextareaField
          control={control}
          name={name}
          label={label}
          description={field.description}
          placeholder={field.placeholder ?? DEFAULT_PLACEHOLDERS.longText}
          maxLength={field.maxLength}
        />
      );
    case "email":
      return (
        <TextField
          control={control}
          name={name}
          label={label}
          type="email"
          autoComplete="email"
          description={field.description}
          placeholder={field.placeholder ?? DEFAULT_PLACEHOLDERS.email}
        />
      );
    case "phone":
      return (
        <TextField
          control={control}
          name={name}
          label={label}
          type="tel"
          autoComplete="tel"
          inputMode="tel"
          description={
            field.description ??
            (field.isInternational
              ? "With the country code if outside Pakistan, for example +44 7911 123456."
              : "A Pakistani mobile number, for example 0300 1234567.")
          }
          placeholder={field.placeholder ?? DEFAULT_PLACEHOLDERS.phone}
        />
      );
    case "cnic":
      return (
        <TextField
          control={control}
          name={name}
          label={label}
          inputMode="numeric"
          description={field.description ?? "13 digits, with or without dashes."}
          placeholder={field.placeholder ?? DEFAULT_PLACEHOLDERS.cnic}
          maxLength={15}
        />
      );
    case "number":
      return (
        <TextField
          control={control}
          name={name}
          label={label}
          inputMode={field.isWhole ? "numeric" : "decimal"}
          description={field.description}
          placeholder={field.placeholder ?? DEFAULT_PLACEHOLDERS.number}
        />
      );
    case "date":
      return (
        <DateField control={control} name={name} label={label} description={field.description} />
      );
    case "singleChoice":
      return field.display === "select" ? (
        <SelectField
          control={control}
          name={name}
          label={label}
          options={field.options}
          placeholder="Choose an option"
          description={field.description}
        />
      ) : (
        <RadioGroupField
          control={control}
          name={name}
          legend={label}
          options={field.options}
          description={field.description}
        />
      );
    case "multipleChoice":
      return (
        <CheckboxListField
          control={control}
          name={name}
          legend={label}
          options={field.options}
          description={
            field.description ??
            (field.maxChoices ? `Choose up to ${String(field.maxChoices)}.` : undefined)
          }
          emptyText="There are no options to choose from."
        />
      );
    case "listChoice":
      return <ListChoiceField control={control} field={field} label={label} lists={lists} />;
    case "checkbox":
      return (
        <CheckboxField control={control} name={name}>
          {label}
        </CheckboxField>
      );
    case "file":
      return (
        <SubmissionFileField
          control={control}
          field={field}
          label={label}
          formKey={formKey}
          maxBytes={uploadLimits[field.sizeLimit ?? "form"]}
        />
      );
    case "location":
      return <LocationField control={control} field={field} label={label} />;
  }
}
