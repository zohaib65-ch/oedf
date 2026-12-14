"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { PencilIcon, PlusIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { CheckboxField } from "@/components/forms/checkbox-field";
import { SelectField } from "@/components/forms/select-field";
import { TextField } from "@/components/forms/text-field";
import { TextareaField } from "@/components/forms/textarea-field";
import { SaveButton } from "@/components/portal/save-button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { FieldGroup } from "@/components/ui/field";
import { applyApiErrors } from "@/lib/api/apply-api-errors";
import { apiPatch, apiPost } from "@/lib/api/client";
import type { ListKey } from "@/lib/constants/lists";
import { listItemFormSchema, type ListItemFormInput } from "@/lib/validations/list";

const KNOWN_FIELDS: ReadonlySet<string> = new Set([
  "name",
  "categoryId",
  "description",
  "eligibility",
  "duration",
  "isActive",
]);

interface ListItemDialogProps {
  list: ListKey;
  /** What one item is called: "course". */
  noun: string;
  /** The item being edited, or nothing to add one. */
  item?: Omit<ListItemFormInput, "list"> & { id: string };
  /** The categories to choose from, when the list's items belong to one. */
  categories?: readonly { value: string; label: string }[];
  /** The list's items also need a description, eligibility and duration (courses). */
  hasDetails: boolean;
}

/** Adds or edits one item of a list in a dialog. */
export function ListItemDialog({ list, noun, item, categories, hasDetails }: ListItemDialogProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [formError, setFormError] = useState<string | undefined>();
  const defaults: ListItemFormInput = item
    ? { ...item, list }
    : {
        list,
        name: "",
        categoryId: "",
        description: "",
        eligibility: "",
        duration: "",
        isActive: true,
      };
  const form = useForm<ListItemFormInput>({
    resolver: zodResolver(listItemFormSchema),
    defaultValues: defaults,
  });

  const handleSubmit = form.handleSubmit(async (values) => {
    setFormError(undefined);
    try {
      if (item) {
        await apiPatch(`/lists/${item.id}`, values);
        toast.success(`The ${noun} was saved.`);
      } else {
        await apiPost("/lists", values);
        toast.success(`The ${noun} was added.`);
      }
      setIsOpen(false);
      router.refresh();
    } catch (error: unknown) {
      setFormError(applyApiErrors(error, form.setError, KNOWN_FIELDS));
    }
  });

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        setIsOpen(open);
        if (open) {
          form.reset(defaults);
          setFormError(undefined);
        }
      }}
    >
      <DialogTrigger asChild>
        {item ? (
          <Button variant="outline" size="sm">
            <PencilIcon aria-hidden="true" />
            Edit<span className="sr-only"> “{item.name}”</span>
          </Button>
        ) : (
          <Button>
            <PlusIcon aria-hidden="true" />
            New {noun}
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{item ? `Edit ${noun}` : `New ${noun}`}</DialogTitle>
          <DialogDescription>
            Forms offer active items at once, in the order of this list. Items are never deleted:
            make one inactive to take it off the forms.
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(event) => void handleSubmit(event)}
          noValidate
          className="flex min-h-0 flex-1 flex-col gap-5"
        >
          <DialogBody className="space-y-5">
            {formError ? (
              <Alert variant="destructive" role="alert">
                <AlertDescription>{formError}</AlertDescription>
              </Alert>
            ) : null}
            <FieldGroup>
              <TextField
                control={form.control}
                name="name"
                label="Name"
                placeholder={`The ${noun}'s name`}
                maxLength={150}
              />
              {categories ? (
                <SelectField
                  control={form.control}
                  name="categoryId"
                  label="Category"
                  placeholder="Choose a category"
                  options={categories}
                />
              ) : null}
              <TextareaField
                control={form.control}
                name="description"
                label={hasDetails ? "Description" : "Description (optional)"}
                placeholder="A sentence or two shown with it on the form"
                rows={3}
                maxLength={1000}
              />
              {hasDetails ? (
                <>
                  <TextareaField
                    control={form.control}
                    name="eligibility"
                    label="Eligibility"
                    placeholder="For example: Matric or equivalent"
                    rows={2}
                    maxLength={1000}
                  />
                  <TextField
                    control={form.control}
                    name="duration"
                    label="Duration"
                    placeholder="For example: 3 months"
                    maxLength={1000}
                  />
                </>
              ) : null}
              <CheckboxField control={form.control} name="isActive">
                Active (offered on the forms)
              </CheckboxField>
            </FieldGroup>
          </DialogBody>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setIsOpen(false);
              }}
            >
              Cancel
            </Button>
            <SaveButton isPending={form.formState.isSubmitting}>Save {noun}</SaveButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
