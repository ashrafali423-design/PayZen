import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCreditSavings,
  filterTerminals,
  formatCurrency,
  getVolumeBandForAmount,
  validateMerchantApplication,
  validateQuoteForm,
  type MerchantApplicationData,
  type QuoteFormData,
} from './estimator';

test('calculateCreditSavings matches 0.5% markup at $85,000 / $15 ticket', () => {
  const result = calculateCreditSavings(85000, 15);
  assert.equal(result.txCount, 5667);
  assert.equal(result.standardMonthly, 4165);
  assert.equal(result.payzenMarkupMonthly, 425);
  assert.equal(result.interchangeMonthly, 1403);
  assert.equal(result.monthlySavings, 2338);
  assert.equal(result.annualSavings, 28051);
});

test('calculateCreditSavings computes default $45,000 / $40 ticket at 0.5% markup', () => {
  const result = calculateCreditSavings(45000, 40);
  assert.equal(result.txCount, 1125);
  assert.equal(result.standardMonthly, 1643);
  assert.equal(result.payzenMarkupMonthly, 225);
  assert.equal(result.interchangeMonthly, 743);
  assert.equal(result.monthlySavings, 675);
  assert.equal(result.annualSavings, 8100);
});

test('calculateCreditSavings supports minimum $1,500 monthly volume accurately', () => {
  const result = calculateCreditSavings(1500, 40);
  assert.equal(result.txCount, 38);
  assert.equal(result.standardMonthly, 55);
  assert.equal(result.payzenMarkupMonthly, 8);
  assert.equal(result.interchangeMonthly, 25);
  assert.equal(result.monthlySavings, 23);
  assert.equal(result.annualSavings, 272);
});

test('getVolumeBandForAmount maps slider values to form volume bands', () => {
  assert.equal(getVolumeBandForAmount(1500), 'Under $15,000');
  assert.equal(getVolumeBandForAmount(10000), 'Under $15,000');
  assert.equal(getVolumeBandForAmount(45000), '$15,000 – $50,000');
  assert.equal(getVolumeBandForAmount(85000), '$50,000 – $125,000');
  assert.equal(getVolumeBandForAmount(210000), '$125,000 – $250,000');
  assert.equal(getVolumeBandForAmount(300000), '$250,000+');
});

test('filterTerminals returns matching hardware categories including kiosk', () => {
  const sample = [
    { id: 'flex', category: 'handheld' as const },
    { id: 'mini', category: 'countertop' as const },
    { id: 'kds', category: 'kitchen' as const },
    { id: 'kiosk', category: 'kiosk' as const },
  ];
  assert.equal(filterTerminals(sample, 'all').length, 4);
  assert.equal(filterTerminals(sample, 'countertop').length, 1);
  assert.equal(filterTerminals(sample, 'handheld')[0].id, 'flex');
  assert.equal(filterTerminals(sample, 'kitchen')[0].id, 'kds');
  assert.equal(filterTerminals(sample, 'kiosk')[0].id, 'kiosk');
});

test('validateQuoteForm catches missing and malformed inputs and accepts valid data', () => {
  const empty: QuoteFormData = {
    fullName: '',
    businessName: '',
    workEmail: '',
    usPhone: '',
    businessType: 'Restaurant / Bar / Cafe',
    monthlyVolume: '$15,000 – $50,000',
    primaryInterest: 'Clover Station Duo',
    notes: '',
  };
  const emptyErrors = validateQuoteForm(empty);
  assert.ok(emptyErrors.fullName);
  assert.ok(emptyErrors.businessName);
  assert.ok(emptyErrors.workEmail);
  assert.ok(emptyErrors.usPhone);

  const valid = validateQuoteForm({
    ...empty,
    fullName: 'Jordan Taylor',
    businessName: 'Harbor Roasters LLC',
    workEmail: 'jordan@example.com',
    usPhone: '(512) 555-0148',
  });
  assert.deepEqual(valid, {});
  assert.equal(formatCurrency(28051), '$28,051');
});

test('validateMerchantApplication validates both US and Canada applications', () => {
  const invalidCa: MerchantApplicationData = {
    region: 'ca',
    legalBusinessName: '',
    dbaName: '',
    businessStructure: 'Corporation',
    ownerFullName: '',
    email: 'bad-email',
    phone: '123',
    stateOrProvince: '',
    monthlyVolume: '$15,000 – $50,000',
    preferredHardware: 'Clover Kiosk',
    hstGstNumber: '',
  };
  const caErrors = validateMerchantApplication(invalidCa);
  assert.ok(caErrors.legalBusinessName);
  assert.ok(caErrors.ownerFullName);
  assert.ok(caErrors.email);
  assert.ok(caErrors.phone);
  assert.ok(caErrors.stateOrProvince);
  assert.match(caErrors.stateOrProvince ?? '', /province/i);

  const validUs: MerchantApplicationData = {
    region: 'us',
    legalBusinessName: 'Harbor Roasters LLC',
    dbaName: 'Harbor Roasters',
    businessStructure: 'LLC',
    ownerFullName: 'Jordan Taylor',
    email: 'jordan@example.com',
    phone: '(512) 555-0148',
    stateOrProvince: 'Texas',
    monthlyVolume: '$50,000 – $125,000',
    preferredHardware: 'Clover Kiosk',
    hstGstNumber: '',
  };
  assert.deepEqual(validateMerchantApplication(validUs), {});
});
