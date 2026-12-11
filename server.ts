import 'dotenv/config';
import crypto from 'crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import { buildSubmissionPdf, type UploadedDocFile } from './server/pdfBuilder.ts';
import { registerCrmRoutes } from './server/crmRoutes.ts';
import { dispatchNotifications } from './server/notifier.ts';
import {
  validateMerchantApplication,
  validateQuoteForm,
  type MerchantRegion,
} from './src/utils/estimator.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || '3000');
const DIST_DIR = path.resolve(__dirname, 'dist');
const IS_PROD =
  (process.env.NODE_ENV === 'production' || process.env.npm_lifecycle_event === 'start') &&
  fs.existsSync(path.join(DIST_DIR, 'index.html'));

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
]);

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB per document
const MAX_TOTAL_FILES = 6;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: MAX_TOTAL_FILES,
    fields: 40,
  },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF, JPG, PNG, and WebP files are accepted.'));
    }
  },
});

/**
 * Verifies file signature magic bytes match the declared MIME type to block spoofed uploads.
 */
function hasValidFileSignature(buffer: Buffer, mimeType: string): boolean {
  if (!buffer || buffer.length < 4) return false;
  if (mimeType === 'application/pdf') {
    return buffer.subarray(0, 5).toString('ascii') === '%PDF-';
  }
  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return (
      buffer.length >= 8 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mimeType === 'image/webp') {
    return (
      buffer.length >= 12 &&
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

function sanitizeFilename(rawName: string): string {
  const base = path.basename(String(rawName || 'document'));
  const cleaned = base.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120);
  return cleaned || 'document';
}

function generateReferenceId(prefix: 'QTE' | 'APP'): string {
  const token = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `PZ-${prefix}-${token}`;
}

function formatTimestamp(): string {
  return new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
}

// Simple per-IP in-memory rate limiter (20 submissions per 15 minutes)
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function submissionRateLimiter(req: Request, res: Response, next: NextFunction) {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  const existing = rateBuckets.get(ip);

  if (!existing || now > existing.resetAt) {
    rateBuckets.set(ip, { count: 1, resetAt: now + windowMs });
    return next();
  }

  if (existing.count >= 20) {
    res.status(429).json({
      ok: false,
      error: 'Too many submissions in a short period. Please wait a few minutes or call +1 (347) 425-2608.',
    });
    return;
  }

  existing.count += 1;
  next();
}

function parseFieldLabels(raw: unknown): string[] {
  if (typeof raw !== 'string' || !raw.trim()) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map((v) => String(v || '').slice(0, 120)) : [];
  } catch {
    return [];
  }
}

function validateAndCollectUploads(
  files: Express.Multer.File[] | undefined,
  labels: string[]
): { ok: true; uploads: UploadedDocFile[] } | { ok: false; error: string } {
  const uploads: UploadedDocFile[] = [];
  if (!files || files.length === 0) return { ok: true, uploads };

  for (let i = 0; i < files.length; i++) {
    const f = files[i];
    if (!hasValidFileSignature(f.buffer, f.mimetype)) {
      return {
        ok: false,
        error: `The uploaded file "${sanitizeFilename(f.originalname)}" does not match a valid PDF or image format.`,
      };
    }
    uploads.push({
      fieldLabel: labels[i] || `Supporting Document ${i + 1}`,
      originalName: sanitizeFilename(f.originalname),
      mimeType: f.mimetype,
      buffer: f.buffer,
    });
  }

  return { ok: true, uploads };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'payzen-merchant-portal' });
  });

  registerCrmRoutes(app);

  // POST /api/submissions/quote
  app.post(
    '/api/submissions/quote',
    submissionRateLimiter,
    (req, res, next) => {
      upload.array('documents', 4)(req, res, (err) => {
        if (err) {
          res.status(400).json({ ok: false, error: err.message || 'Invalid file upload.' });
          return;
        }
        next();
      });
    },
    async (req, res) => {
      try {
        const body = req.body as Record<string, string>;
        const quoteData = {
          fullName: String(body.fullName || '').trim().slice(0, 120),
          businessName: String(body.businessName || '').trim().slice(0, 160),
          workEmail: String(body.workEmail || '').trim().slice(0, 160),
          usPhone: String(body.usPhone || '').trim().slice(0, 40),
          businessType: String(body.businessType || 'Other Business').trim().slice(0, 100),
          monthlyVolume: String(body.monthlyVolume || '$15,000 - $50,000').trim().slice(0, 80),
          primaryInterest: String(body.primaryInterest || 'Clover Station Duo').trim().slice(0, 120),
          notes: String(body.notes || '').trim().slice(0, 1500),
        };

        const validationErrors = validateQuoteForm(quoteData);
        if (Object.keys(validationErrors).length > 0) {
          res.status(400).json({ ok: false, error: 'Please complete all required fields.', fieldErrors: validationErrors });
          return;
        }

        const labels = parseFieldLabels(body.documentLabels);
        const collected = validateAndCollectUploads(req.files as Express.Multer.File[], labels);
        if (!collected.ok) {
          res.status(400).json({ ok: false, error: collected.error });
          return;
        }

        const referenceId = generateReferenceId('QTE');
        const submittedAt = formatTimestamp();
        const pdfFilename = `PayZen-Quote-${referenceId}.pdf`;

        const payload = {
          kind: 'quote' as const,
          referenceId,
          submittedAt,
          fullName: quoteData.fullName,
          businessName: quoteData.businessName,
          email: quoteData.workEmail,
          phone: quoteData.usPhone,
          businessType: quoteData.businessType,
          monthlyVolume: quoteData.monthlyVolume,
          primaryInterest: quoteData.primaryInterest,
          notes: quoteData.notes,
          attachments: collected.uploads,
        };

        const pdfBytes = await buildSubmissionPdf(payload);
        const notifications = await dispatchNotifications(payload, pdfBytes, pdfFilename);

        res.json({
          ok: true,
          referenceId,
          submittedAt,
          pdfFilename,
          pdfBase64: Buffer.from(pdfBytes).toString('base64'),
          attachmentCount: collected.uploads.length,
          notifications,
        });
      } catch (err) {
        console.error('[PAYZEN] Quote submission error:', err instanceof Error ? err.message : 'Unknown error');
        res.status(500).json({ ok: false, error: 'Unable to process your quote request right now. Please try again or contact +1 (347) 425-2608.' });
      }
    }
  );

  // POST /api/submissions/application
  app.post(
    '/api/submissions/application',
    submissionRateLimiter,
    (req, res, next) => {
      upload.array('documents', MAX_TOTAL_FILES)(req, res, (err) => {
        if (err) {
          res.status(400).json({ ok: false, error: err.message || 'Invalid file upload.' });
          return;
        }
        next();
      });
    },
    async (req, res) => {
      try {
        const body = req.body as Record<string, string>;
        const region: MerchantRegion = body.region === 'ca' ? 'ca' : 'us';

        const appData = {
          region,
          legalBusinessName: String(body.legalBusinessName || '').trim().slice(0, 160),
          dbaName: String(body.dbaName || '').trim().slice(0, 160),
          businessStructure: String(body.businessStructure || 'LLC / Limited Liability Company').trim().slice(0, 100),
          ownerFullName: String(body.ownerFullName || '').trim().slice(0, 120),
          email: String(body.email || '').trim().slice(0, 160),
          phone: String(body.phone || '').trim().slice(0, 40),
          stateOrProvince: String(body.stateOrProvince || '').trim().slice(0, 80),
          monthlyVolume: String(body.monthlyVolume || '$15,000 - $50,000').trim().slice(0, 80),
          preferredHardware: String(body.preferredHardware || 'Clover Station Duo').trim().slice(0, 120),
          hstGstNumber: region === 'ca' ? String(body.hstGstNumber || '').trim().slice(0, 60) : '',
        };

        const validationErrors = validateMerchantApplication(appData);
        if (Object.keys(validationErrors).length > 0) {
          res.status(400).json({ ok: false, error: 'Please complete all required application fields.', fieldErrors: validationErrors });
          return;
        }

        const labels = parseFieldLabels(body.documentLabels);
        const collected = validateAndCollectUploads(req.files as Express.Multer.File[], labels);
        if (!collected.ok) {
          res.status(400).json({ ok: false, error: collected.error });
          return;
        }

        let checklistSummary: { number: string; title: string; ready: boolean; attachedFile?: string }[] = [];
        try {
          const parsedChecklist = JSON.parse(String(body.checklistSummary || '[]'));
          if (Array.isArray(parsedChecklist)) {
            checklistSummary = parsedChecklist.slice(0, 10).map((item) => ({
              number: String(item?.number || '').slice(0, 8),
              title: String(item?.title || '').slice(0, 140),
              ready: Boolean(item?.ready),
              attachedFile: item?.attachedFile ? sanitizeFilename(String(item.attachedFile)) : undefined,
            }));
          }
        } catch {
          checklistSummary = [];
        }

        const referenceId = generateReferenceId('APP');
        const submittedAt = formatTimestamp();
        const pdfFilename = `PayZen-${region.toUpperCase()}-Application-${referenceId}.pdf`;

        const payload = {
          kind: 'application' as const,
          referenceId,
          submittedAt,
          ...appData,
          checklistSummary,
          attachments: collected.uploads,
        };

        const pdfBytes = await buildSubmissionPdf(payload);
        const notifications = await dispatchNotifications(payload, pdfBytes, pdfFilename);

        res.json({
          ok: true,
          referenceId,
          submittedAt,
          pdfFilename,
          pdfBase64: Buffer.from(pdfBytes).toString('base64'),
          attachmentCount: collected.uploads.length,
          notifications,
        });
      } catch (err) {
        console.error('[PAYZEN] Merchant application error:', err instanceof Error ? err.message : 'Unknown error');
        res.status(500).json({ ok: false, error: 'Unable to process your application right now. Please try again or contact +1 (347) 425-2608.' });
      }
    }
  );

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(DIST_DIR));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(DIST_DIR, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[PAYZEN] Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
