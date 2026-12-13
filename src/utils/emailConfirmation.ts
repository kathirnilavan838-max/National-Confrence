import { getTrackById } from '../data/conferenceData';
import { RegistrationRecord } from '../types/conference';

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function buildConfirmationEmailText(record: RegistrationRecord): string {
  const lines = [
    `Dear ${record.fullName},`,
    '',
    'Your registration for National Conference 2027 (March 18–20, 2027 at the National Convention Center) is confirmed.',
    '',
    'REGISTRATION DETAILS',
    '--------------------',
    `Registration Code : ${record.registrationCode}`,
    `Delegate Name     : ${record.fullName}`,
    `Email             : ${record.email}`,
    `Phone             : ${record.phone}`,
    `Organization      : ${record.organization}`,
    `Role              : ${record.jobTitle}`,
  ];

  if (record.paperSubmission) {
    const paperTrack = getTrackById(record.paperSubmission.trackId);
    lines.push(
      '',
      'PAPER PRESENTATION SUBMISSION',
      '-----------------------------',
      `Paper Title       : ${record.paperSubmission.paperTitle}`,
      `Submission Track  : ${paperTrack.name}`,
      `Uploaded File     : ${record.paperSubmission.fileName} (${formatFileSize(record.paperSubmission.fileSizeBytes)})`
    );
  }

  lines.push(
    '',
    'Please retain this confirmation code for express badge pickup starting March 18 at 08:00.',
    '',
    'Warm regards,',
    'National Conference 2027 Secretariat',
    'secretariat@nationalconference.org'
  );

  return lines.join('\n');
}

export function buildMailtoHref(record: RegistrationRecord): string {
  const subject = encodeURIComponent(
    record.emailConfirmation.subject ||
      `National Conference 2027 Registration Confirmation (${record.registrationCode})`
  );
  const body = encodeURIComponent(buildConfirmationEmailText(record));
  return `mailto:${encodeURIComponent(record.email)}?subject=${subject}&body=${body}`;
}

export function downloadEmlDraft(record: RegistrationRecord): void {
  const subject =
    record.emailConfirmation.subject ||
    `National Conference 2027 Registration Confirmation (${record.registrationCode})`;
  const body = buildConfirmationEmailText(record);
  const headers = [
    `From: National Conference 2027 <secretariat@nationalconference.org>`,
    `To: ${record.fullName} <${record.email}>`,
    `Subject: ${subject}`,
    `Date: ${new Date().toUTCString()}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    '',
    body,
  ];

  const blob = new Blob([headers.join('\r\n')], {
    type: 'message/rfc822;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${record.registrationCode}-confirmation.eml`;
  link.click();
  URL.revokeObjectURL(url);
}
