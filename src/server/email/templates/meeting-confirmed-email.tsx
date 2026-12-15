import { Text } from "react-email";

import {
  referenceStyle,
  EmailLayout,
  textStyle,
  EmailGreeting,
} from "@/server/email/templates/email-layout";

interface MeetingConfirmedEmailProps {
  applicantName: string;
  officeName: string;
  referenceNumber: string;
  /** The agreed date and time, already written out in Pakistan time. */
  when: string;
  meetingType: string;
}

/** Tells the applicant their meeting request was approved, with the agreed date, time and type. Draft wording (open-questions F20). */
export function MeetingConfirmedEmail({
  applicantName,
  officeName,
  referenceNumber,
  when,
  meetingType,
}: MeetingConfirmedEmailProps) {
  return (
    <EmailLayout
      preview={`Your meeting request ${referenceNumber} was approved: ${when}.`}
      heading="Your meeting request was approved"
    >
      <EmailGreeting name={applicantName} />
      <Text style={textStyle}>
        {officeName} has approved your meeting request ({referenceNumber}). The meeting is arranged
        as follows:
      </Text>
      <Text style={referenceStyle}>{when}</Text>
      <Text style={textStyle}>{meetingType} (Pakistan time).</Text>
      <Text style={textStyle}>
        If you cannot attend, reply to this email or contact us, quoting your reference number.
      </Text>
    </EmailLayout>
  );
}
