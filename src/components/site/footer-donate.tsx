import { HandHeartIcon } from "lucide-react";

import { ctaButtonVariants } from "@/components/shared/cta-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { MAX_DONATION_AMOUNT, MIN_DONATION_AMOUNT } from "@/lib/constants/donations";
import { DONATION_CURRENCIES } from "@/lib/constants/enums";
import { DONATE_PATH } from "@/lib/constants/site";

/**
 * The footer's quick donation form. It only picks the currency and amount and opens the donate page
 * with them filled in (`/donate?currency=…&amount=…`), where the donor finishes and pays. Being a
 * plain GET form, it works before any script loads.
 */
export function FooterDonate() {
  return (
    <div className="mb-16 flex flex-col gap-8 rounded-lg border border-t-4 border-sidebar-border border-t-gold p-8 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex max-w-xl gap-4">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-gold/10 text-gold">
          <HandHeartIcon className="size-6" aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-xl font-extrabold tracking-tight text-white">Support our work</h2>
          <p className="mt-2 text-sm leading-relaxed">
            Your donation funds scholarships, skills training and research for young people across
            Pakistan.
          </p>
        </div>
      </div>
      <form
        action={DONATE_PATH}
        method="get"
        aria-label="Quick donation"
        className="flex flex-col gap-4 sm:flex-row sm:items-end"
      >
        <div className="relative flex flex-col gap-2">
          <Label htmlFor="footer-donation-currency" className="text-white">
            Currency
          </Label>
          <Select name="currency" defaultValue={DONATION_CURRENCIES[0]}>
            <SelectTrigger id="footer-donation-currency" className="h-11 w-full sm:w-28">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {DONATION_CURRENCIES.map((currency) => (
                <SelectItem key={currency} value={currency}>
                  {currency}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="relative flex flex-col gap-2">
          <Label htmlFor="footer-donation-amount" className="text-white">
            Amount
          </Label>
          <Input
            id="footer-donation-amount"
            name="amount"
            type="number"
            inputMode="numeric"
            min={MIN_DONATION_AMOUNT}
            max={MAX_DONATION_AMOUNT}
            step={1}
            placeholder="For example 250"
            className="h-11 sm:w-44"
          />
        </div>
        <Button type="submit" className={ctaButtonVariants({ variant: "gold", size: "md" })}>
          Donate
        </Button>
      </form>
    </div>
  );
}
