"use client";

import { Controller, type Control, type FieldValues, type Path } from "react-hook-form";

import { fieldErrorMessage } from "@/components/forms/field-error-message";
import { fieldId } from "@/components/forms/field-ids";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

interface RadioGroupFieldProps<T extends FieldValues> {
  control: Control<T>;
  name: Path<T>;
  legend: string;
  options: readonly { value: string; label: string; description?: string }[];
  description?: string;
}

/**
 * One choice from a short list, as radio buttons. The value is the chosen
 * option's value, or "". The first button carries the field's id, so the error summary can move
 * focus to the group.
 */
export function RadioGroupField<T extends FieldValues>({
  control,
  name,
  legend,
  options,
  description,
}: RadioGroupFieldProps<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <FieldSet data-invalid={fieldState.invalid}>
          <FieldLegend variant="label">{legend}</FieldLegend>
          {description ? <FieldDescription>{description}</FieldDescription> : null}
          <RadioGroup
            name={field.name}
            value={typeof field.value === "string" ? field.value : ""}
            onValueChange={field.onChange}
            aria-invalid={fieldState.invalid}
            className="gap-3"
          >
            {options.map((option, index) => {
              const id = index === 0 ? fieldId(name) : `${fieldId(name)}-${option.value}`;
              return (
                <Field key={option.value} orientation="horizontal">
                  <RadioGroupItem
                    id={id}
                    value={option.value}
                    ref={index === 0 ? field.ref : undefined}
                    onBlur={field.onBlur}
                    aria-invalid={fieldState.invalid}
                  />
                  <FieldContent>
                    <FieldLabel htmlFor={id} className="font-normal">
                      {option.label}
                    </FieldLabel>
                    {option.description ? (
                      <FieldDescription>{option.description}</FieldDescription>
                    ) : null}
                  </FieldContent>
                </Field>
              );
            })}
          </RadioGroup>
          {fieldState.invalid ? (
            <FieldError id={`${fieldId(name)}-error`}>
              {fieldErrorMessage(fieldState.error)}
            </FieldError>
          ) : null}
        </FieldSet>
      )}
    />
  );
}
