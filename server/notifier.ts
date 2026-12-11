import nodemailer from 'nodemailer';
import type { SubmissionPdfPayload } from './pdfBuilder.ts';

export type ChannelStatus = 'sent' | 'not_configured' | 'failed';

export interface NotificationChannelResult {
  channel: 'email';
  target: string;
  status: ChannelStatus;
}

export interface NotificationDispatchReport {
  channels: NotificationChannelResult[];
  deliveredCount: number;
}

const DEFAULT_NOTIFY_EMAIL = 'support@payzenusca.com';

function escapeHtml(value: string): string {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function stripHeaderNewlines(value: string): string {
  return String(value || '').replace(/[\r\n]+/g, ' ').trim();
}

function sanitizeDisplayName(value: string): string {
  return stripHeaderNewlines(value)
    .replace(/[<>"]/g, '')
    .slice(0, 100)
    .trim();
}

function extractEmailAddress(raw: string): string {
  const cleaned = stripHeaderNewlines(raw);
  const angleMatch = cleaned.match(/<([^<>@\s]+@[^<>@\s]+)>/);
  if (angleMatch?.[1]) {
    return angleMatch[1].trim();
  }
  return cleaned;
}

function parseSmtpPort(rawPort: string | undefined): number {
  const parsed = Number(rawPort || '587');
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
    return 587;
  }
  return parsed;
}

function buildSummaryLines(payload: SubmissionPdfPayload): {
  subject: string;
  text: string;
  htmlRows: [string, string][];
} {
  if (payload.kind === 'quote') {
    const subject = stripHeaderNewlines(
      `[PayZen Quote ${payload.referenceId}] ${payload.businessName} - ${payload.primaryInterest}`
    );
    const htmlRows: [string, string][] = [
      ['Reference ID', payload.referenceId],
      ['Submitted At', payload.submittedAt],
      ['Full Name', payload.fullName],
      ['Business Name', payload.businessName],
      ['Email', payload.email],
      ['Phone', payload.phone],
      ['Business Type', payload.businessType],
      ['Monthly Volume', payload.monthlyVolume],
      ['Primary Interest', payload.primaryInterest],
      ['Notes', payload.notes || 'None'],
      ['Attached Files', `${payload.attachments.length} file(s) + Complete PDF Packet`],
    ];
    const text = [
      `NEW PayZen QUOTE REQUEST (${payload.referenceId})`,
      `Name: ${payload.fullName}`,
      `Business: ${payload.businessName}`,
      `Email: ${payload.email}`,
      `Phone: ${payload.phone}`,
      `Type: ${payload.businessType}`,
      `Monthly Volume: ${payload.monthlyVolume}`,
      `Interest: ${payload.primaryInterest}`,
      payload.notes ? `Notes: ${payload.notes}` : null,
      `Documents: ${payload.attachments.length} attached (PDF packet generated)`,
    ]
      .filter(Boolean)
      .join('\n');
    return { subject, text, htmlRows };
  }

  const regionLabel = payload.region === 'ca' ? 'Canada' : 'United States';
  const subject = stripHeaderNewlines(
    `[PayZen ${regionLabel} Application ${payload.referenceId}] ${payload.legalBusinessName}`
  );
  const htmlRows: [string, string][] = [
    ['Reference ID', payload.referenceId],
    ['Submitted At', payload.submittedAt],
    ['Country', regionLabel],
    ['Legal Business Name', payload.legalBusinessName],
    ['DBA / Trade Name', payload.dbaName || 'Same as Legal Name'],
    ['Business Structure', payload.businessStructure],
    ['Owner Full Name', payload.ownerFullName],
    ['Email', payload.email],
    ['Phone', payload.phone],
    [payload.region === 'ca' ? 'Province / Territory' : 'State', payload.stateOrProvince],
    ...(payload.region === 'ca'
      ? ([['HST / GST Number', payload.hstGstNumber || 'Not provided at intake']] as [string, string][])
      : []),
    ['Monthly Volume', payload.monthlyVolume],
    ['Preferred Hardware', payload.preferredHardware],
    ['Attached Documents', `${payload.attachments.length} file(s) merged into PDF Packet`],
  ];
  const text = [
    `NEW PayZen ${regionLabel.toUpperCase()} MERCHANT APPLICATION (${payload.referenceId})`,
    `Legal Business: ${payload.legalBusinessName}`,
    `Owner: ${payload.ownerFullName}`,
    `Email: ${payload.email}`,
    `Phone: ${payload.phone}`,
    `Location: ${payload.stateOrProvince}, ${regionLabel}`,
    `Monthly Volume: ${payload.monthlyVolume}`,
    `Hardware: ${payload.preferredHardware}`,
    payload.region === 'ca' && payload.hstGstNumber ? `HST/GST: ${payload.hstGstNumber}` : null,
    `Attached Docs: ${payload.attachments.length} file(s) included in PDF packet`,
  ]
    .filter(Boolean)
    .join('\n');

  return { subject, text, htmlRows };
}

export async function dispatchNotifications(
  payload: SubmissionPdfPayload,
  pdfBytes: Uint8Array,
  pdfFilename: string
): Promise<NotificationDispatchReport> {
  const channels: NotificationChannelResult[] = [];
  const { subject, text, htmlRows } = buildSummaryLines(payload);

  const notifyEmail = stripHeaderNewlines(process.env.NOTIFY_EMAIL || DEFAULT_NOTIFY_EMAIL);
  const smtpHost = process.env.SMTP_HOST?.trim();
  const smtpPort = parseSmtpPort(process.env.SMTP_PORT);
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  const smtpSenderAddress = extractEmailAddress(process.env.SMTP_FROM || smtpUser || notifyEmail);
  const customerName =
    sanitizeDisplayName(payload.kind === 'quote' ? payload.fullName : payload.ownerFullName) ||
    'PayZen Customer';
  const customerEmail = extractEmailAddress(payload.email);

  if (smtpHost && smtpUser && smtpPass) {
    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: { user: smtpUser, pass: smtpPass },
      });

      const tableRowsHtml = htmlRows
        .map(
          ([k, v]) =>
            `<tr><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;font-weight:600;color:#475569;width:180px;">${escapeHtml(k)}</td><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#0f172a;">${escapeHtml(v)}</td></tr>`
        )
        .join('');

      const htmlBody = `
        <div style="font-family:Arial,sans-serif;max-width:640px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
          <div style="background:#081122;color:#ffffff;padding:20px 24px;">
            <div style="font-size:18px;font-weight:700;letter-spacing:0.5px;">PayZen Merchant Notification</div>
            <div style="font-size:12px;color:#93c5fd;margin-top:4px;">${escapeHtml(subject)}</div>
          </div>
          <div style="padding:20px 24px;">
            <p style="margin:0 0 14px;color:#334155;font-size:14px;">
              A new submission has been received. The complete PDF summary packet (with all uploaded documents merged/embedded) is attached.
            </p>
            <table style="width:100%;border-collapse:collapse;font-size:13px;">${tableRowsHtml}</table>
          </div>
        </div>
      `;

      await transporter.sendMail({
        from: {
          name: customerName,
          address: smtpSenderAddress,
        },
        to: notifyEmail,
        replyTo: {
          name: customerName,
          address: customerEmail,
        },
        subject,
        text,
        html: htmlBody,
        attachments: [
          {
            filename: pdfFilename,
            content: Buffer.from(pdfBytes),
            contentType: 'application/pdf',
          },
          ...payload.attachments.map((file) => ({
            filename: file.originalName,
            content: file.buffer,
            contentType: file.mimeType,
          })),
        ],
      });

      channels.push({ channel: 'email', target: notifyEmail, status: 'sent' });
    } catch (err) {
      console.error('[PAYZEN] Email notification failed:', err instanceof Error ? err.message : 'Unknown error');
      channels.push({ channel: 'email', target: notifyEmail, status: 'failed' });
    }
  } else {
    channels.push({ channel: 'email', target: notifyEmail, status: 'not_configured' });
  }

  return {
    channels,
    deliveredCount: channels.filter((c) => c.status === 'sent').length,
  };
}
