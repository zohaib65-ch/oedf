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
  /** "Your meeting request was approved", or "A meeting has been scheduled" on an inquiry. */
  heading: string;
  /** The agreed date and time, already written out in Pakistan time. */
  when: string;
  meetingType: string;
}

/**
 * Tells the applicant their meeting is arranged (a meeting request approved, or an inquiry's meeting
 * scheduled), with the agreed date, time and type. Draft wording (open-questions F20).
 */
export function MeetingConfirmedEmail({
  applicantName,
  officeName,
  referenceNumber,
  heading,
  when,
  meetingType,
}: MeetingConfirmedEmailProps) {
  return (
    <EmailLayout preview={`${heading} (${referenceNumber}): ${when}.`} heading={heading}>
      <EmailGreeting name={applicantName} />
      <Text style={textStyle}>
        {officeName} has arranged a meeting about your submission ({referenceNumber}) as follows:
      </Text>
      <Text style={referenceStyle}>{when}</Text>
      <Text style={textStyle}>{meetingType} (Pakistan time).</Text>
      <Text style={textStyle}>
        If you cannot attend, reply to this email or contact us, quoting your reference number.
      </Text>
    </EmailLayout>
  );
}
