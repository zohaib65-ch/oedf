"use client";

import { ExternalLinkIcon, Loader2Icon, MapPinIcon, Trash2Icon } from "lucide-react";
import { useState } from "react";
import { Controller } from "react-hook-form";

import { fieldErrorMessage } from "@/components/forms/field-error-message";
import { describedBy, fieldId } from "@/components/forms/field-ids";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import type { LocationFieldDefinition } from "@/features/forms/form-definition";
import { describeAnswer, googleMapsUrl } from "@/features/forms/form-labels";
import type { SubmissionControl } from "@/features/forms/submission-schema";
import type { LocationValue } from "@/lib/validations/common";

interface LocationFieldProps {
  control: SubmissionControl;
  field: LocationFieldDefinition;
  /** The question, with "(optional)" when it may be left out. */
  label: string;
}

/** How long to wait for a position before giving up. */
const POSITION_TIMEOUT_MS = 20_000;

const POSITION_ERRORS: Record<number, string> = {
  1: "Location access was blocked. Allow it for this site in your browser settings, then try again.",
  2: "Your position could not be found. Move to an open area or turn on location services, then try again.",
  3: "Finding your position took too long. Please try again.",
};

function isLocation(value: unknown): value is LocationValue {
  return typeof value === "object" && value !== null && "latitude" in value;
}

/**
 * Shares the device's GPS position once the applicant presses the button (browsers ask first). The
 * saved position links to Google Maps so the applicant, and later staff, can check it.
 */
export function LocationField({ control, field: definition, label }: LocationFieldProps) {
  const [isLocating, setIsLocating] = useState(false);
  const [positionError, setPositionError] = useState<string | undefined>();
  const name = `answers.${definition.key}` as const;
  const hint =
    definition.description ??
    "Press the button where the place is. Your browser asks before it shares your position.";

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const location = isLocation(field.value) ? field.value : null;
        const errorMessage =
          positionError ?? (fieldState.invalid ? fieldErrorMessage(fieldState.error) : undefined);

        const locate = () => {
          if (!("geolocation" in navigator)) {
            setPositionError("This browser cannot share a location. Try another browser or phone.");
            return;
          }
          setPositionError(undefined);
          setIsLocating(true);
          navigator.geolocation.getCurrentPosition(
            (position) => {
              setIsLocating(false);
              field.onChange({
                latitude: position.coords.latitude,
                longitude: position.coords.longitude,
                accuracyMeters: position.coords.accuracy,
              } satisfies LocationValue);
            },
            (error) => {
              setIsLocating(false);
              setPositionError(POSITION_ERRORS[error.code] ?? POSITION_ERRORS[2]);
            },
            { enableHighAccuracy: true, timeout: POSITION_TIMEOUT_MS, maximumAge: 0 },
          );
        };

        return (
          <Field data-invalid={Boolean(errorMessage)}>
            <FieldLabel htmlFor={fieldId(name)}>{label}</FieldLabel>
            {location ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-input bg-white px-3 py-2.5 text-sm">
                <span className="flex items-center gap-2">
                  <MapPinIcon className="size-4 shrink-0 text-gold-text" aria-hidden="true" />
                  {describeAnswer(definition, location)}
                </span>
                <span className="flex flex-wrap items-center gap-2">
                  <a
                    href={googleMapsUrl(location)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-navy underline underline-offset-2"
                  >
                    Open in Google Maps
                    <ExternalLinkIcon className="size-3.5" aria-hidden="true" />
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      field.onChange(null);
                    }}
                  >
                    <Trash2Icon aria-hidden="true" />
                    Remove<span className="sr-only"> location</span>
                  </Button>
                </span>
              </div>
            ) : (
              <Button
                id={fieldId(name)}
                ref={field.ref}
                type="button"
                variant="outline"
                className="w-fit"
                disabled={isLocating}
                aria-invalid={Boolean(errorMessage)}
                aria-describedby={describedBy(name, {
                  hasDescription: true,
                  hasError: Boolean(errorMessage),
                })}
                onClick={locate}
              >
                {isLocating ? (
                  <Loader2Icon className="animate-spin" aria-hidden="true" />
                ) : (
                  <MapPinIcon aria-hidden="true" />
                )}
                {isLocating ? "Finding your location…" : "Use my current location"}
              </Button>
            )}
            <FieldDescription id={`${fieldId(name)}-description`}>{hint}</FieldDescription>
            {errorMessage ? (
              <FieldError id={`${fieldId(name)}-error`} role="alert">
                {errorMessage}
              </FieldError>
            ) : null}
          </Field>
        );
      }}
    />
  );
}
