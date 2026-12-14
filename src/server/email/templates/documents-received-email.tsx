import { Text } from "react-email";

import { absoluteUrl } from "@/lib/seo";
import {
  EmailButton,
  EmailLayout,
  referenceStyle,
  textStyle,
} from "@/server/email/templates/email-layout";

interface DocumentsReceivedEmailProps {
  officeName: string;
  referenceNumber: string;
  submissionId: string;
}

/**
 * Tells an office that an applicant sent the documents it asked for, and that the submission is
 * back Under Review. It names the reference only, so it suits confidential submissions too.
 */
export function DocumentsReceivedEmail({
  officeName,
  referenceNumber,
  submissionId,
}: DocumentsReceivedEmailProps) {
  return (
    <EmailLayout
      preview={`Requested documents received for ${referenceNumber}`}
      heading={`Requested documents received for ${officeName}`}
    >
      <Text style={textStyle}>
        The applicant has uploaded the documents you asked for, and the submission is back under
        review. Its reference number is:
      </Text>
      <Text style={referenceStyle}>{referenceNumber}</Text>
      <EmailButton href={absoluteUrl(`/portal/submissions/${submissionId}`)}>
        Open it in the portal
      </EmailButton>
      <Text style={textStyle}>The files are in the portal only.</Text>
    </EmailLayout>
  );
}
