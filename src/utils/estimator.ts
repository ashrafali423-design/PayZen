export type TerminalCategory = 'countertop' | 'handheld' | 'kitchen' | 'kiosk';
export type TerminalFilter = 'all' | TerminalCategory;
export type MerchantRegion = 'us' | 'ca';

export interface SavingsEstimate {
  monthlyVolume: number;
  averageTicket: number;
  txCount: number;
  standardMonthly: number;
  payzenMarkupMonthly: number;
  interchangeMonthly: number;
  monthlySavings: number;
  annualSavings: number;
}

export interface QuoteFormData {
  fullName: string;
  businessName: string;
  workEmail: string;
  usPhone: string;
  businessType: string;
  monthlyVolume: string;
  primaryInterest: string;
  notes: string;
}

export type QuoteFormErrors = Partial<Record<keyof QuoteFormData, string>>;

export interface MerchantApplicationData {
  region: MerchantRegion;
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
}

export type MerchantApplicationErrors = Partial<Record<keyof MerchantApplicationData, string>>;

/**
 * Calculates illustrative credit card savings comparing PAYZEN's flat 0.5%
 * credit markup over wholesale interchange (~1.65% illustrative) against
 * standard 2.90% + $0.30 flat-rate providers.
 */
export function calculateCreditSavings(
  monthlyVolume: number,
  averageTicket: number,
  creditMarkupPercent = 0.5
): SavingsEstimate {
  const safeVolume = Math.max(1000, monthlyVolume);
  const safeTicket = Math.max(1, averageTicket);
  const txCount = Math.round(safeVolume / safeTicket);
  const markupRate = Math.max(0.0005, creditMarkupPercent / 100);

  const standardCost = safeVolume * 0.029 + txCount * 0.3;
  const payzenMarkupCost = safeVolume * markupRate;
  const interchangeCost = safeVolume * 0.0165;
  const rawMonthlySavings = Math.max(0, standardCost - (payzenMarkupCost + interchangeCost));

  return {
    monthlyVolume: safeVolume,
    averageTicket: safeTicket,
    txCount,
    standardMonthly: Math.round(standardCost),
    payzenMarkupMonthly: Math.round(payzenMarkupCost),
    interchangeMonthly: Math.round(interchangeCost),
    monthlySavings: Math.round(rawMonthlySavings),
    annualSavings: Math.round(rawMonthlySavings * 12),
  };
}

export function getVolumeBandForAmount(monthlyVolume: number): string {
  if (monthlyVolume < 15000) return 'Under $15,000';
  if (monthlyVolume <= 50000) return '$15,000 – $50,000';
  if (monthlyVolume <= 125000) return '$50,000 – $125,000';
  if (monthlyVolume <= 250000) return '$125,000 – $250,000';
  return '$250,000+';
}

export function filterTerminals<T extends { category: TerminalCategory }>(
  terminals: T[],
  filter: TerminalFilter
): T[] {
  if (filter === 'all') return terminals;
  return terminals.filter((item) => item.category === filter);
}

export function formatCurrency(amount: number): string {
  return '$' + Math.round(amount).toLocaleString('en-US');
}

export function validateQuoteForm(data: QuoteFormData): QuoteFormErrors {
  const errors: QuoteFormErrors = {};

  if (!data.fullName.trim()) {
    errors.fullName = 'Please enter your full name.';
  }

  if (!data.businessName.trim()) {
    errors.businessName = 'Please enter your business name.';
  }

  const trimmedEmail = data.workEmail.trim();
  if (!trimmedEmail) {
    errors.workEmail = 'Please enter your email.';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
    errors.workEmail = 'Please enter a valid email address.';
  }

  const phoneDigits = data.usPhone.replace(/\D/g, '');
  if (!data.usPhone.trim()) {
    errors.usPhone = 'Please enter your phone number.';
  } else if (phoneDigits.length < 10 || phoneDigits.length > 11) {
    errors.usPhone = 'Please enter a valid 10-digit North American phone number.';
  }

  return errors;
}

export function validateMerchantApplication(
  data: MerchantApplicationData
): MerchantApplicationErrors {
  const errors: MerchantApplicationErrors = {};

  if (!data.legalBusinessName.trim()) {
    errors.legalBusinessName = 'Please enter your legal business name.';
  }

  if (!data.ownerFullName.trim()) {
    errors.ownerFullName = 'Please enter the business owner or authorized signer name.';
  }

  const trimmedEmail = data.email.trim();
  if (!trimmedEmail) {
    errors.email = 'Please enter your email.';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
    errors.email = 'Please enter a valid email address.';
  }

  const phoneDigits = data.phone.replace(/\D/g, '');
  if (!data.phone.trim()) {
    errors.phone = 'Please enter your phone number.';
  } else if (phoneDigits.length < 10 || phoneDigits.length > 11) {
    errors.phone = 'Please enter a valid 10-digit US or Canadian phone number.';
  }

  if (!data.stateOrProvince.trim()) {
    errors.stateOrProvince =
      data.region === 'ca' ? 'Please select your province or territory.' : 'Please select your state.';
  }

  return errors;
}
