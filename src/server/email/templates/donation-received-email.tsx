import { Text } from "react-email";

import { EmailLayout, textStyle } from "@/server/email/templates/email-layout";

interface DonationReceivedEmailProps {
  reference: string;
  donorName: string;
  /** Already formatted, for example "AED 500". */
  amount: string;
  purposeLabel: string;
}

/** Sent to the foundation's general email address when a donation is paid. */
export function DonationReceivedEmail({
  reference,
  donorName,
  amount,
  purposeLabel,
}: DonationReceivedEmailProps) {
  return (
    <EmailLayout preview={`New donation ${reference}: ${amount}`} heading="New online donation">
      <Text style={textStyle}>
        <strong>Reference:</strong> {reference}
        <br />
        <strong>Donor:</strong> {donorName}
        <br />
        <strong>Amount:</strong> {amount}
        <br />
        <strong>Towards:</strong> {purposeLabel}
      </Text>
      <Text style={textStyle}>The donation is listed under Donations in the portal.</Text>
    </EmailLayout>
  );
}
