import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Building2,
  Calendar,
  CheckCircle2,
  DollarSign,
  Filter,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Phone,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import { PayzenLogo } from './PayzenLogo';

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

interface CrmDashboardProps {
  onExitCrm: () => void;
}

interface AddCustomerFormState {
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
}

function getDefaultLocalDateTime(): string {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60 * 1000;
  return new Date(now.getTime() - offsetMs).toISOString().slice(0, 16);
}

function createInitialFormState(): AddCustomerFormState {
  return {
    signUpDateTime: getDefaultLocalDateTime(),
    activationDateTime: '',
    dealNature: 'Lease',
    amount: '',
    agentPseudoName: '',
    dbaName: '',
    legalBusinessName: '',
    businessAddress: '',
    dbaContact: '',
    personalContact: '',
    email: '',
    natureOfBusiness: '',
    notes: '',
  };
}

function formatDateTimeDisplay(value: string): string {
  if (!value) return '—';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value.replace('T', ' ');
  }
  return parsed.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function formatCurrencyDisplay(rawAmount: string): string {
  const cleaned = String(rawAmount || '').replace(/[^0-9.-]/g, '').trim();
  if (!cleaned) return '$0.00';
  const num = Number(cleaned);
  if (Number.isNaN(num)) return `$${rawAmount}`;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export function CrmDashboard({ onExitCrm }: CrmDashboardProps) {
  // Store verified PIN strictly in React memory (never localStorage/sessionStorage)
  const [verifiedPin, setVerifiedPin] = useState<string | null>(null);
  const [pinInput, setPinInput] = useState<string>('');
  const [pinConfigured, setPinConfigured] = useState<boolean>(true);
  const [statusLoading, setStatusLoading] = useState<boolean>(true);
  const [authSubmitting, setAuthSubmitting] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // CRM records & filters
  const [customers, setCustomers] = useState<CrmCustomerRecord[]>([]);
  const [loadingCustomers, setLoadingCustomers] = useState<boolean>(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedAgentFilter, setSelectedAgentFilter] = useState<string>('All');
  const [selectedDealNatureFilter, setSelectedDealNatureFilter] = useState<
    'All' | CrmDealNature
  >('All');

  // Add Customer form
  const [form, setForm] = useState<AddCustomerFormState>(() => createInitialFormState());
  const [submittingCustomer, setSubmittingCustomer] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);

  // Check whether server has CRM_ADMIN_PIN configured or needs first-run PIN setup
  useEffect(() => {
    let active = true;
    async function checkCrmStatus() {
      try {
        const res = await fetch('/api/crm/status');
        const data = await res.json();
        if (active && data && typeof data.pinConfigured === 'boolean') {
          setPinConfigured(data.pinConfigured);
        }
      } catch {
        // Default to standard PIN login screen
      } finally {
        if (active) setStatusLoading(false);
      }
    }
    checkCrmStatus();
    return () => {
      active = false;
    };
  }, []);

  const loadCustomers = useCallback(async (activePin: string) => {
    setLoadingCustomers(true);
    setFetchError(null);
    try {
      const res = await fetch('/api/crm/customers', {
        method: 'GET',
        headers: {
          'x-crm-pin': activePin,
          Accept: 'application/json',
        },
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        setVerifiedPin(null);
        setAuthError('Session expired or PIN changed. Please re-enter your CRM PIN.');
        return;
      }
      if (!res.ok || !data.ok) {
        setFetchError(data.error || 'Unable to load customer records.');
        if (Array.isArray(data.customers)) {
          setCustomers(data.customers);
        }
        return;
      }
      setCustomers(Array.isArray(data.customers) ? data.customers : []);
    } catch {
      setFetchError('Network error while loading customer records.');
    } finally {
      setLoadingCustomers(false);
    }
  }, []);

  useEffect(() => {
    if (verifiedPin) {
      loadCustomers(verifiedPin);
    }
  }, [verifiedPin, loadCustomers]);

  const handlePinSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = pinInput.trim();
    if (!trimmed) {
      setAuthError('Please enter your CRM Admin PIN.');
      return;
    }

    setAuthSubmitting(true);
    setAuthError(null);

    try {
      const endpoint = pinConfigured ? '/api/crm/login' : '/api/crm/setup-pin';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ pin: trimmed }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data.ok) {
        if (data?.needsPinSetup) {
          setPinConfigured(false);
        }
        setAuthError(data?.error || 'Invalid CRM PIN. Please try again.');
        return;
      }

      setPinConfigured(true);
      setVerifiedPin(trimmed);
      setPinInput('');
    } catch {
      setAuthError('Unable to reach the CRM authentication endpoint. Please try again.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleAddCustomerSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!verifiedPin) return;

    setSubmitError(null);
    setSubmitSuccess(null);

    if (!form.dbaName.trim() && !form.legalBusinessName.trim()) {
      setSubmitError('Please enter at least a DBA Name or Legal Business Name.');
      return;
    }

    if (!form.agentPseudoName.trim()) {
      setSubmitError('Please enter the Agent Pseudo Name.');
      return;
    }

    setSubmittingCustomer(true);

    try {
      const res = await fetch('/api/crm/customers', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'x-crm-pin': verifiedPin,
        },
        body: JSON.stringify(form),
      });

      const data = await res.json().catch(() => ({}));

      if (res.status === 401) {
        setVerifiedPin(null);
        setAuthError('Your CRM PIN is no longer valid. Please sign in again.');
        return;
      }

      if (!res.ok || !data.ok) {
        setSubmitError(data.error || 'Failed to save customer record.');
        return;
      }

      if (data.customer) {
        setCustomers((prev) => [data.customer as CrmCustomerRecord, ...prev]);
      } else {
        await loadCustomers(verifiedPin);
      }

      setForm(createInitialFormState());
      setSubmitSuccess(
        `Customer "${data.customer?.dbaName || data.customer?.legalBusinessName || 'Record'}" saved.`
      );
    } catch {
      setSubmitError('Network error while saving customer record. Please try again.');
    } finally {
      setSubmittingCustomer(false);
    }
  };

  // Distinct agent pseudo names for dropdown filter
  const agentOptions = useMemo(() => {
    const names = new Set<string>();
    customers.forEach((c) => {
      const name = c.agentPseudoName?.trim();
      if (name) names.add(name);
    });
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [customers]);

  // Filtered customer list
  const filteredCustomers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return customers.filter((c) => {
      if (selectedAgentFilter !== 'All' && c.agentPseudoName !== selectedAgentFilter) {
        return false;
      }
      if (selectedDealNatureFilter !== 'All' && c.dealNature !== selectedDealNatureFilter) {
        return false;
      }
      if (!q) return true;

      const haystack = [
        c.dbaName,
        c.legalBusinessName,
        c.email,
        c.dbaContact,
        c.personalContact,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return haystack.includes(q);
    });
  }, [customers, searchQuery, selectedAgentFilter, selectedDealNatureFilter]);

  // Aggregate summary metrics
  const totalDealValue = useMemo(() => {
    return filteredCustomers.reduce((sum, c) => {
      const num = Number(String(c.amount || '').replace(/[^0-9.-]/g, ''));
      return Number.isNaN(num) ? sum : sum + num;
    }, 0);
  }, [filteredCustomers]);

  // PIN Lock Screen
  if (!verifiedPin) {
    return (
      <div className="min-h-screen bg-[#060D1B] text-white flex flex-col justify-between px-4 py-10">
        <div className="max-w-7xl w-full mx-auto flex items-center justify-between">
          <PayzenLogo variant="dark" />
          <button
            type="button"
            onClick={onExitCrm}
            className="text-xs font-semibold text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            Return to Main Site
          </button>
        </div>

        <div className="max-w-md w-full mx-auto my-12 bg-[#0D182E] border border-white/10 rounded-2xl p-8 shadow-2xl">
          <div className="w-12 h-12 rounded-xl bg-[#2563EB]/20 border border-[#60A5FA]/30 flex items-center justify-center mb-5">
            <Lock className="w-6 h-6 text-[#60A5FA]" aria-hidden="true" />
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-white">
            {pinConfigured ? 'PayZen Customer CRM' : 'Initialize CRM Admin PIN'}
          </h1>
          <p className="mt-2 text-sm text-slate-300 leading-relaxed">
            {statusLoading
              ? 'Checking CRM security configuration...'
              : pinConfigured
                ? 'Enter your authorized CRM Admin PIN to unlock customer records and deal tracking.'
                : 'No CRM_ADMIN_PIN is configured yet. Claim an initial session PIN below, or set CRM_ADMIN_PIN in your environment secrets.'}
          </p>

          {authError && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-xs text-red-200"
            >
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{authError}</span>
            </div>
          )}

          <form onSubmit={handlePinSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="crm-admin-pin-input"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2"
              >
                {pinConfigured ? 'CRM Admin PIN' : 'Choose CRM Admin PIN'}
              </label>
              <div className="relative">
                <KeyRound
                  className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="crm-admin-pin-input"
                  data-testid="crm-pin-input"
                  type="password"
                  autoComplete="current-password"
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  placeholder={pinConfigured ? 'Enter PIN' : 'Create PIN (min 4 characters)'}
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#060D1B] border border-white/15 text-white placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-transparent"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              data-testid="crm-pin-submit"
              disabled={authSubmitting || statusLoading}
              className="w-full inline-flex items-center justify-center gap-2 bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 text-white font-semibold text-sm py-3 px-5 rounded-xl transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>
                {authSubmitting
                  ? 'Verifying PIN...'
                  : pinConfigured
                    ? 'Unlock Customer CRM'
                    : 'Set PIN & Unlock CRM'}
              </span>
            </button>
          </form>
        </div>

        <div className="max-w-7xl w-full mx-auto text-center text-xs text-slate-500">
          Private internal workspace · Authorized PayZen personnel only
        </div>
      </div>
    );
  }

  // Unlocked CRM Dashboard
  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      {/* Top CRM Header Bar */}
      <header className="sticky top-0 z-40 bg-[#060D1B] text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <PayzenLogo variant="dark" />
            <div className="hidden sm:block h-6 w-px bg-white/15" />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm sm:text-base font-bold tracking-tight text-white">
                  PayZen Customer CRM
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  Unlocked
                </span>
              </div>
              <p className="text-xs text-slate-400 hidden md:block">
                Merchant Sign-Ups, Activations, Hardware Deals &amp; Agent Roster
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => loadCustomers(verifiedPin)}
              disabled={loadingCustomers}
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-white transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loadingCustomers ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setVerifiedPin(null);
                setPinInput('');
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-200 border border-red-500/30 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Lock CRM</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Top Metrics Strip */}
        <section
          aria-label="CRM Summary Metrics"
          className="grid grid-cols-1 sm:grid-cols-3 gap-4"
        >
          <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Total Customer Records
              </span>
              <Users className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
            </div>
            <p className="mt-2 text-2xl font-bold text-[#0F172A] tabular-nums">
              {filteredCustomers.length}
              {filteredCustomers.length !== customers.length && (
                <span className="text-xs font-normal text-slate-400 ml-1.5">
                  of {customers.length}
                </span>
              )}
            </p>
          </div>

          <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Filtered Deal Volume
              </span>
              <DollarSign className="w-4 h-4 text-emerald-600" aria-hidden="true" />
            </div>
            <p className="mt-2 text-2xl font-bold text-[#0F172A] tabular-nums">
              {formatCurrencyDisplay(String(totalDealValue))}
            </p>
          </div>

          <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Active Agents
              </span>
              <UserCheck className="w-4 h-4 text-amber-600" aria-hidden="true" />
            </div>
            <p className="mt-2 text-2xl font-bold text-[#0F172A] tabular-nums">
              {agentOptions.length}
            </p>
          </div>
        </section>

        {/* Section 1: Add Customer Form */}
        <section
          aria-labelledby="crm-add-customer-heading"
          className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden"
        >
          <div className="px-6 py-5 border-b border-slate-200 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2
                id="crm-add-customer-heading"
                className="text-lg font-bold tracking-tight text-[#0F172A] flex items-center gap-2"
              >
                <Plus className="w-5 h-5 text-[#2563EB]" aria-hidden="true" />
                <span>Add Customer Record</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Log a new merchant sign-up, activation schedule, deal structure, and contact profile.
              </p>
            </div>
          </div>

          <form onSubmit={handleAddCustomerSubmit} className="p-6 space-y-6">
            {submitError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs text-red-700"
              >
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{submitError}</span>
              </div>
            )}

            {submitSuccess && (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs text-emerald-800"
              >
                <CheckCircle2
                  className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>{submitSuccess}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {/* Sign-Up Date & Time */}
              <div>
                <label
                  htmlFor="crm-signup-datetime"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Sign-Up Date &amp; Time
                </label>
                <input
                  id="crm-signup-datetime"
                  type="datetime-local"
                  value={form.signUpDateTime}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, signUpDateTime: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-transparent"
                  required
                />
              </div>

              {/* Activation Date & Time */}
              <div>
                <label
                  htmlFor="crm-activation-datetime"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Activation Date &amp; Time
                </label>
                <input
                  id="crm-activation-datetime"
                  type="datetime-local"
                  value={form.activationDateTime}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, activationDateTime: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-transparent"
                />
              </div>

              {/* Deal Nature */}
              <div>
                <label
                  htmlFor="crm-deal-nature"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Deal Nature
                </label>
                <select
                  id="crm-deal-nature"
                  value={form.dealNature}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      dealNature: e.target.value as CrmDealNature,
                    }))
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-transparent"
                >
                  <option value="Lease">Lease</option>
                  <option value="Rent">Rent</option>
                  <option value="Purchase">Purchase</option>
                </select>
              </div>

              {/* Lease / Rent / Purchase Amount */}
              <div>
                <label
                  htmlFor="crm-deal-amount"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Lease / Rent / Purchase Amount ($)
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-400 select-none">
                    $
                  </span>
                  <input
                    id="crm-deal-amount"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    value={form.amount}
                    onChange={(e) => setForm((prev) => ({ ...prev, amount: e.target.value }))}
                    className="w-full rounded-lg border border-slate-300 bg-white pl-8 pr-3.5 py-2.5 text-sm text-[#0F172A] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-transparent"
                    required
                  />
                </div>
              </div>

              {/* Agent Pseudo Name */}
              <div>
                <label
                  htmlFor="crm-agent-pseudo-name"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Agent Pseudo Name
                </label>
                <input
                  id="crm-agent-pseudo-name"
                  type="text"
                  placeholder="e.g. Alex M."
                  value={form.agentPseudoName}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, agentPseudoName: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-transparent"
                  required
                />
              </div>

              {/* DBA Name */}
              <div>
                <label
                  htmlFor="crm-dba-name"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  DBA Name
                </label>
                <input
                  id="crm-dba-name"
                  type="text"
                  placeholder="Doing Business As"
                  value={form.dbaName}
                  onChange={(e) => setForm((prev) => ({ ...prev, dbaName: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-transparent"
                  required
                />
              </div>

              {/* Legal Business Name */}
              <div>
                <label
                  htmlFor="crm-legal-business-name"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Legal Business Name
                </label>
                <input
                  id="crm-legal-business-name"
                  type="text"
                  placeholder="Registered corporate entity"
                  value={form.legalBusinessName}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, legalBusinessName: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-transparent"
                  required
                />
              </div>

              {/* Nature of Business */}
              <div>
                <label
                  htmlFor="crm-nature-of-business"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Nature of Business
                </label>
                <input
                  id="crm-nature-of-business"
                  type="text"
                  placeholder="e.g. Restaurant, Retail, Auto Repair"
                  value={form.natureOfBusiness}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, natureOfBusiness: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-transparent"
                />
              </div>

              {/* Business Address */}
              <div className="sm:col-span-2">
                <label
                  htmlFor="crm-business-address"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Business Address
                </label>
                <input
                  id="crm-business-address"
                  type="text"
                  placeholder="Street address, Suite, City, State/Province, ZIP/Postal"
                  value={form.businessAddress}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, businessAddress: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-transparent"
                />
              </div>

              {/* DBA Contact */}
              <div>
                <label
                  htmlFor="crm-dba-contact"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  DBA Contact
                </label>
                <input
                  id="crm-dba-contact"
                  type="text"
                  placeholder="Store phone or manager name"
                  value={form.dbaContact}
                  onChange={(e) => setForm((prev) => ({ ...prev, dbaContact: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-transparent"
                />
              </div>

              {/* Personal Contact */}
              <div>
                <label
                  htmlFor="crm-personal-contact"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Personal Contact
                </label>
                <input
                  id="crm-personal-contact"
                  type="text"
                  placeholder="Owner direct cell / name"
                  value={form.personalContact}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, personalContact: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-transparent"
                />
              </div>

              {/* Email */}
              <div className="sm:col-span-2">
                <label
                  htmlFor="crm-email"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Email
                </label>
                <input
                  id="crm-email"
                  type="email"
                  placeholder="merchant@business.com"
                  value={form.email}
                  onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-transparent"
                />
              </div>

              {/* Notes */}
              <div className="sm:col-span-2 lg:col-span-4">
                <label
                  htmlFor="crm-notes"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Notes
                </label>
                <textarea
                  id="crm-notes"
                  rows={3}
                  placeholder="Terminal serial numbers, pricing tier notes, underwriting conditions, or installation instructions..."
                  value={form.notes}
                  onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-transparent"
                />
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setForm(createInitialFormState());
                  setSubmitError(null);
                  setSubmitSuccess(null);
                }}
                className="px-4 py-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Reset Form
              </button>

              <button
                type="submit"
                data-testid="crm-add-customer-submit"
                disabled={submittingCustomer}
                className="inline-flex items-center gap-2 bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 text-white text-sm font-semibold px-5 py-2.5 rounded-lg transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>{submittingCustomer ? 'Saving Customer...' : 'Save Customer Record'}</span>
              </button>
            </div>
          </form>
        </section>

        {/* Section 2: Customer Records Table with Search & Filters */}
        <section
          aria-labelledby="crm-records-heading"
          className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden"
        >
          <div className="p-6 border-b border-slate-200 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2
                  id="crm-records-heading"
                  className="text-lg font-bold tracking-tight text-[#0F172A]"
                >
                  Customer Records
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Search by DBA Name, Legal Business Name, Email, or Contact, and filter by Agent
                  or Deal Nature.
                </p>
              </div>
            </div>

            {/* Search & Filter Controls */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-1">
              {/* Search Bar */}
              <div className="md:col-span-6 relative">
                <Search
                  className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  data-testid="crm-search-input"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search DBA Name, Legal Business Name, Email, or Contact..."
                  aria-label="Search customer records"
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-[#0F172A] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-transparent"
                />
              </div>

              {/* Filter by Agent Pseudo Name */}
              <div className="md:col-span-3">
                <label htmlFor="crm-filter-agent" className="sr-only">
                  Filter by Agent Pseudo Name
                </label>
                <div className="relative">
                  <Filter
                    className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <select
                    id="crm-filter-agent"
                    data-testid="crm-filter-agent"
                    value={selectedAgentFilter}
                    onChange={(e) => setSelectedAgentFilter(e.target.value)}
                    className="w-full pl-8 pr-3 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-transparent"
                  >
                    <option value="All">All Agents</option>
                    {agentOptions.map((agent) => (
                      <option key={agent} value={agent}>
                        {agent}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Filter by Deal Nature */}
              <div className="md:col-span-3">
                <label htmlFor="crm-filter-deal-nature" className="sr-only">
                  Filter by Deal Nature
                </label>
                <select
                  id="crm-filter-deal-nature"
                  data-testid="crm-filter-deal-nature"
                  value={selectedDealNatureFilter}
                  onChange={(e) =>
                    setSelectedDealNatureFilter(e.target.value as 'All' | CrmDealNature)
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-transparent"
                >
                  <option value="All">All Deal Natures</option>
                  <option value="Lease">Lease</option>
                  <option value="Rent">Rent</option>
                  <option value="Purchase">Purchase</option>
                </select>
              </div>
            </div>

            {fetchError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-800"
              >
                <AlertCircle
                  className="w-4 h-4 text-amber-600 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>{fetchError}</span>
              </div>
            )}
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-4">DBA &amp; Legal Name</th>
                  <th className="py-3.5 px-4">Deal &amp; Amount</th>
                  <th className="py-3.5 px-4">Agent</th>
                  <th className="py-3.5 px-4">Sign-Up / Activation</th>
                  <th className="py-3.5 px-4">Contacts &amp; Email</th>
                  <th className="py-3.5 px-4">Business Details &amp; Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {loadingCustomers && customers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-500">
                      Loading customer records...
                    </td>
                  </tr>
                ) : filteredCustomers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-500">
                      {customers.length === 0
                        ? 'No customer records added yet. Use the form above to add your first customer.'
                        : 'No customer records match your current search or filter criteria.'}
                    </td>
                  </tr>
                ) : (
                  filteredCustomers.map((record) => {
                    const badgeStyle =
                      record.dealNature === 'Lease'
                        ? 'bg-blue-50 text-blue-700 border-blue-200'
                        : record.dealNature === 'Rent'
                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                          : 'bg-emerald-50 text-emerald-700 border-emerald-200';

                    return (
                      <tr
                        key={record.id}
                        className="hover:bg-slate-50/80 transition-colors align-top"
                      >
                        {/* DBA & Legal Name */}
                        <td className="py-4 px-4 min-w-[210px]">
                          <div className="font-bold text-[#0F172A]">{record.dbaName || '—'}</div>
                          <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1">
                            <Building2 className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                            <span>{record.legalBusinessName || '—'}</span>
                          </div>
                          {record.natureOfBusiness && (
                            <span className="inline-block mt-1.5 text-[11px] font-medium px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                              {record.natureOfBusiness}
                            </span>
                          )}
                        </td>

                        {/* Deal & Amount */}
                        <td className="py-4 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold border ${badgeStyle}`}
                          >
                            {record.dealNature}
                          </span>
                          <div className="mt-1.5 font-bold text-[#0F172A] tabular-nums">
                            {formatCurrencyDisplay(record.amount)}
                          </div>
                        </td>

                        {/* Agent */}
                        <td className="py-4 px-4 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F172A] bg-slate-100 px-2.5 py-1 rounded-lg">
                            <UserCheck className="w-3.5 h-3.5 text-[#2563EB]" />
                            <span>{record.agentPseudoName || '—'}</span>
                          </span>
                        </td>

                        {/* Sign-Up / Activation */}
                        <td className="py-4 px-4 text-xs text-slate-600 whitespace-nowrap space-y-1">
                          <div className="flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span className="font-semibold text-slate-700">Sign-Up:</span>
                            <span>{formatDateTimeDisplay(record.signUpDateTime)}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span className="font-semibold text-slate-700">Activation:</span>
                            <span>{formatDateTimeDisplay(record.activationDateTime)}</span>
                          </div>
                        </td>

                        {/* Contacts & Email */}
                        <td className="py-4 px-4 text-xs text-slate-600 min-w-[210px] space-y-1">
                          {record.dbaContact && (
                            <div className="flex items-center gap-1.5">
                              <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span className="font-semibold text-slate-700">DBA:</span>
                              <span>{record.dbaContact}</span>
                            </div>
                          )}
                          {record.personalContact && (
                            <div className="flex items-center gap-1.5">
                              <Phone className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
                              <span className="font-semibold text-slate-700">Personal:</span>
                              <span>{record.personalContact}</span>
                            </div>
                          )}
                          {record.email && (
                            <div className="flex items-center gap-1.5">
                              <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <a
                                href={`mailto:${record.email}`}
                                className="text-[#2563EB] hover:underline break-all"
                              >
                                {record.email}
                              </a>
                            </div>
                          )}
                          {!record.dbaContact && !record.personalContact && !record.email && (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>

                        {/* Business Details & Notes */}
                        <td className="py-4 px-4 text-xs text-slate-600 min-w-[240px] max-w-xs space-y-1.5">
                          {record.businessAddress && (
                            <div className="flex items-start gap-1.5">
                              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                              <span>{record.businessAddress}</span>
                            </div>
                          )}
                          {record.notes && (
                            <p className="text-slate-600 bg-slate-50 border border-slate-200/80 rounded-lg p-2 leading-relaxed whitespace-pre-wrap">
                              {record.notes}
                            </p>
                          )}
                          {!record.businessAddress && !record.notes && (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
