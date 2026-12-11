import crypto from 'crypto';
import type { NextFunction, Request, Response, Router } from 'express';

export type CrmDealNature = 'Lease' | 'Rent' | 'Purchase';

export interface CrmCustomerRecord {
  id: string;
  signUpDateTime: string;
  activationDateTime: string;
  dealNature: CrmDealNature;
  amount: string;
  agentPseudoName: string;
  dbaName: string;
  legalBusinessName: string;
  businessAddress: string;
  dbaContact: string;
  personalContact: string;
  email: string;
  natureOfBusiness: string;
  notes: string;
  createdAt: string;
}

const VALID_DEAL_NATURES = new Set<CrmDealNature>(['Lease', 'Rent', 'Purchase']);

// Server-side in-memory store for claimed fallback PIN hash and mirrored CRM records
let claimedPinSalt: string | null = null;
let claimedPinHash: Buffer | null = null;
const memoryCustomers: CrmCustomerRecord[] = [];

// Per-IP rate limiter for CRM login attempts (10 attempts per 15 minutes)
const loginBuckets = new Map<string, { count: number; resetAt: number }>();

function crmLoginRateLimiter(req: Request, res: Response, next: NextFunction) {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  const existing = loginBuckets.get(ip);

  if (!existing || now > existing.resetAt) {
    loginBuckets.set(ip, { count: 1, resetAt: now + windowMs });
    return next();
  }

  if (existing.count >= 15) {
    res.status(429).json({
      ok: false,
      error: 'Too many login attempts. Please wait a few minutes and try again.',
    });
    return;
  }

  existing.count += 1;
  next();
}

function getConfiguredEnvPin(): string {
  return String(process.env.CRM_ADMIN_PIN || '').trim();
}

function getConfiguredWebhookUrl(): string {
  return String(process.env.CRM_SHEET_WEBHOOK || '').trim();
}

function isValidExternalWebhookUrl(rawUrl: string): boolean {
  if (!rawUrl) return false;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '169.254.169.254' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function isPinValid(candidateRaw: unknown): boolean {
  const candidate = String(candidateRaw ?? '').trim();
  if (!candidate) return false;

  const envPin = getConfiguredEnvPin();
  if (envPin) {
    const a = Buffer.from(candidate, 'utf8');
    const b = Buffer.from(envPin, 'utf8');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }

  if (claimedPinSalt && claimedPinHash) {
    const derived = crypto.scryptSync(candidate, claimedPinSalt, 64);
    if (derived.length !== claimedPinHash.length) return false;
    return crypto.timingSafeEqual(derived, claimedPinHash);
  }

  return false;
}

function isPinConfigured(): boolean {
  return Boolean(getConfiguredEnvPin()) || Boolean(claimedPinHash);
}

function requireCrmPinHeader(req: Request, res: Response, next: NextFunction) {
  const headerPin = req.header('x-crm-pin');
  if (!headerPin) {
    res.status(401).json({
      ok: false,
      error: 'Missing required x-crm-pin header.',
    });
    return;
  }

  if (!isPinConfigured()) {
    res.status(503).json({
      ok: false,
      needsPinSetup: true,
      error: 'CRM Admin PIN is not configured yet. Please complete initial PIN setup or configure CRM_ADMIN_PIN.',
    });
    return;
  }

  if (!isPinValid(headerPin)) {
    res.status(401).json({
      ok: false,
      error: 'Invalid CRM Admin PIN.',
    });
    return;
  }

  next();
}

function pickField(row: Record<string, unknown>, keys: string[]): string {
  for (const k of keys) {
    if (row[k] !== undefined && row[k] !== null && String(row[k]).trim() !== '') {
      return String(row[k]).trim();
    }
  }
  // Case-insensitive / normalized key fallback
  const normalizedTargetKeys = new Set(
    keys.map((k) => k.toLowerCase().replace(/[^a-z0-9]/g, ''))
  );
  for (const [actualKey, val] of Object.entries(row)) {
    const norm = actualKey.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (normalizedTargetKeys.has(norm) && val !== undefined && val !== null && String(val).trim() !== '') {
      return String(val).trim();
    }
  }
  return '';
}

function normalizeDealNature(raw: string): CrmDealNature {
  const cleaned = raw.trim().toLowerCase();
  if (cleaned === 'rent') return 'Rent';
  if (cleaned === 'purchase') return 'Purchase';
  return 'Lease';
}

function normalizeCustomerRow(raw: unknown, index: number): CrmCustomerRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  const row = raw as Record<string, unknown>;

  const dbaName = pickField(row, ['dbaName', 'dba', 'DBA Name', 'DBA']);
  const legalBusinessName = pickField(row, [
    'legalBusinessName',
    'legalName',
    'Legal Business Name',
    'Legal Name',
  ]);
  const email = pickField(row, ['email', 'Email', 'Email Address']);
  const agentPseudoName = pickField(row, [
    'agentPseudoName',
    'agentName',
    'agent',
    'Agent Pseudo Name',
    'Agent',
  ]);

  if (!dbaName && !legalBusinessName && !email && !agentPseudoName) {
    return null;
  }

  const rawDealNature = pickField(row, ['dealNature', 'Deal Nature', 'deal_nature']);
  const id =
    pickField(row, ['id', 'ID', 'referenceId', 'rowId']) ||
    `CRM-${index + 1}-${Buffer.from(`${dbaName}-${legalBusinessName}-${email}`).toString('hex').slice(0, 8)}`;

  return {
    id,
    signUpDateTime: pickField(row, [
      'signUpDateTime',
      'signupDateTime',
      'Sign-Up Date & Time',
      'Sign Up Date & Time',
      'Sign-Up Date',
    ]),
    activationDateTime: pickField(row, [
      'activationDateTime',
      'Activation Date & Time',
      'Activation Date',
    ]),
    dealNature: normalizeDealNature(rawDealNature),
    amount: pickField(row, [
      'amount',
      'dealAmount',
      'leaseRentPurchaseAmount',
      'Lease / Rent / Purchase Amount',
      'Amount',
    ]),
    agentPseudoName,
    dbaName,
    legalBusinessName,
    businessAddress: pickField(row, ['businessAddress', 'Business Address', 'Address']),
    dbaContact: pickField(row, ['dbaContact', 'DBA Contact']),
    personalContact: pickField(row, ['personalContact', 'Personal Contact']),
    email,
    natureOfBusiness: pickField(row, [
      'natureOfBusiness',
      'Nature of Business',
      'Business Type',
    ]),
    notes: pickField(row, ['notes', 'Notes', 'Remarks']),
    createdAt:
      pickField(row, ['createdAt', 'timestamp', 'Created At', 'Timestamp']) ||
      new Date().toISOString(),
  };
}

/**
 * Performs a fetch that cleanly follows 301/302/303/307/308 redirects
 * (Google Apps Script Web Apps respond to POST with a 302 redirect to script.googleusercontent.com
 * which must be fetched via GET to retrieve the JSON payload).
 */
async function fetchFollowingWebhookRedirects(
  url: string,
  init: RequestInit,
  maxRedirects = 5
): Promise<globalThis.Response> {
  let currentUrl = url;
  let currentInit: RequestInit = { ...init, redirect: 'manual' };

  for (let hop = 0; hop <= maxRedirects; hop++) {
    const response = await fetch(currentUrl, currentInit);
    if (
      response.status === 301 ||
      response.status === 302 ||
      response.status === 303 ||
      response.status === 307 ||
      response.status === 308
    ) {
      const location = response.headers.get('location');
      if (!location) {
        return response;
      }
      currentUrl = new URL(location, currentUrl).toString();
      // Google Apps Script and standard HTTP 302/303 after POST expect a GET on the redirected URL
      if (
        response.status === 303 ||
        ((response.status === 301 || response.status === 302) &&
          (currentInit.method || 'GET').toUpperCase() === 'POST')
      ) {
        currentInit = {
          method: 'GET',
          headers: { Accept: 'application/json, text/plain, */*' },
          redirect: 'manual',
        };
      }
      continue;
    }
    return response;
  }

  return fetch(currentUrl, { ...currentInit, redirect: 'follow' });
}

export function registerCrmRoutes(app: Router) {
  // GET /api/crm/status - Tells the login screen whether a PIN is configured or needs first-run setup
  app.get('/api/crm/status', (_req, res) => {
    res.json({
      ok: true,
      pinConfigured: isPinConfigured(),
      usingEnvPin: Boolean(getConfiguredEnvPin()),
      webhookConfigured: isValidExternalWebhookUrl(getConfiguredWebhookUrl()),
    });
  });

  // POST /api/crm/setup-pin - First-run PIN claim when CRM_ADMIN_PIN is not set in environment yet
  app.post('/api/crm/setup-pin', crmLoginRateLimiter, (req, res) => {
    if (isPinConfigured()) {
      res.status(403).json({
        ok: false,
        error: 'CRM Admin PIN is already configured. Please sign in with the existing PIN.',
      });
      return;
    }

    const pin = String(req.body?.pin ?? '').trim();
    if (pin.length < 4 || pin.length > 64) {
      res.status(400).json({
        ok: false,
        error: 'Please choose a PIN between 4 and 64 characters.',
      });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    claimedPinSalt = salt;
    claimedPinHash = crypto.scryptSync(pin, salt, 64);

    res.json({
      ok: true,
      webhookConfigured: isValidExternalWebhookUrl(getConfiguredWebhookUrl()),
    });
  });

  // POST /api/crm/login - Verifies the user's PIN against process.env.CRM_ADMIN_PIN
  app.post('/api/crm/login', crmLoginRateLimiter, (req, res) => {
    const candidatePin = req.body?.pin ?? req.header('x-crm-pin');

    if (!isPinConfigured()) {
      res.status(503).json({
        ok: false,
        needsPinSetup: true,
        error:
          'CRM_ADMIN_PIN is not configured on the server yet. Set an initial PIN below or configure CRM_ADMIN_PIN in your environment secrets.',
      });
      return;
    }

    if (!isPinValid(candidatePin)) {
      res.status(401).json({
        ok: false,
        error: 'Incorrect CRM PIN. Please verify your PIN and try again.',
      });
      return;
    }

    res.json({
      ok: true,
      webhookConfigured: isValidExternalWebhookUrl(getConfiguredWebhookUrl()),
    });
  });

  // GET /api/crm/customers - Requires x-crm-pin header; reads records from process.env.CRM_SHEET_WEBHOOK
  app.get('/api/crm/customers', requireCrmPinHeader, async (_req, res) => {
    const webhookUrl = getConfiguredWebhookUrl();

    if (!isValidExternalWebhookUrl(webhookUrl)) {
      res.json({
        ok: true,
        source: 'memory',
        webhookConfigured: false,
        customers: [...memoryCustomers],
      });
      return;
    }

    try {
      const response = await fetchFollowingWebhookRedirects(webhookUrl, {
        method: 'GET',
        headers: {
          Accept: 'application/json, text/plain, */*',
        },
      });

      if (!response.ok) {
        throw new Error(`Sheet webhook returned HTTP ${response.status}`);
      }

      const rawText = await response.text();
      let parsed: unknown = [];
      try {
        parsed = rawText ? JSON.parse(rawText) : [];
      } catch {
        parsed = [];
      }

      let rawList: unknown[] = [];
      if (Array.isArray(parsed)) {
        rawList = parsed;
      } else if (parsed && typeof parsed === 'object') {
        const obj = parsed as Record<string, unknown>;
        if (Array.isArray(obj.customers)) rawList = obj.customers;
        else if (Array.isArray(obj.data)) rawList = obj.data;
        else if (Array.isArray(obj.records)) rawList = obj.records;
        else if (Array.isArray(obj.rows)) rawList = obj.rows;
      }

      const normalized: CrmCustomerRecord[] = [];
      rawList.forEach((item, idx) => {
        const record = normalizeCustomerRow(item, idx);
        if (record) normalized.push(record);
      });

      res.json({
        ok: true,
        source: 'webhook',
        webhookConfigured: true,
        customers: normalized,
      });
    } catch (err) {
      console.error(
        '[PAYZEN CRM] Error fetching customers from CRM_SHEET_WEBHOOK:',
        err instanceof Error ? err.message : 'Unknown error'
      );
      res.status(502).json({
        ok: false,
        error: 'Unable to load customer records from CRM_SHEET_WEBHOOK. Please verify your sheet webhook URL.',
        customers: [...memoryCustomers],
      });
    }
  });

  // POST /api/crm/customers - Requires x-crm-pin header; appends a customer record via process.env.CRM_SHEET_WEBHOOK
  app.post('/api/crm/customers', requireCrmPinHeader, async (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;

    const rawDealNature = String(body.dealNature || 'Lease').trim() as CrmDealNature;
    const dealNature: CrmDealNature = VALID_DEAL_NATURES.has(rawDealNature)
      ? rawDealNature
      : 'Lease';

    const rawAmount = String(body.amount ?? '').replace(/[^0-9.-]/g, '').trim();
    const formattedAmount =
      rawAmount && !Number.isNaN(Number(rawAmount))
        ? Number(rawAmount).toFixed(2)
        : String(body.amount || '').trim().slice(0, 40);

    const record: CrmCustomerRecord = {
      id: `PZ-CRM-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
      signUpDateTime: String(body.signUpDateTime || '').trim().slice(0, 60),
      activationDateTime: String(body.activationDateTime || '').trim().slice(0, 60),
      dealNature,
      amount: formattedAmount,
      agentPseudoName: String(body.agentPseudoName || '').trim().slice(0, 120),
      dbaName: String(body.dbaName || '').trim().slice(0, 160),
      legalBusinessName: String(body.legalBusinessName || '').trim().slice(0, 160),
      businessAddress: String(body.businessAddress || '').trim().slice(0, 260),
      dbaContact: String(body.dbaContact || '').trim().slice(0, 120),
      personalContact: String(body.personalContact || '').trim().slice(0, 120),
      email: String(body.email || '').trim().slice(0, 160),
      natureOfBusiness: String(body.natureOfBusiness || '').trim().slice(0, 160),
      notes: String(body.notes || '').trim().slice(0, 2000),
      createdAt: new Date().toISOString(),
    };

    if (!record.dbaName && !record.legalBusinessName) {
      res.status(400).json({
        ok: false,
        error: 'Please provide at least a DBA Name or Legal Business Name.',
      });
      return;
    }

    if (!record.agentPseudoName) {
      res.status(400).json({
        ok: false,
        error: 'Please enter the Agent Pseudo Name.',
      });
      return;
    }

    const webhookUrl = getConfiguredWebhookUrl();

    if (!isValidExternalWebhookUrl(webhookUrl)) {
      memoryCustomers.unshift(record);
      res.status(201).json({
        ok: true,
        source: 'memory',
        webhookConfigured: false,
        customer: record,
      });
      return;
    }

    try {
      const response = await fetchFollowingWebhookRedirects(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json, text/plain, */*',
        },
        body: JSON.stringify(record),
      });

      if (!response.ok) {
        throw new Error(`Sheet webhook returned HTTP ${response.status}`);
      }

      memoryCustomers.unshift(record);

      res.status(201).json({
        ok: true,
        source: 'webhook',
        webhookConfigured: true,
        customer: record,
      });
    } catch (err) {
      console.error(
        '[PAYZEN CRM] Error appending customer to CRM_SHEET_WEBHOOK:',
        err instanceof Error ? err.message : 'Unknown error'
      );
      res.status(502).json({
        ok: false,
        error: 'Failed to append customer record to CRM_SHEET_WEBHOOK. Please check the webhook deployment.',
      });
    }
  });
}
