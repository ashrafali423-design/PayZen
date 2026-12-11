import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';

export interface UploadedDocFile {
  fieldLabel: string;
  originalName: string;
  mimeType: string;
  buffer: Buffer;
}

export interface QuotePdfPayload {
  kind: 'quote';
  referenceId: string;
  submittedAt: string;
  fullName: string;
  businessName: string;
  email: string;
  phone: string;
  businessType: string;
  monthlyVolume: string;
  primaryInterest: string;
  notes: string;
  attachments: UploadedDocFile[];
}

export interface ApplicationPdfPayload {
  kind: 'application';
  referenceId: string;
  submittedAt: string;
  region: 'us' | 'ca';
  legalBusinessName: string;
  dbaName: string;
  businessStructure: string;
  ownerFullName: string;
  email: string;
  phone: string;
  stateOrProvince: string;
  monthlyVolume: string;
  preferredHardware: string;
  hstGstNumber: string;
  checklistSummary: { number: string; title: string; ready: boolean; attachedFile?: string }[];
  attachments: UploadedDocFile[];
}

export type SubmissionPdfPayload = QuotePdfPayload | ApplicationPdfPayload;

/**
 * Strips non-WinAnsi characters so pdf-lib standard Helvetica fonts never throw
 * encoding errors on smart quotes, em-dashes, or international symbols.
 */
function toSafePdfText(value: string): string {
  return String(value || '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2022/g, '*')
    .replace(/[^\x20-\x7E\n]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function wrapText(text: string, font: PDFFont, fontSize: number, maxWidth: number): string[] {
  const safe = toSafePdfText(text);
  if (!safe) return ['-'];
  const words = safe.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      // Break overly long single words safely
      if (font.widthOfTextAtSize(word, fontSize) > maxWidth) {
        let chunk = '';
        for (const ch of word) {
          if (font.widthOfTextAtSize(chunk + ch, fontSize) > maxWidth && chunk) {
            lines.push(chunk);
            chunk = ch;
          } else {
            chunk += ch;
          }
        }
        current = chunk;
      } else {
        current = word;
      }
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : ['-'];
}

export async function buildSubmissionPdf(payload: SubmissionPdfPayload): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(
    payload.kind === 'application'
      ? `PayZen Merchant Application - ${payload.referenceId}`
      : `PayZen Quote Request - ${payload.referenceId}`
  );
  pdfDoc.setAuthor('PayZen North American Payment Solutions');
  pdfDoc.setCreator('PayZen Onboarding Portal');

  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const PAGE_WIDTH = 612; // US Letter
  const PAGE_HEIGHT = 792;
  const MARGIN = 44;
  const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;

  const NAVY = rgb(0.031, 0.067, 0.133); // #081122
  const BLUE = rgb(0.145, 0.388, 0.922); // #2563EB
  const SLATE_900 = rgb(0.059, 0.09, 0.165);
  const SLATE_600 = rgb(0.278, 0.333, 0.412);
  const SLATE_400 = rgb(0.58, 0.639, 0.722);
  const BORDER = rgb(0.886, 0.91, 0.941);
  const BG_LIGHT = rgb(0.973, 0.98, 0.988);
  const WHITE = rgb(1, 1, 1);
  const GREEN = rgb(0.02, 0.588, 0.412);

  let page: PDFPage = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  let y = PAGE_HEIGHT;

  const ensureSpace = (needed: number) => {
    if (y - needed < MARGIN + 28) {
      page = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
      y = PAGE_HEIGHT - MARGIN;
    }
  };

  // Top Navy Header Banner
  const HEADER_HEIGHT = 104;
  page.drawRectangle({
    x: 0,
    y: PAGE_HEIGHT - HEADER_HEIGHT,
    width: PAGE_WIDTH,
    height: HEADER_HEIGHT,
    color: NAVY,
  });

  page.drawText('PayZen', {
    x: MARGIN,
    y: PAGE_HEIGHT - 36,
    size: 22,
    font: fontBold,
    color: WHITE,
  });
  page.drawText('NORTH AMERICAN PAYMENT SOLUTIONS  |  US & CANADA MERCHANT SERVICES', {
    x: MARGIN,
    y: PAGE_HEIGHT - 53,
    size: 8.5,
    font: fontBold,
    color: rgb(0.478, 0.655, 0.976),
  });
  page.drawText('Phone / 24/7 WhatsApp: +1 (347) 425-2608   |   Email: support@payzenusca.com', {
    x: MARGIN,
    y: PAGE_HEIGHT - 70,
    size: 8.5,
    font: fontRegular,
    color: rgb(0.796, 0.835, 0.882),
  });
  page.drawText('400 Cozine Ave, Brooklyn, NY 11207', {
    x: MARGIN,
    y: PAGE_HEIGHT - 86,
    size: 8.5,
    font: fontRegular,
    color: rgb(0.796, 0.835, 0.882),
  });

  // Right-aligned Reference Box inside Header
  const docTypeLabel =
    payload.kind === 'application'
      ? payload.region === 'ca'
        ? 'CANADA MERCHANT APPLICATION'
        : 'US MERCHANT APPLICATION'
      : 'CUSTOM POS & RATE QUOTE';

  const docLabelW = fontBold.widthOfTextAtSize(docTypeLabel, 9);
  page.drawText(docTypeLabel, {
    x: PAGE_WIDTH - MARGIN - docLabelW,
    y: PAGE_HEIGHT - 34,
    size: 9,
    font: fontBold,
    color: rgb(0.478, 0.655, 0.976),
  });

  const refText = `Ref: ${toSafePdfText(payload.referenceId)}`;
  const refW = fontBold.widthOfTextAtSize(refText, 12);
  page.drawText(refText, {
    x: PAGE_WIDTH - MARGIN - refW,
    y: PAGE_HEIGHT - 52,
    size: 12,
    font: fontBold,
    color: WHITE,
  });

  const dateText = toSafePdfText(payload.submittedAt);
  const dateW = fontRegular.widthOfTextAtSize(dateText, 8.5);
  page.drawText(dateText, {
    x: PAGE_WIDTH - MARGIN - dateW,
    y: PAGE_HEIGHT - 68,
    size: 8.5,
    font: fontRegular,
    color: rgb(0.796, 0.835, 0.882),
  });

  y = PAGE_HEIGHT - HEADER_HEIGHT - 26;

  const drawSectionTitle = (title: string) => {
    ensureSpace(32);
    page.drawText(toSafePdfText(title).toUpperCase(), {
      x: MARGIN,
      y,
      size: 9.5,
      font: fontBold,
      color: BLUE,
    });
    y -= 6;
    page.drawLine({
      start: { x: MARGIN, y },
      end: { x: PAGE_WIDTH - MARGIN, y },
      thickness: 1,
      color: BORDER,
    });
    y -= 16;
  };

  const drawFieldRow = (label: string, value: string) => {
    const labelColW = 175;
    const valueColW = CONTENT_WIDTH - labelColW - 12;
    const wrapped = wrapText(value || '-', fontRegular, 10, valueColW);
    const rowH = Math.max(18, wrapped.length * 13 + 6);
    ensureSpace(rowH + 4);

    page.drawText(toSafePdfText(label), {
      x: MARGIN,
      y,
      size: 9.5,
      font: fontBold,
      color: SLATE_600,
    });

    let valY = y;
    for (const line of wrapped) {
      page.drawText(line, {
        x: MARGIN + labelColW + 12,
        y: valY,
        size: 10,
        font: fontRegular,
        color: SLATE_900,
      });
      valY -= 13;
    }

    y -= rowH;
  };

  if (payload.kind === 'quote') {
    drawSectionTitle('Applicant & Business Details');
    drawFieldRow('Full Name', payload.fullName);
    drawFieldRow('Business Name', payload.businessName);
    drawFieldRow('Email', payload.email);
    drawFieldRow('Phone Number', payload.phone);
    drawFieldRow('Business Type', payload.businessType);
    drawFieldRow('Estimated Monthly Volume', payload.monthlyVolume);
    drawFieldRow('Primary POS / Rate Interest', payload.primaryInterest);
    drawFieldRow('Processing Rate Program', '0.5% Credit Markup Over Interchange | $0 Monthly Fee');
    drawFieldRow('Notes / Specific Needs', payload.notes || 'None provided');
  } else {
    drawSectionTitle(
      payload.region === 'ca'
        ? 'Canadian Merchant Profile (CAD)'
        : 'United States Merchant Profile (USD)'
    );
    drawFieldRow('Country / Region', payload.region === 'ca' ? 'Canada' : 'United States');
    drawFieldRow('Legal Business Name', payload.legalBusinessName);
    drawFieldRow('DBA / Trade Name', payload.dbaName || 'Same as Legal Name');
    drawFieldRow('Business Structure', payload.businessStructure);
    drawFieldRow('Owner / Authorized Signer', payload.ownerFullName);
    drawFieldRow('Email', payload.email);
    drawFieldRow('Phone Number', payload.phone);
    drawFieldRow(
      payload.region === 'ca' ? 'Province / Territory' : 'State',
      payload.stateOrProvince
    );
    if (payload.region === 'ca') {
      drawFieldRow('HST / GST Number', payload.hstGstNumber || 'Not provided at intake');
    }
    drawFieldRow('Estimated Monthly Volume', payload.monthlyVolume);
    drawFieldRow('Preferred Clover Hardware', payload.preferredHardware);
    drawFieldRow('Processing Rate Program', '0.5% Credit Markup Over Interchange | $0 Monthly Fee');

    y -= 8;
    drawSectionTitle(
      payload.region === 'ca'
        ? 'Canada Required Documents Checklist'
        : 'United States Required Documents Checklist'
    );

    for (const item of payload.checklistSummary) {
      const statusText = item.attachedFile
        ? `ATTACHED (${toSafePdfText(item.attachedFile)})`
        : item.ready
          ? 'MARKED READY'
          : 'PENDING';
      const titleLines = wrapText(`${item.number}. ${item.title}`, fontBold, 9.5, CONTENT_WIDTH - 190);
      const statusLines = wrapText(statusText, fontBold, 8.5, 180);
      const blockH = Math.max(titleLines.length, statusLines.length) * 13 + 10;
      ensureSpace(blockH + 4);

      page.drawRectangle({
        x: MARGIN,
        y: y - blockH + 12,
        width: CONTENT_WIDTH,
        height: blockH,
        color: BG_LIGHT,
        borderColor: BORDER,
        borderWidth: 0.75,
      });

      let ty = y - 2;
      for (const line of titleLines) {
        page.drawText(line, {
          x: MARGIN + 10,
          y: ty,
          size: 9.5,
          font: fontBold,
          color: SLATE_900,
        });
        ty -= 13;
      }

      let sy = y - 2;
      for (const line of statusLines) {
        const sw = fontBold.widthOfTextAtSize(line, 8.5);
        page.drawText(line, {
          x: PAGE_WIDTH - MARGIN - 10 - sw,
          y: sy,
          size: 8.5,
          font: fontBold,
          color: item.attachedFile ? GREEN : item.ready ? BLUE : SLATE_400,
        });
        sy -= 12;
      }

      y -= blockH + 6;
    }
  }

  // Attached Documents Summary Table
  y -= 8;
  drawSectionTitle(`Attached Documents (${payload.attachments.length})`);
  if (payload.attachments.length === 0) {
    ensureSpace(22);
    page.drawText('No files attached at intake. Supporting documents can be sent via WhatsApp or Email.', {
      x: MARGIN,
      y,
      size: 9.5,
      font: fontRegular,
      color: SLATE_600,
    });
    y -= 20;
  } else {
    payload.attachments.forEach((file, idx) => {
      const sizeKb = `${Math.max(1, Math.round(file.buffer.length / 1024))} KB`;
      const label = `${idx + 1}. ${file.fieldLabel}`;
      const detail = `${file.originalName} (${sizeKb})`;
      drawFieldRow(label, detail);
    });
  }

  // Footer on Page 1
  page.drawLine({
    start: { x: MARGIN, y: 36 },
    end: { x: PAGE_WIDTH - MARGIN, y: 36 },
    thickness: 0.75,
    color: BORDER,
  });
  page.drawText(
    'PayZen Merchant Services LLC  |  400 Cozine Ave, Brooklyn, NY 11207  |  +1 (347) 425-2608  |  support@payzenusca.com',
    {
      x: MARGIN,
      y: 22,
      size: 7.5,
      font: fontRegular,
      color: SLATE_400,
    }
  );

  // Merge PDF attachments and embed JPEG/PNG image attachments as subsequent pages
  for (let i = 0; i < payload.attachments.length; i++) {
    const file = payload.attachments[i];
    const headerTitle = `Attachment ${i + 1}: ${toSafePdfText(file.fieldLabel)}`;
    const fileSub = `${toSafePdfText(file.originalName)} (${Math.max(1, Math.round(file.buffer.length / 1024))} KB)`;

    if (file.mimeType === 'application/pdf') {
      try {
        const attachedPdf = await PDFDocument.load(file.buffer, { ignoreEncryption: true });
        const copiedPages = await pdfDoc.copyPages(attachedPdf, attachedPdf.getPageIndices());
        for (const copied of copiedPages) {
          pdfDoc.addPage(copied);
        }
      } catch {
        // Fallback notice page if an uploaded PDF is corrupted or password-locked
        const notePage = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
        notePage.drawText(headerTitle, {
          x: MARGIN,
          y: PAGE_HEIGHT - 64,
          size: 14,
          font: fontBold,
          color: NAVY,
        });
        notePage.drawText(fileSub, {
          x: MARGIN,
          y: PAGE_HEIGHT - 84,
          size: 10,
          font: fontRegular,
          color: SLATE_600,
        });
        notePage.drawText(
          'This PDF attachment could not be inline-merged (it may be encrypted). The original file is included separately in email notifications.',
          {
            x: MARGIN,
            y: PAGE_HEIGHT - 120,
            size: 10,
            font: fontRegular,
            color: SLATE_900,
            maxWidth: CONTENT_WIDTH,
          }
        );
      }
    } else if (file.mimeType === 'image/jpeg' || file.mimeType === 'image/png') {
      try {
        const embeddedImage =
          file.mimeType === 'image/png'
            ? await pdfDoc.embedPng(file.buffer)
            : await pdfDoc.embedJpg(file.buffer);
        const imgPage = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);

        // Attachment Banner
        imgPage.drawRectangle({
          x: 0,
          y: PAGE_HEIGHT - 64,
          width: PAGE_WIDTH,
          height: 64,
          color: NAVY,
        });
        imgPage.drawText(headerTitle, {
          x: MARGIN,
          y: PAGE_HEIGHT - 28,
          size: 12,
          font: fontBold,
          color: WHITE,
        });
        imgPage.drawText(fileSub, {
          x: MARGIN,
          y: PAGE_HEIGHT - 46,
          size: 9,
          font: fontRegular,
          color: rgb(0.796, 0.835, 0.882),
        });

        const maxImgW = CONTENT_WIDTH;
        const maxImgH = PAGE_HEIGHT - 64 - MARGIN * 2;
        const scale = Math.min(maxImgW / embeddedImage.width, maxImgH / embeddedImage.height, 1);
        const drawW = embeddedImage.width * scale;
        const drawH = embeddedImage.height * scale;
        const drawX = MARGIN + (maxImgW - drawW) / 2;
        const drawY = MARGIN + (maxImgH - drawH) / 2;

        imgPage.drawImage(embeddedImage, {
          x: drawX,
          y: drawY,
          width: drawW,
          height: drawH,
        });
      } catch {
        // Skip invalid image bytes silently; file remains in attachment manifest
      }
    } else {
      // WebP or other verified format: render a clean cover sheet noting the original file is attached
      const notePage = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
      notePage.drawText(headerTitle, {
        x: MARGIN,
        y: PAGE_HEIGHT - 64,
        size: 14,
        font: fontBold,
        color: NAVY,
      });
      notePage.drawText(fileSub, {
        x: MARGIN,
        y: PAGE_HEIGHT - 84,
        size: 10,
        font: fontRegular,
        color: SLATE_600,
      });
      notePage.drawText(
        'Original WebP image file is attached alongside this PDF packet in the PayZen notification email.',
        {
          x: MARGIN,
          y: PAGE_HEIGHT - 120,
          size: 10,
          font: fontRegular,
          color: SLATE_900,
          maxWidth: CONTENT_WIDTH,
        }
      );
    }
  }

  return await pdfDoc.save();
}
