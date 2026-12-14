"use client";

import { useId } from "react";

import { Badge } from "@/components/ui/badge";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FieldTitle,
} from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

interface ChoiceCardOption {
  value: string;
  label: string;
  description?: string;
  tag?: string;
}

interface ChoiceCardsProps {
  legend: string;
  options: readonly ChoiceCardOption[];
  /** The chosen option's value, or "" for none. */
  value: string;
  onValueChange: (value: string) => void;
}

/** One selectable card per option, for a choice that leads the page and is not a form answer. */
export function ChoiceCards({ legend, options, value, onValueChange }: ChoiceCardsProps) {
  const baseId = useId();
  return (
    <FieldSet>
      <FieldLegend className="text-xl font-extrabold text-foreground">{legend}</FieldLegend>
      <RadioGroup
        value={value}
        onValueChange={onValueChange}
        className="grid gap-3 md:grid-cols-2 lg:grid-cols-3"
      >
        {options.map((option) => {
          const id = `${baseId}-${option.value}`;
          return (
            <FieldLabel key={option.value} htmlFor={id} className="bg-white">
              <Field orientation="horizontal" className="h-full items-start p-4!">
                <FieldContent>
                  <FieldTitle className="text-base font-semibold">{option.label}</FieldTitle>
                  {option.description ? (
                    <FieldDescription>{option.description}</FieldDescription>
                  ) : null}
                  {option.tag ? (
                    <Badge variant="outline" className="mt-1">
                      {option.tag}
                    </Badge>
                  ) : null}
                </FieldContent>
                <RadioGroupItem id={id} value={option.value} />
              </Field>
            </FieldLabel>
          );
        })}
      </RadioGroup>
    </FieldSet>
  );
}
