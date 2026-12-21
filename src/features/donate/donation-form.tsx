"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LockIcon } from "lucide-react";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { ErrorSummary } from "@/components/forms/error-summary";
import { HoneypotField } from "@/components/forms/honeypot-field";
import { SelectField } from "@/components/forms/select-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { TextField } from "@/components/forms/text-field";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { applyApiErrors } from "@/lib/api/apply-api-errors";
import { apiPost } from "@/lib/api/client";
import { DONATION_PRESETS } from "@/lib/constants/donations";
import { DONATION_CURRENCIES } from "@/lib/constants/enums";
import { DONATION_PURPOSE_LABELS, toOptions } from "@/lib/constants/labels";
import { formatMoney } from "@/lib/format";
import {
  donationSchema,
  type DonationFormValues,
  type DonationInput,
  type DonationPrefill,
} from "@/lib/validations/donation";

const LABELS = {
  currency: "Currency",
  amount: "Amount",
  purpose: "Towards",
  name: "Name",
  email: "Email",
};
const KNOWN_FIELDS = new Set(Object.keys(LABELS));
const CURRENCY_OPTIONS = DONATION_CURRENCIES.map((value) => ({ value, label: value }));
const PURPOSE_OPTIONS = toOptions(DONATION_PURPOSE_LABELS);

/**
 * The donation form. It saves the donation, then sends the donor to the payment gateway's own
 * secure page to pay, so card details are never typed into this site.
 */
export function DonationForm({ prefill }: { prefill: DonationPrefill }) {
  const form = useForm<DonationFormValues, unknown, DonationInput>({
    // The error summary takes focus instead of the first invalid field, so a screen reader hears every problem.
    shouldFocusError: false,
    resolver: zodResolver(donationSchema),
    defaultValues: {
      currency: prefill.currency ?? DONATION_CURRENCIES[0],
      amount: prefill.amount ?? "",
      purpose: prefill.purpose ?? "GENERAL",
      name: "",
      email: "",
      faxNumber: "",
    },
  });
  const currency = useWatch({ control: form.control, name: "currency" });
  const amount = useWatch({ control: form.control, name: "amount" });
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [formError, setFormError] = useState<string | undefined>();
  const [focusKey, setFocusKey] = useState(0);

  const handleSubmit = form.handleSubmit(
    async (values) => {
      setFormError(undefined);
      try {
        const { paymentUrl } = await apiPost<{ reference: string; paymentUrl: string }>(
          "/donations",
          values,
        );
        setIsRedirecting(true);
        window.location.assign(paymentUrl);
      } catch (error: unknown) {
        setFormError(applyApiErrors(error, form.setError, KNOWN_FIELDS));
        setFocusKey((key) => key + 1);
      }
    },
    () => {
      setFocusKey((key) => key + 1);
    },
  );

  const presets = DONATION_PRESETS[currency];

  return (
    <form onSubmit={(event) => void handleSubmit(event)} noValidate className="relative space-y-6">
      <ErrorSummary errors={form.formState.errors} labels={LABELS} focusKey={focusKey} />
      {formError ? (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{formError}</AlertDescription>
        </Alert>
      ) : null}
      <FieldGroup>
        <SelectField
          control={form.control}
          name="currency"
          label="Currency"
          placeholder="Choose a currency"
          options={CURRENCY_OPTIONS}
        />
        <div className="space-y-3">
          <p id="donation-presets" className="text-sm font-medium text-foreground">
            Choose an amount
          </p>
          <div
            role="group"
            aria-labelledby="donation-presets"
            className="grid grid-cols-2 gap-3 sm:grid-cols-4"
          >
            {presets.map((preset) => {
              const isChosen = String(amount) === String(preset);
              return (
                <Button
                  key={preset}
                  type="button"
                  variant={isChosen ? "default" : "outline"}
                  aria-pressed={isChosen}
                  className="h-11 font-semibold"
                  onClick={() => {
                    form.setValue("amount", String(preset), { shouldValidate: true });
                  }}
                >
                  {formatMoney(preset, currency)}
                </Button>
              );
            })}
          </div>
        </div>
        <TextField
          control={form.control}
          name="amount"
          label={`Or enter an amount (${currency})`}
          placeholder="For example 300"
          inputMode="numeric"
        />
        <SelectField
          control={form.control}
          name="purpose"
          label="Towards"
          placeholder="Choose what your donation supports"
          options={PURPOSE_OPTIONS}
        />
        <TextField
          control={form.control}
          name="name"
          label="Name"
          placeholder="Your full name"
          autoComplete="name"
        />
        <TextField
          control={form.control}
          name="email"
          label="Email"
          description="Your receipt is sent to this address."
          placeholder="you@example.com"
          type="email"
          autoComplete="email"
        />
      </FieldGroup>
      <HoneypotField register={form.register} />
      <SubmitButton isSubmitting={form.formState.isSubmitting || isRedirecting}>
        Continue to secure payment
      </SubmitButton>
      <p className="flex items-start gap-2 text-sm text-muted-foreground">
        <LockIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        You pay on Network International&apos;s secure payment page. Your card details never reach
        this website.
      </p>
    </form>
  );
}
