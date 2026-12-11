export type ChannelStatus = 'sent' | 'not_configured' | 'failed';

export interface NotificationChannelResult {
  channel: 'email';
  target: string;
  status: ChannelStatus;
}

export interface SubmissionApiSuccess {
  ok: true;
  referenceId: string;
  submittedAt: string;
  pdfFilename: string;
  pdfBase64: string;
  attachmentCount: number;
  notifications: {
    channels: NotificationChannelResult[];
    deliveredCount: number;
  };
}

export interface SubmissionApiError {
  ok: false;
  error: string;
  fieldErrors?: Record<string, string>;
}

export type SubmissionApiResponse = SubmissionApiSuccess | SubmissionApiError;

export const ALLOWED_UPLOAD_ACCEPT = '.pdf,.jpg,.jpeg,.png,.webp';
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function validateClientFile(file: File): string | null {
  const allowedTypes = new Set([
    'application/pdf',
    'image/jpeg',
    'image/png',
    'image/webp',
  ]);
  if (!allowedTypes.has(file.type)) {
    return `"${file.name}" must be a PDF, JPG, PNG, or WebP file.`;
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return `"${file.name}" exceeds the 10 MB per-file limit.`;
  }
  return null;
}

export function downloadPdfFromBase64(pdfBase64: string, filename: string): void {
  const binaryString = atob(pdfBase64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function buildWhatsAppLink(message: string): string {
  return `https://wa.me/13474252608?text=${encodeURIComponent(message)}`;
}

export function buildMailtoLink(subject: string, body: string): string {
  return `mailto:support@payzenusca.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export async function postFormDataSubmission(
  endpoint: '/api/submissions/quote' | '/api/submissions/application',
  formData: FormData
): Promise<SubmissionApiResponse> {
  const res = await fetch(endpoint, {
    method: 'POST',
    body: formData,
  });
  const data = (await res.json()) as SubmissionApiResponse;
  if (!res.ok && data.ok !== false) {
    return { ok: false, error: 'Submission failed. Please try again.' };
  }
  return data;
}
