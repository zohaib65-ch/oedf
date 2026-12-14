"use client";

import { Controller } from "react-hook-form";

import { CheckboxListField } from "@/components/forms/checkbox-list-field";
import { fieldErrorMessage } from "@/components/forms/field-error-message";
import { fieldId } from "@/components/forms/field-ids";
import { SelectField } from "@/components/forms/select-field";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import type { FieldDefinition } from "@/features/forms/form-definition";
import type { SubmissionControl } from "@/features/forms/submission-schema";
import { LIST_DEFINITIONS, type ListOption, type ListOptions } from "@/lib/constants/lists";

const EMPTY_TEXT = "There are no options to choose from yet.";

interface ListChoiceFieldProps {
  control: SubmissionControl;
  field: Extract<FieldDefinition, { type: "listChoice" }>;
  label: string;
  lists: ListOptions;
}

/** The items of one category, in list order: every item when the list has no categories. */
function groupByCategory(items: readonly ListOption[], categories: readonly ListOption[] | null) {
  if (!categories) {
    return [{ id: "", name: "", items }];
  }
  return categories
    .map((category) => ({
      id: category.id,
      name: category.name,
      items: items.filter((item) => item.categoryId === category.id),
    }))
    .filter((group) => group.items.length > 0);
}

/**
 * Choices from a list managed in the portal. One choice is a drop-down; several are checkboxes,
 * grouped by category with each item's description, eligibility and duration when the list has them.
 */
export function ListChoiceField({ control, field, label, lists }: ListChoiceFieldProps) {
  const name = `answers.${field.key}` as const;
  const definition = LIST_DEFINITIONS[field.list];
  const items = lists[field.list];
  const description =
    field.description ??
    (field.maxChoices ? `Choose up to ${String(field.maxChoices)}.` : undefined);

  if (!field.isMultiple) {
    return (
      <SelectField
        control={control}
        name={name}
        label={label}
        options={items.map((item) => ({ value: item.id, label: item.name }))}
        placeholder="Choose an option"
        description={description}
      />
    );
  }
  if (!definition.categoryList && !definition.hasDetails) {
    return (
      <CheckboxListField
        control={control}
        name={name}
        legend={label}
        options={items.map((item) => ({ value: item.id, label: item.name }))}
        description={description}
        emptyText={EMPTY_TEXT}
      />
    );
  }

  const groups = groupByCategory(
    items,
    definition.categoryList ? lists[definition.categoryList] : null,
  );
  return (
    <Controller
      control={control}
      name={name}
      render={({ field: input, fieldState }) => {
        const chosen = new Set(Array.isArray(input.value) ? input.value.map(String) : []);
        const toggle = (id: string, isChecked: boolean) => {
          const next = new Set(chosen);
          if (isChecked) {
            next.add(id);
          } else {
            next.delete(id);
          }
          input.onChange([...next]);
        };
        return (
          <FieldSet data-invalid={fieldState.invalid}>
            <FieldLegend variant="label">{label}</FieldLegend>
            {description ? <FieldDescription>{description}</FieldDescription> : null}
            {groups.length === 0 ? (
              <p className="text-sm text-muted-foreground">{EMPTY_TEXT}</p>
            ) : (
              groups.map((group) => (
                <div key={group.id || "all"} className="space-y-3">
                  {group.name ? (
                    <p className="text-sm font-bold tracking-widest text-gold-text uppercase">
                      {group.name}
                    </p>
                  ) : null}
                  <div className="grid gap-3 md:grid-cols-2">
                    {group.items.map((item) => {
                      const id = `${fieldId(name)}-${item.id}`;
                      return (
                        <Field
                          key={item.id}
                          orientation="horizontal"
                          className="rounded-lg border border-border p-4"
                        >
                          <Checkbox
                            id={id}
                            checked={chosen.has(item.id)}
                            onCheckedChange={(checked) => {
                              toggle(item.id, checked === true);
                            }}
                            onBlur={input.onBlur}
                          />
                          <FieldContent>
                            <FieldLabel htmlFor={id}>{item.name}</FieldLabel>
                            {item.description ? (
                              <FieldDescription>{item.description}</FieldDescription>
                            ) : null}
                            {item.eligibility ? (
                              <FieldDescription>Eligibility: {item.eligibility}</FieldDescription>
                            ) : null}
                            {item.duration ? (
                              <FieldDescription>Duration: {item.duration}</FieldDescription>
                            ) : null}
                          </FieldContent>
                        </Field>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
            {fieldState.invalid ? (
              <FieldError>{fieldErrorMessage(fieldState.error)}</FieldError>
            ) : null}
          </FieldSet>
        );
      }}
    />
  );
}
