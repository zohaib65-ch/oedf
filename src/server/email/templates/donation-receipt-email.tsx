import { Text } from "react-email";

import {
  EmailGreeting,
  EmailLayout,
  referenceStyle,
  textStyle,
} from "@/server/email/templates/email-layout";

interface DonationReceiptEmailProps {
  donorName: string;
  reference: string;
  /** Already formatted, for example "AED 500". */
  amount: string;
  purposeLabel: string;
  paidOn: string;
}

/** The donor's thank-you and receipt, sent once the gateway confirms the payment. Draft wording (open-questions G5). */
export function DonationReceiptEmail({
  donorName,
  reference,
  amount,
  purposeLabel,
  paidOn,
}: DonationReceiptEmailProps) {
  return (
    <EmailLayout
      preview={`Thank you for your donation of ${amount}. Reference ${reference}.`}
      heading="Thank you for your donation"
    >
      <EmailGreeting name={donorName} />
      <Text style={textStyle}>
        We have received your donation of <strong>{amount}</strong> towards {purposeLabel} on{" "}
        {paidOn}. Your donation reference is:
      </Text>
      <Text style={referenceStyle}>{reference}</Text>
      <Text style={textStyle}>
        Please keep this email as your receipt, and quote the reference if you contact us about your
        donation.
      </Text>
    </EmailLayout>
  );
}
