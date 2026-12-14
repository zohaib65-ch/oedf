import { Text } from "react-email";

import { absoluteUrl } from "@/lib/seo";
import {
  EmailButton,
  EmailLayout,
  referenceStyle,
  textStyle,
} from "@/server/email/templates/email-layout";

interface NewSubmissionEmailProps {
  officeName: string;
  /** Null for a confidential submission: its email does not even say which form it was. */
  formTitle: string | null;
  referenceNumber: string;
  submissionId: string;
}

/**
 * Tells an office that a form arrived. It names the form and reference only: the answers, which
 * may hold CNIC numbers or health details, stay in the portal. A confidential one is named only as
 * a new submission.
 */
export function NewSubmissionEmail({
  officeName,
  formTitle,
  referenceNumber,
  submissionId,
}: NewSubmissionEmailProps) {
  const what = formTitle ? `New ${formTitle}` : "New confidential submission";
  return (
    <EmailLayout
      preview={`${what} for ${officeName}: ${referenceNumber}`}
      heading={`New submission for ${officeName}`}
    >
      <Text style={textStyle}>
        {formTitle
          ? `A new ${formTitle} has arrived.`
          : "A new confidential submission has arrived."}{" "}
        Its reference number is:
      </Text>
      <Text style={referenceStyle}>{referenceNumber}</Text>
      <EmailButton href={absoluteUrl(`/portal/submissions/${submissionId}`)}>
        Open it in the portal
      </EmailButton>
      <Text style={textStyle}>The answers and files are in the portal only.</Text>
    </EmailLayout>
  );
}
