import assert from 'node:assert/strict';
import test from 'node:test';
import { PDFDocument } from 'pdf-lib';
import { buildSubmissionPdf } from './pdfBuilder.ts';

// Minimal valid 1x1 PNG buffer
const TINY_PNG = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360f8cf00000201010018dd8d020000000049454e44ae426082',
  'hex'
);

test('buildSubmissionPdf generates valid quote PDF and merges attached PDF + PNG documents', async () => {
  const sampleAttachedPdf = await PDFDocument.create();
  sampleAttachedPdf.addPage([400, 400]);
  const samplePdfBuffer = Buffer.from(await sampleAttachedPdf.save());

  const bytes = await buildSubmissionPdf({
    kind: 'quote',
    referenceId: 'PZ-QTE-TEST01',
    submittedAt: '2026-11-23 07:00:00 UTC',
    fullName: 'Jordan Taylor',
    businessName: 'Harbor Roasters LLC',
    email: 'jordan@example.com',
    phone: '(512) 555-0148',
    businessType: 'Restaurant / Bar / Cafe',
    monthlyVolume: '$50,000 – $125,000',
    primaryInterest: 'Clover Kiosk',
    notes: 'Looking for 2 kiosks and 1 Station Duo.',
    attachments: [
      {
        fieldLabel: 'Merchant Statement 1',
        originalName: 'statement.pdf',
        mimeType: 'application/pdf',
        buffer: samplePdfBuffer,
      },
      {
        fieldLabel: 'Counter Photo',
        originalName: 'counter.png',
        mimeType: 'image/png',
        buffer: TINY_PNG,
      },
    ],
  });

  assert.equal(Buffer.from(bytes.subarray(0, 5)).toString('ascii'), '%PDF-');
  const loaded = await PDFDocument.load(bytes);
  // Page 1 (Summary) + Page 2 (Merged PDF) + Page 3 (Embedded PNG) = 3 pages
  assert.equal(loaded.getPageCount(), 3);
});

test('buildSubmissionPdf generates valid Canada merchant application PDF with checklist & attachment', async () => {
  const bytes = await buildSubmissionPdf({
    kind: 'application',
    referenceId: 'PZ-APP-CA001',
    submittedAt: '2026-11-23 07:05:00 UTC',
    region: 'ca',
    legalBusinessName: 'Maple Leaf Bistro Inc.',
    dbaName: 'Maple Bistro',
    businessStructure: 'Corporation (Inc. / Corp.)',
    ownerFullName: 'Priya Sharma',
    email: 'priya@mapleleaf.ca',
    phone: '(416) 555-0192',
    stateOrProvince: 'Ontario',
    monthlyVolume: '$50,000 – $125,000',
    preferredHardware: 'Clover Station Duo',
    hstGstNumber: '123456789 RT0001',
    checklistSummary: [
      {
        number: '01',
        title: 'Business License / Article of Incorporation',
        ready: true,
        attachedFile: 'articles.png',
      },
      {
        number: '03',
        title: 'Voided Cheque',
        ready: true,
      },
    ],
    attachments: [
      {
        fieldLabel: '01. Business License / Article of Incorporation',
        originalName: 'articles.png',
        mimeType: 'image/png',
        buffer: TINY_PNG,
      },
    ],
  });

  assert.equal(Buffer.from(bytes.subarray(0, 5)).toString('ascii'), '%PDF-');
  const loaded = await PDFDocument.load(bytes);
  // Page 1 (Application Summary + Checklist) + Page 2 (Embedded PNG attachment) = 2 pages
  assert.equal(loaded.getPageCount(), 2);
});
