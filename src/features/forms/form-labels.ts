import type { FieldDefinition, FormDefinition } from "@/features/forms/form-definition";
import { formatDay } from "@/lib/format";

/** The question as shown: "(optional)" marks one that may be left out. */
export function fieldLabel(field: FieldDefinition): string {
  return field.isOptional ? `${field.label} (optional)` : field.label;
}

/** The label of a unified form's option, or the stored value if the option no longer exists. */
export function choiceLabel(definition: FormDefinition, value: string): string {
  if (definition.layout !== "unified") {
    return value;
  }
  return definition.options.find((option) => option.value === value)?.label ?? value;
}

function optionLabel(field: FieldDefinition, value: unknown): string {
  const text = typeof value === "string" ? value : "";
  if (field.type !== "singleChoice" && field.type !== "multipleChoice") {
    return text;
  }
  return field.options.find((option) => option.value === text)?.label ?? text;
}

function fileNames(value: unknown): string {
  const files: readonly unknown[] = Array.isArray(value) ? value : [value];
  return files
    .map((file) =>
      typeof file === "object" && file !== null && "originalName" in file
        ? String(file.originalName)
        : "",
    )
    .filter(Boolean)
    .join(", ");
}

/** A link that opens a GPS position in Google Maps. */
export function googleMapsUrl(location: { latitude: number; longitude: number }): string {
  return `https://www.google.com/maps?q=${String(location.latitude)},${String(location.longitude)}`;
}

function describeLocation(value: unknown): string {
  if (typeof value !== "object" || value === null || !("latitude" in value)) {
    return "";
  }
  const { latitude, longitude, accuracyMeters } = value as {
    latitude: number;
    longitude: number;
    accuracyMeters: number;
  };
  return `${latitude.toFixed(5)}, ${longitude.toFixed(5)} (within ${String(Math.round(accuracyMeters))} m)`;
}

/** An answer as words: option labels instead of values, Yes or No, file names, a readable date. */
export function describeAnswer(field: FieldDefinition, value: unknown): string {
  if (value === undefined || value === null || value === "") {
    return "";
  }
  switch (field.type) {
    case "singleChoice":
      return optionLabel(field, value);
    case "multipleChoice":
      return Array.isArray(value) ? value.map((item) => optionLabel(field, item)).join(", ") : "";
    case "listChoice":
      // Saved as the chosen items' names.
      return Array.isArray(value)
        ? value.map(String).join(", ")
        : typeof value === "string"
          ? value
          : "";
    case "checkbox":
      return value === true ? "Yes" : "No";
    case "date":
      return typeof value === "string" ? formatDay(value) : "";
    case "file":
      return fileNames(value);
    case "location":
      return describeLocation(value);
    default:
      return typeof value === "string" || typeof value === "number" ? String(value) : "";
  }
}

/** File types in words for a hint or message, for example "PDF, JPG or PNG" (JPEG counts as JPG). */
export function formatsLabel(formats: readonly string[]): string {
  const names = [
    ...new Set(formats.map((format) => (format === "jpeg" ? "JPG" : format.toUpperCase()))),
  ];
  if (names.length <= 1) {
    return names[0] ?? "";
  }
  return `${names.slice(0, -1).join(", ")} or ${names.at(-1) ?? ""}`;
}
