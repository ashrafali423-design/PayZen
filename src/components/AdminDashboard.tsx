import { useMemo, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Database,
  FileText,
  Inbox,
  LayoutDashboard,
  Lock,
  LogOut,
  MessageSquareQuote,
  Monitor,
  Plus,
  Save,
  Search,
  Settings,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import {
  usePayzenStore,
  type DynamicPricingPlan,
  type DynamicTerminal,
  type DynamicTestimonial,
  type SiteSettings,
  type SubmissionRecord,
  type SubmissionStatusValue,
} from '../context/PayzenStoreContext';
import type { TerminalCategory } from '../utils/estimator';
import { PayzenLogo } from './PayzenLogo';

interface AdminDashboardProps {
  onExitAdmin: () => void;
}

type AdminTab = 'overview' | 'submissions' | 'hardware' | 'pricing' | 'testimonials' | 'settings';

const STATUS_OPTIONS: { value: SubmissionStatusValue; label: string; textClass: string }[] = [
  { value: 'new', label: 'New', textClass: 'text-[#2563EB]' },
  { value: 'reviewing', label: 'Under Review', textClass: 'text-amber-700' },
  { value: 'contacted', label: 'Contacted', textClass: 'text-indigo-700' },
  { value: 'approved', label: 'Approved', textClass: 'text-emerald-700' },
  { value: 'archived', label: 'Archived', textClass: 'text-slate-500' },
];

const DEFAULT_PUBLIC_MESSAGE_BY_STATUS: Record<SubmissionStatusValue, string> = {
  new: 'Submission received and queued for PayZen specialist review.',
  reviewing: 'Your file and documents are actively being reviewed by PayZen underwriting.',
  contacted: 'A PayZen specialist has sent your custom proposal or reached out by phone/email.',
  approved: 'Approved! Your Clover POS setup and next-day funding onboarding are ready.',
  archived: 'This request has been archived. Contact support@payzenusca.com to reopen.',
};

function formatDateTime(ms: number): string {
  return new Date(ms).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function getStatusLabel(status: SubmissionStatusValue): { label: string; textClass: string } {
  return (
    STATUS_OPTIONS.find((s) => s.value === status) || {
      label: status,
      textClass: 'text-slate-600',
    }
  );
}

export function AdminDashboard({ onExitAdmin }: AdminDashboardProps) {
  const {
    user,
    authReady,
    isAdmin,
    siteSettings,
    allTerminals,
    pricingPlans,
    testimonials,
    submissions,
    isCatalogSeeded,
    signInWithGoogle,
    signOutUser,
    seedDefaultCatalog,
    saveSiteSettings,
    saveTerminal,
    deleteTerminal,
    savePricingPlan,
    deletePricingPlan,
    saveTestimonial,
    deleteTestimonial,
    updateSubmissionWorkflow,
    deleteSubmission,
  } = usePayzenStore();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [authError, setAuthError] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);

  // Submissions filters & detail editor
  const [subSearch, setSubSearch] = useState('');
  const [subKindFilter, setSubKindFilter] = useState<'all' | 'quote' | 'application'>('all');
  const [subStatusFilter, setSubStatusFilter] = useState<'all' | SubmissionStatusValue>('all');
  const [selectedSubId, setSelectedSubId] = useState<string | null>(null);
  const [draftStatus, setDraftStatus] = useState<SubmissionStatusValue>('new');
  const [draftAdminNotes, setDraftAdminNotes] = useState('');
  const [draftPublicMessage, setDraftPublicMessage] = useState('');

  // Terminal editor state
  const [editingTerminal, setEditingTerminal] = useState<DynamicTerminal | null>(null);
  const [terminalSpecsText, setTerminalSpecsText] = useState('');

  // Pricing plan editor state
  const [editingPlan, setEditingPlan] = useState<DynamicPricingPlan | null>(null);
  const [planFeaturesText, setPlanFeaturesText] = useState('');

  // Testimonial editor state
  const [editingTestimonial, setEditingTestimonial] = useState<DynamicTestimonial | null>(null);

  // Site settings draft
  const [settingsDraft, setSettingsDraft] = useState<SiteSettings>(siteSettings);
  const [settingsSynced, setSettingsSynced] = useState(false);

  if (!settingsSynced && siteSettings) {
    setSettingsDraft(siteSettings);
    setSettingsSynced(true);
  }

  const notify = (msg: string) => {
    setFeedbackBanner(msg);
    setTimeout(() => {
      setFeedbackBanner((prev) => (prev === msg ? null : prev));
    }, 4000);
  };

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setBusyAction('signin');
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Unable to sign in with Google. Please try again.'
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleSeedCatalog = async () => {
    setBusyAction('seed');
    try {
      await seedDefaultCatalog();
      notify('Default hardware catalog, pricing plans, testimonials, and settings synced to live Firestore.');
    } finally {
      setBusyAction(null);
    }
  };

  const filteredSubmissions = useMemo(() => {
    const q = subSearch.trim().toLowerCase();
    return submissions.filter((item) => {
      if (subKindFilter !== 'all' && item.kind !== subKindFilter) return false;
      if (subStatusFilter !== 'all' && item.status !== subStatusFilter) return false;
      if (!q) return true;
      return (
        item.referenceId.toLowerCase().includes(q) ||
        item.businessName.toLowerCase().includes(q) ||
        item.contactName.toLowerCase().includes(q) ||
        item.email.toLowerCase().includes(q) ||
        item.interest.toLowerCase().includes(q)
      );
    });
  }, [submissions, subSearch, subKindFilter, subStatusFilter]);

  const selectedSubmission: SubmissionRecord | null = useMemo(() => {
    if (!selectedSubId) return null;
    return submissions.find((s) => s.referenceId === selectedSubId) || null;
  }, [submissions, selectedSubId]);

  const openSubmissionDetail = (sub: SubmissionRecord) => {
    setSelectedSubId(sub.referenceId);
    setDraftStatus(sub.status);
    setDraftAdminNotes(sub.adminNotes);
    setDraftPublicMessage(DEFAULT_PUBLIC_MESSAGE_BY_STATUS[sub.status]);
  };

  const handleSaveSubmission = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedSubmission) return;
    setBusyAction('save-sub');
    try {
      await updateSubmissionWorkflow(
        selectedSubmission.referenceId,
        draftStatus,
        draftAdminNotes,
        draftPublicMessage || DEFAULT_PUBLIC_MESSAGE_BY_STATUS[draftStatus]
      );
      notify(`Updated ${selectedSubmission.referenceId} status to ${getStatusLabel(draftStatus).label}.`);
    } finally {
      setBusyAction(null);
    }
  };

  const handleDeleteSubmission = async (refId: string) => {
    setBusyAction(`del-sub-${refId}`);
    try {
      await deleteSubmission(refId);
      if (selectedSubId === refId) setSelectedSubId(null);
      notify(`Deleted record ${refId}.`);
    } finally {
      setBusyAction(null);
    }
  };

  const startNewTerminal = () => {
    const next: DynamicTerminal = {
      id: `clover-device-${Date.now().toString(36)}`,
      name: '',
      category: 'countertop',
      kicker: 'Countertop · Clover POS',
      description: '',
      image: '/assets/clover/clover-station-duo.png',
      imageAlt: 'Clover POS terminal',
      specs: [''],
      connectivity: 'Ethernet · Wi-Fi',
      idealFor: '',
      sortOrder: allTerminals.length,
      active: true,
    };
    setEditingTerminal(next);
    setTerminalSpecsText('');
  };

  const startEditTerminal = (t: DynamicTerminal) => {
    setEditingTerminal({ ...t });
    setTerminalSpecsText(t.specs.join('\n'));
  };

  const handleSaveTerminal = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingTerminal || !editingTerminal.name.trim()) return;
    setBusyAction('save-terminal');
    try {
      const specs = terminalSpecsText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);
      await saveTerminal({ ...editingTerminal, specs });
      notify(`Saved "${editingTerminal.name}" to the live hardware catalog.`);
      setEditingTerminal(null);
    } finally {
      setBusyAction(null);
    }
  };

  const startNewPlan = () => {
    const next: DynamicPricingPlan = {
      id: `plan-${Date.now().toString(36)}`,
      title: '',
      subtitle: '',
      badge: '',
      featured: false,
      rateHeadline: '',
      rateSubcopy: '',
      highlightLine: '$0 Monthly Fee',
      features: [],
      bestFor: '',
      ctaLabel: 'Request Custom Quote',
      quoteInterestValue: '',
      sortOrder: pricingPlans.length,
    };
    setEditingPlan(next);
    setPlanFeaturesText('');
  };

  const startEditPlan = (p: DynamicPricingPlan) => {
    setEditingPlan({ ...p });
    setPlanFeaturesText(p.features.join('\n'));
  };

  const handleSavePlan = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingPlan || !editingPlan.title.trim()) return;
    setBusyAction('save-plan');
    try {
      const features = planFeaturesText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);
      await savePricingPlan({
        ...editingPlan,
        quoteInterestValue: editingPlan.quoteInterestValue.trim() || editingPlan.title.trim(),
        features,
      });
      notify(`Saved pricing plan "${editingPlan.title}".`);
      setEditingPlan(null);
    } finally {
      setBusyAction(null);
    }
  };

  const startNewTestimonial = () => {
    setEditingTestimonial({
      id: `testimonial-${Date.now().toString(36)}`,
      metric: '',
      quote: '',
      author: '',
      role: '',
      sortOrder: testimonials.length,
    });
  };

  const handleSaveTestimonial = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingTestimonial || !editingTestimonial.author.trim()) return;
    setBusyAction('save-testimonial');
    try {
      await saveTestimonial(editingTestimonial);
      notify(`Saved testimonial from ${editingTestimonial.author}.`);
      setEditingTestimonial(null);
    } finally {
      setBusyAction(null);
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setBusyAction('save-settings');
    try {
      await saveSiteSettings(settingsDraft);
      notify('Live site settings updated across the website.');
    } finally {
      setBusyAction(null);
    }
  };

  // Gate 1: Auth loading
  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="text-sm font-medium text-slate-600">Checking PayZen session...</div>
      </div>
    );
  }

  // Gate 2: Not signed in
  if (!user) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-between p-6">
        <div className="max-w-7xl w-full mx-auto flex items-center justify-between">
          <PayzenLogo variant="light" />
          <button
            type="button"
            onClick={onExitAdmin}
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-[#0F172A] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Live Website</span>
          </button>
        </div>

        <div className="max-w-md w-full mx-auto bg-white border border-slate-200 rounded-2xl p-8">
          <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-100 text-[#2563EB] flex items-center justify-center">
            <Lock className="w-5 h-5" aria-hidden="true" />
          </div>
          <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-[#0F172A]">
            PayZen Admin Portal
          </h1>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Sign in with your authorized Google account to manage incoming quotes, US &amp; Canada
            merchant applications, Clover hardware listings, rates, and live site settings.
          </p>

          {authError && (
            <p
              role="alert"
              className="mt-4 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5"
            >
              {authError}
            </p>
          )}

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={busyAction === 'signin'}
            data-testid="admin-google-signin"
            className="mt-6 w-full inline-flex items-center justify-center gap-2.5 bg-[#0B1221] hover:bg-[#1E293B] disabled:opacity-60 text-white text-sm font-semibold px-5 py-3.5 rounded-xl transition-colors cursor-pointer"
          >
            <span>{busyAction === 'signin' ? 'Signing in...' : 'Sign in with Google'}</span>
          </button>
        </div>

        <p className="text-center text-xs text-slate-400">
          Authorized PayZen Merchant Services administrators only.
        </p>
      </div>
    );
  }

  // Gate 3: Signed in, but not an authorized admin
  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 text-center">
          <div className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-[#0F172A]">Admin Access Required</h1>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Signed in as <strong className="text-[#0F172A]">{user.email}</strong>, which does not
            have PayZen administrator privileges.
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={onExitAdmin}
              className="px-4 py-2.5 text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg cursor-pointer"
            >
              Return to Website
            </button>
            <button
              type="button"
              onClick={() => void signOutUser()}
              className="px-4 py-2.5 text-sm font-semibold text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  const NAV_ITEMS: { id: AdminTab; label: string; icon: typeof LayoutDashboard; count?: number }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'submissions', label: 'Submissions', icon: Inbox, count: submissions.length },
    { id: 'hardware', label: 'Hardware Catalog', icon: Monitor, count: allTerminals.length },
    { id: 'pricing', label: 'Pricing Plans', icon: CreditCard, count: pricingPlans.length },
    { id: 'testimonials', label: 'Testimonials', icon: MessageSquareQuote, count: testimonials.length },
    { id: 'settings', label: 'Site Settings', icon: Settings },
  ];

  const tabTitles: Record<AdminTab, string> = {
    overview: 'Overview',
    submissions: 'Quotes & Merchant Applications',
    hardware: 'Clover Hardware Catalog',
    pricing: 'Processing Pricing Plans',
    testimonials: 'Merchant Testimonials',
    settings: 'Live Site Settings',
  };

  const newSubmissionsCount = submissions.filter((s) => s.status === 'new').length;
  const appCount = submissions.filter((s) => s.kind === 'application').length;
  const quoteCount = submissions.filter((s) => s.kind === 'quote').length;
  const activeTerminalsCount = allTerminals.filter((t) => t.active).length;

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col lg:flex-row">
      {/* Sidebar (256px) */}
      <aside className="lg:w-64 shrink-0 bg-[#081122] text-slate-300 border-b lg:border-b-0 lg:border-r border-white/10 flex flex-col">
        <div className="h-16 px-5 flex items-center justify-between border-b border-white/10">
          <PayzenLogo variant="dark" />
        </div>

        <nav aria-label="Admin Navigation" className="p-3 flex lg:flex-col gap-1 overflow-x-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  if (item.id === 'settings') {
                    setSettingsDraft(siteSettings);
                  }
                }}
                className={`flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#2563EB] text-white font-semibold'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </span>
                {typeof item.count === 'number' && (
                  <span
                    className={`text-xs tabular-nums ${active ? 'text-blue-100' : 'text-slate-500'}`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="hidden lg:block mt-auto p-4 border-t border-white/10 text-xs text-slate-400 space-y-2">
          <p className="truncate font-medium text-slate-200">{user.email}</p>
          <button
            type="button"
            onClick={() => void signOutUser()}
            className="inline-flex items-center gap-1.5 text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: Breadcrumb left, 1-2 actions right */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2 text-sm min-w-0">
            <span className="text-slate-400 whitespace-nowrap">PayZen Admin</span>
            <span className="text-slate-300" aria-hidden="true">
              /
            </span>
            <h1 className="font-bold text-[#0F172A] truncate">{tabTitles[activeTab]}</h1>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onExitAdmin}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0F172A] bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>View Live Site</span>
            </button>
            <button
              type="button"
              onClick={() => void signOutUser()}
              className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-600 hover:text-[#0F172A] rounded-lg cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {feedbackBanner && (
            <div
              role="status"
              className="flex items-center gap-2.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium px-4 py-3 rounded-xl"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{feedbackBanner}</span>
            </div>
          )}

          {!isCatalogSeeded && (
            <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <Database className="w-5 h-5 text-[#2563EB] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h2 className="text-sm font-bold text-[#0F172A]">
                    Initialize Live Catalog in Firestore
                  </h2>
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                    Your storefront is currently using built-in defaults. Sync all 9 Clover
                    terminals, 3 pricing plans, testimonials, and site settings into Firestore so
                    every edit persists and updates live.
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={busyAction === 'seed'}
                onClick={() => void handleSeedCatalog()}
                className="inline-flex items-center justify-center gap-2 bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 text-white text-xs font-semibold px-4 py-2.5 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Database className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{busyAction === 'seed' ? 'Syncing...' : 'Sync Defaults to Database'}</span>
              </button>
            </div>
          )}

          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs font-medium text-slate-500">Total Submissions</p>
                  <p className="mt-2 text-3xl font-extrabold text-[#0F172A] tabular-nums">
                    {submissions.length}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 tabular-nums">
                    {newSubmissionsCount} new awaiting review
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs font-medium text-slate-500">Merchant Applications</p>
                  <p className="mt-2 text-3xl font-extrabold text-[#0F172A] tabular-nums">
                    {appCount}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">US &amp; Canada onboarding</p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs font-medium text-slate-500">Quote Requests</p>
                  <p className="mt-2 text-3xl font-extrabold text-[#0F172A] tabular-nums">
                    {quoteCount}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">Custom hardware &amp; rate quotes</p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs font-medium text-slate-500">Active POS Terminals</p>
                  <p className="mt-2 text-3xl font-extrabold text-[#0F172A] tabular-nums">
                    {activeTerminalsCount}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 tabular-nums">
                    {siteSettings.creditMarkupPercent}% default credit markup
                  </p>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
                  <h2 className="text-sm font-bold text-[#0F172A]">Recent Submissions</h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('submissions')}
                    className="text-xs font-semibold text-[#2563EB] hover:text-[#1D4ED8] cursor-pointer"
                  >
                    Manage All
                  </button>
                </div>
                {submissions.length === 0 ? (
                  <div className="p-8 text-center text-sm text-slate-500">
                    No quote requests or merchant applications saved yet. New submissions from your
                    website will appear here in real time.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500">
                        <tr>
                          <th className="py-3 px-4">Reference</th>
                          <th className="py-3 px-4">Business</th>
                          <th className="py-3 px-4">Type</th>
                          <th className="py-3 px-4">Interest</th>
                          <th className="py-3 px-4">Status</th>
                          <th className="py-3 px-4 text-right">Submitted</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {submissions.slice(0, 8).map((sub) => {
                          const st = getStatusLabel(sub.status);
                          return (
                            <tr
                              key={sub.referenceId}
                              onClick={() => {
                                openSubmissionDetail(sub);
                                setActiveTab('submissions');
                              }}
                              className="hover:bg-slate-50 cursor-pointer transition-colors"
                            >
                              <td className="py-3 px-4 font-mono text-xs font-semibold text-[#2563EB] tabular-nums whitespace-nowrap">
                                {sub.referenceId}
                              </td>
                              <td className="py-3 px-4 font-medium text-[#0F172A]">
                                {sub.businessName}
                              </td>
                              <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                                {sub.kind === 'application'
                                  ? `Application (${sub.region.toUpperCase() || 'US'})`
                                  : 'Quote'}
                              </td>
                              <td className="py-3 px-4 text-xs text-slate-600 truncate max-w-[200px]">
                                {sub.interest}
                              </td>
                              <td className={`py-3 px-4 text-xs font-semibold whitespace-nowrap ${st.textClass}`}>
                                {st.label}
                              </td>
                              <td className="py-3 px-4 text-xs text-slate-500 text-right tabular-nums whitespace-nowrap">
                                {formatDateTime(sub.createdAtMs)}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: SUBMISSIONS & LEADS */}
          {activeTab === 'submissions' && (
            <div className="space-y-4">
              <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                  <Search
                    className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={subSearch}
                    onChange={(e) => setSubSearch(e.target.value)}
                    placeholder="Search reference ID, business, owner, or email..."
                    className="w-full rounded-lg border border-slate-200 pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB]"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                    {(['all', 'application', 'quote'] as const).map((k) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setSubKindFilter(k)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer transition-colors ${
                          subKindFilter === k
                            ? 'bg-white text-[#0F172A] shadow-xs font-semibold'
                            : 'text-slate-600 hover:text-[#0F172A]'
                        }`}
                      >
                        {k === 'all' ? 'All' : k === 'application' ? 'Applications' : 'Quotes'}
                      </button>
                    ))}
                  </div>

                  <select
                    aria-label="Filter by status"
                    value={subStatusFilter}
                    onChange={(e) =>
                      setSubStatusFilter(e.target.value as 'all' | SubmissionStatusValue)
                    }
                    className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-[#0F172A]"
                  >
                    <option value="all">All Statuses</option>
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
                  {filteredSubmissions.length === 0 ? (
                    <div className="p-10 text-center text-sm text-slate-500">
                      No submissions match the current filter.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500">
                          <tr>
                            <th className="py-3 px-4">Reference &amp; Business</th>
                            <th className="py-3 px-4">Type</th>
                            <th className="py-3 px-4">Status</th>
                            <th className="py-3 px-4 text-right">Date</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {filteredSubmissions.map((sub) => {
                            const st = getStatusLabel(sub.status);
                            const isSelected = selectedSubId === sub.referenceId;
                            return (
                              <tr
                                key={sub.referenceId}
                                onClick={() => openSubmissionDetail(sub)}
                                className={`cursor-pointer transition-colors ${
                                  isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                                }`}
                              >
                                <td className="py-3 px-4">
                                  <p className="font-mono text-xs font-semibold text-[#2563EB] tabular-nums">
                                    {sub.referenceId}
                                  </p>
                                  <p className="font-semibold text-[#0F172A] text-sm">
                                    {sub.businessName}
                                  </p>
                                  <p className="text-xs text-slate-500">
                                    {sub.contactName} · {sub.email}
                                  </p>
                                </td>
                                <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                                  {sub.kind === 'application'
                                    ? `App (${sub.region.toUpperCase() || 'US'})`
                                    : 'Quote'}
                                  <span className="block text-slate-400 tabular-nums">
                                    {sub.attachmentCount} doc(s)
                                  </span>
                                </td>
                                <td className={`py-3 px-4 text-xs font-semibold whitespace-nowrap ${st.textClass}`}>
                                  {st.label}
                                </td>
                                <td className="py-3 px-4 text-xs text-slate-500 text-right tabular-nums whitespace-nowrap">
                                  {formatDateTime(sub.createdAtMs)}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Submission Detail & Status Update Panel */}
                <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5">
                  {!selectedSubmission ? (
                    <div className="py-10 text-center text-sm text-slate-500">
                      <FileText className="w-8 h-8 text-slate-300 mx-auto mb-2" aria-hidden="true" />
                      Select a quote or application from the table to inspect details and update its
                      live merchant status.
                    </div>
                  ) : (
                    <form onSubmit={handleSaveSubmission} className="space-y-4">
                      <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-200">
                        <div>
                          <p className="font-mono text-xs font-bold text-[#2563EB] tabular-nums">
                            {selectedSubmission.referenceId}
                          </p>
                          <h3 className="text-lg font-bold text-[#0F172A]">
                            {selectedSubmission.businessName}
                          </h3>
                          <p className="text-xs text-slate-500">
                            {selectedSubmission.contactName} · {selectedSubmission.phone}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleDeleteSubmission(selectedSubmission.referenceId)}
                          disabled={busyAction === `del-sub-${selectedSubmission.referenceId}`}
                          aria-label={`Delete ${selectedSubmission.referenceId}`}
                          className="p-2 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs">
                        <div>
                          <dt className="text-slate-500">Email</dt>
                          <dd className="font-medium text-[#0F172A] break-all">
                            {selectedSubmission.email}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-slate-500">Monthly Volume</dt>
                          <dd className="font-medium text-[#0F172A] tabular-nums">
                            {selectedSubmission.monthlyVolume}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-slate-500">Interest / Hardware</dt>
                          <dd className="font-medium text-[#0F172A]">
                            {selectedSubmission.interest}
                          </dd>
                        </div>
                        {selectedSubmission.stateOrProvince && (
                          <div>
                            <dt className="text-slate-500">Region</dt>
                            <dd className="font-medium text-[#0F172A]">
                              {selectedSubmission.stateOrProvince} (
                              {selectedSubmission.region.toUpperCase()})
                            </dd>
                          </div>
                        )}
                        {selectedSubmission.businessStructure && (
                          <div>
                            <dt className="text-slate-500">Structure</dt>
                            <dd className="font-medium text-[#0F172A]">
                              {selectedSubmission.businessStructure}
                            </dd>
                          </div>
                        )}
                        {selectedSubmission.hstGstNumber && (
                          <div>
                            <dt className="text-slate-500">HST / GST</dt>
                            <dd className="font-medium text-[#0F172A] tabular-nums">
                              {selectedSubmission.hstGstNumber}
                            </dd>
                          </div>
                        )}
                      </dl>

                      {selectedSubmission.notes && (
                        <div className="text-xs pt-2 border-t border-slate-100">
                          <p className="text-slate-500 font-medium">Applicant Notes</p>
                          <p className="mt-1 text-slate-700 leading-relaxed">
                            {selectedSubmission.notes}
                          </p>
                        </div>
                      )}

                      {selectedSubmission.attachmentNames.length > 0 && (
                        <div className="text-xs pt-2 border-t border-slate-100">
                          <p className="text-slate-500 font-medium">
                            Attached Documents ({selectedSubmission.attachmentCount})
                          </p>
                          <ul className="mt-1 space-y-1 text-slate-700">
                            {selectedSubmission.attachmentNames.map((name, i) => (
                              <li key={`${name}-${i}`} className="truncate">
                                {i + 1}. {name}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      <div className="pt-3 border-t border-slate-200 space-y-3">
                        <div>
                          <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                            Workflow Status
                          </label>
                          <select
                            value={draftStatus}
                            onChange={(e) => {
                              const next = e.target.value as SubmissionStatusValue;
                              setDraftStatus(next);
                              setDraftPublicMessage(DEFAULT_PUBLIC_MESSAGE_BY_STATUS[next]);
                            }}
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                          >
                            {STATUS_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                            Public Tracker Update Message (Visible to Merchant by Ref ID)
                          </label>
                          <textarea
                            rows={2}
                            maxLength={300}
                            value={draftPublicMessage}
                            onChange={(e) => setDraftPublicMessage(e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                            Internal Admin Notes (Private)
                          </label>
                          <textarea
                            rows={3}
                            maxLength={1500}
                            value={draftAdminNotes}
                            onChange={(e) => setDraftAdminNotes(e.target.value)}
                            placeholder="Underwriting notes, call logs, terminal shipping details..."
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                          />
                        </div>

                        <button
                          type="submit"
                          disabled={busyAction === 'save-sub'}
                          className="w-full inline-flex items-center justify-center gap-2 bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 text-white text-sm font-semibold px-4 py-2.5 rounded-lg transition-colors cursor-pointer"
                        >
                          <Save className="w-4 h-4" aria-hidden="true" />
                          <span>
                            {busyAction === 'save-sub' ? 'Saving...' : 'Save & Update Live Tracker'}
                          </span>
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: HARDWARE CATALOG */}
          {activeTab === 'hardware' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-4">
                <p className="text-sm text-slate-600">
                  Changes sync immediately to the live Clover hardware showcase, quote form, and
                  footer links.
                </p>
                <button
                  type="button"
                  onClick={startNewTerminal}
                  className="inline-flex items-center gap-1.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold px-4 py-2.5 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Add Terminal</span>
                </button>
              </div>

              {editingTerminal && (
                <form
                  onSubmit={handleSaveTerminal}
                  className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
                >
                  <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                    <h3 className="text-base font-bold text-[#0F172A]">
                      {editingTerminal.name ? `Edit ${editingTerminal.name}` : 'New POS Terminal'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setEditingTerminal(null)}
                      className="text-xs font-semibold text-slate-500 hover:text-[#0F172A] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                        Device Name *
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={100}
                        value={editingTerminal.name}
                        onChange={(e) =>
                          setEditingTerminal({ ...editingTerminal, name: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                        Category
                      </label>
                      <select
                        value={editingTerminal.category}
                        onChange={(e) =>
                          setEditingTerminal({
                            ...editingTerminal,
                            category: e.target.value as TerminalCategory,
                          })
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                      >
                        <option value="countertop">Countertop</option>
                        <option value="handheld">Handheld &amp; Mobile</option>
                        <option value="kiosk">Self-Service Kiosk</option>
                        <option value="kitchen">Kitchen Display</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                        Short Kicker
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={100}
                        value={editingTerminal.kicker}
                        onChange={(e) =>
                          setEditingTerminal({ ...editingTerminal, kicker: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                      Description *
                    </label>
                    <textarea
                      rows={2}
                      required
                      maxLength={500}
                      value={editingTerminal.description}
                      onChange={(e) =>
                        setEditingTerminal({ ...editingTerminal, description: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                        Image Path / URL
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={300}
                        value={editingTerminal.image}
                        onChange={(e) =>
                          setEditingTerminal({ ...editingTerminal, image: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                        Connectivity
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={140}
                        value={editingTerminal.connectivity}
                        onChange={(e) =>
                          setEditingTerminal({ ...editingTerminal, connectivity: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                        Best Suited For
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={200}
                        value={editingTerminal.idealFor}
                        onChange={(e) =>
                          setEditingTerminal({ ...editingTerminal, idealFor: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div className="flex items-end gap-4">
                      <div className="flex-1">
                        <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                          Sort Order
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={999}
                          value={editingTerminal.sortOrder}
                          onChange={(e) =>
                            setEditingTerminal({
                              ...editingTerminal,
                              sortOrder: Number(e.target.value),
                            })
                          }
                          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
                        />
                      </div>
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#0F172A] pb-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editingTerminal.active}
                          onChange={(e) =>
                            setEditingTerminal({ ...editingTerminal, active: e.target.checked })
                          }
                          className="rounded border-slate-300"
                        />
                        <span>Visible</span>
                      </label>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                      Key Features (one per line, up to 12)
                    </label>
                    <textarea
                      rows={4}
                      value={terminalSpecsText}
                      onChange={(e) => setTerminalSpecsText(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingTerminal(null)}
                      className="px-4 py-2 text-xs font-semibold text-slate-600 border border-slate-300 rounded-lg cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={busyAction === 'save-terminal'}
                      className="inline-flex items-center gap-1.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold px-4 py-2 rounded-lg cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{busyAction === 'save-terminal' ? 'Saving...' : 'Save Terminal'}</span>
                    </button>
                  </div>
                </form>
              )}

              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500">
                      <tr>
                        <th className="py-3 px-4">Order</th>
                        <th className="py-3 px-4">Device</th>
                        <th className="py-3 px-4">Category</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {allTerminals.map((t) => (
                        <tr key={t.id} className="hover:bg-slate-50">
                          <td className="py-3 px-4 text-xs text-slate-500 tabular-nums">
                            {t.sortOrder}
                          </td>
                          <td className="py-3 px-4">
                            <p className="font-semibold text-[#0F172A]">{t.name}</p>
                            <p className="text-xs text-slate-500">{t.kicker}</p>
                          </td>
                          <td className="py-3 px-4 text-xs capitalize text-slate-600">
                            {t.category}
                          </td>
                          <td className="py-3 px-4 text-xs font-semibold">
                            <span className={t.active ? 'text-emerald-700' : 'text-slate-400'}>
                              {t.active ? 'Live' : 'Hidden'}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap space-x-3">
                            <button
                              type="button"
                              onClick={() => startEditTerminal(t)}
                              className="text-xs font-semibold text-[#2563EB] hover:text-[#1D4ED8] cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                void deleteTerminal(t.id).then(() => notify(`Deleted ${t.name}.`))
                              }
                              className="text-xs font-semibold text-slate-400 hover:text-red-600 cursor-pointer"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: PRICING PLANS */}
          {activeTab === 'pricing' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-4">
                <p className="text-sm text-slate-600">
                  Manage merchant processing plans shown on your public pricing section.
                </p>
                <button
                  type="button"
                  onClick={startNewPlan}
                  className="inline-flex items-center gap-1.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold px-4 py-2.5 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Add Plan</span>
                </button>
              </div>

              {editingPlan && (
                <form
                  onSubmit={handleSavePlan}
                  className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
                >
                  <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                    <h3 className="text-base font-bold text-[#0F172A]">
                      {editingPlan.title ? `Edit ${editingPlan.title}` : 'New Pricing Plan'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setEditingPlan(null)}
                      className="text-xs font-semibold text-slate-500 hover:text-[#0F172A] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                        Plan Title *
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={100}
                        value={editingPlan.title}
                        onChange={(e) => setEditingPlan({ ...editingPlan, title: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                        Rate Headline *
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={60}
                        value={editingPlan.rateHeadline}
                        onChange={(e) =>
                          setEditingPlan({ ...editingPlan, rateHeadline: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                        Badge (Optional)
                      </label>
                      <input
                        type="text"
                        maxLength={40}
                        value={editingPlan.badge}
                        onChange={(e) => setEditingPlan({ ...editingPlan, badge: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                        Subtitle *
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={160}
                        value={editingPlan.subtitle}
                        onChange={(e) =>
                          setEditingPlan({ ...editingPlan, subtitle: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                        Highlight Line *
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={160}
                        value={editingPlan.highlightLine}
                        onChange={(e) =>
                          setEditingPlan({ ...editingPlan, highlightLine: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                        Rate Subcopy *
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={200}
                        value={editingPlan.rateSubcopy}
                        onChange={(e) =>
                          setEditingPlan({ ...editingPlan, rateSubcopy: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                        Best For *
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={220}
                        value={editingPlan.bestFor}
                        onChange={(e) =>
                          setEditingPlan({ ...editingPlan, bestFor: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                        Button CTA Label *
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={80}
                        value={editingPlan.ctaLabel}
                        onChange={(e) =>
                          setEditingPlan({ ...editingPlan, ctaLabel: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                        Sort Order
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={999}
                        value={editingPlan.sortOrder}
                        onChange={(e) =>
                          setEditingPlan({ ...editingPlan, sortOrder: Number(e.target.value) })
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
                      />
                    </div>
                    <div className="flex items-end pb-2.5">
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#0F172A] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editingPlan.featured}
                          onChange={(e) =>
                            setEditingPlan({ ...editingPlan, featured: e.target.checked })
                          }
                          className="rounded border-slate-300"
                        />
                        <span>Highlight Dark Featured Card</span>
                      </label>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                      Plan Features (one per line, up to 10)
                    </label>
                    <textarea
                      rows={4}
                      value={planFeaturesText}
                      onChange={(e) => setPlanFeaturesText(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingPlan(null)}
                      className="px-4 py-2 text-xs font-semibold text-slate-600 border border-slate-300 rounded-lg cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={busyAction === 'save-plan'}
                      className="inline-flex items-center gap-1.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold px-4 py-2 rounded-lg cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{busyAction === 'save-plan' ? 'Saving...' : 'Save Plan'}</span>
                    </button>
                  </div>
                </form>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {pricingPlans.map((p) => (
                  <div
                    key={p.id}
                    className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <p className="text-xs text-slate-500">
                        Order {p.sortOrder}
                        {p.featured ? ' · Featured' : ''}
                      </p>
                      <h3 className="mt-1 text-base font-bold text-[#0F172A]">{p.title}</h3>
                      <p className="mt-1 text-xl font-extrabold text-[#2563EB] tabular-nums">
                        {p.rateHeadline}
                      </p>
                      <p className="mt-1 text-xs text-slate-600">{p.highlightLine}</p>
                    </div>
                    <div className="flex items-center gap-3 pt-3 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => startEditPlan(p)}
                        className="text-xs font-semibold text-[#2563EB] hover:text-[#1D4ED8] cursor-pointer"
                      >
                        Edit Plan
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void deletePricingPlan(p.id).then(() => notify(`Deleted ${p.title}.`))
                        }
                        className="text-xs font-semibold text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 5: TESTIMONIALS */}
          {activeTab === 'testimonials' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-4">
                <p className="text-sm text-slate-600">
                  Publish and edit verified merchant reviews in real time.
                </p>
                <button
                  type="button"
                  onClick={startNewTestimonial}
                  className="inline-flex items-center gap-1.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold px-4 py-2.5 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Add Testimonial</span>
                </button>
              </div>

              {editingTestimonial && (
                <form
                  onSubmit={handleSaveTestimonial}
                  className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                        Result Headline *
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={80}
                        value={editingTestimonial.metric}
                        onChange={(e) =>
                          setEditingTestimonial({ ...editingTestimonial, metric: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                        Author Name *
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={100}
                        value={editingTestimonial.author}
                        onChange={(e) =>
                          setEditingTestimonial({ ...editingTestimonial, author: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                        Role &amp; Business *
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={160}
                        value={editingTestimonial.role}
                        onChange={(e) =>
                          setEditingTestimonial({ ...editingTestimonial, role: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                      Quote *
                    </label>
                    <textarea
                      rows={3}
                      required
                      maxLength={600}
                      value={editingTestimonial.quote}
                      onChange={(e) =>
                        setEditingTestimonial({ ...editingTestimonial, quote: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingTestimonial(null)}
                      className="px-4 py-2 text-xs font-semibold text-slate-600 border border-slate-300 rounded-lg cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={busyAction === 'save-testimonial'}
                      className="inline-flex items-center gap-1.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold px-4 py-2 rounded-lg cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {busyAction === 'save-testimonial' ? 'Saving...' : 'Save Testimonial'}
                      </span>
                    </button>
                  </div>
                </form>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {testimonials.map((t) => (
                  <div
                    key={t.id}
                    className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <p className="text-xs font-bold text-[#2563EB]">{t.metric}</p>
                      <p className="mt-2 text-xs text-slate-600 leading-relaxed">{t.quote}</p>
                      <p className="mt-3 text-sm font-bold text-[#0F172A]">{t.author}</p>
                      <p className="text-xs text-slate-500">{t.role}</p>
                    </div>
                    <div className="flex items-center gap-3 pt-3 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => setEditingTestimonial({ ...t })}
                        className="text-xs font-semibold text-[#2563EB] hover:text-[#1D4ED8] cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void deleteTestimonial(t.id).then(() =>
                            notify(`Deleted testimonial from ${t.author}.`)
                          )
                        }
                        className="text-xs font-semibold text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 6: SITE SETTINGS */}
          {activeTab === 'settings' && (
            <form
              onSubmit={handleSaveSettings}
              className="bg-white border border-slate-200 rounded-xl p-6 space-y-6 max-w-3xl"
            >
              <div>
                <h2 className="text-base font-bold text-[#0F172A]">Hero &amp; Announcement</h2>
                <div className="mt-4 space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                      Optional Top Announcement Banner (leave blank to hide)
                    </label>
                    <input
                      type="text"
                      maxLength={200}
                      placeholder="e.g., Limited-Time Offer: Free Clover Flex placement for new US & Canada accounts"
                      value={settingsDraft.announcementBanner}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, announcementBanner: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                      Hero Eyebrow
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={140}
                      value={settingsDraft.heroEyebrow}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, heroEyebrow: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                        Headline Line 1
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={80}
                        value={settingsDraft.heroTitleLine1}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, heroTitleLine1: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                        Headline Line 2
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={80}
                        value={settingsDraft.heroTitleLine2}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, heroTitleLine2: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                      Hero Subtitle
                    </label>
                    <textarea
                      rows={2}
                      required
                      maxLength={400}
                      value={settingsDraft.heroSubtitle}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, heroSubtitle: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-5 border-t border-slate-200">
                <h2 className="text-base font-bold text-[#0F172A]">
                  Contact Information &amp; Calculator Rates
                </h2>
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                      Phone Display
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={40}
                      value={settingsDraft.phoneDisplay}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, phoneDisplay: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                      24/7 WhatsApp Display
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={40}
                      value={settingsDraft.whatsappDisplay}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, whatsappDisplay: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                      Support Email
                    </label>
                    <input
                      type="email"
                      required
                      maxLength={160}
                      value={settingsDraft.supportEmail}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, supportEmail: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                      Credit Markup % (Live Calculator)
                    </label>
                    <input
                      type="number"
                      step="0.05"
                      min="0.05"
                      max="5"
                      required
                      value={settingsDraft.creditMarkupPercent}
                      onChange={(e) =>
                        setSettingsDraft({
                          ...settingsDraft,
                          creditMarkupPercent: Number(e.target.value),
                        })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                      Address Line 1
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={120}
                      value={settingsDraft.addressLine1}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, addressLine1: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                      Address Line 2 (City, State ZIP)
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={120}
                      value={settingsDraft.addressLine2}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, addressLine2: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                      Minimum Monthly Volume ($)
                    </label>
                    <input
                      type="number"
                      step="500"
                      min="500"
                      max="100000"
                      required
                      value={settingsDraft.minMonthlyVolume}
                      onChange={(e) =>
                        setSettingsDraft({
                          ...settingsDraft,
                          minMonthlyVolume: Number(e.target.value),
                        })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 flex justify-end">
                <button
                  type="submit"
                  disabled={busyAction === 'save-settings'}
                  className="inline-flex items-center gap-2 bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 text-white text-sm font-semibold px-5 py-2.5 rounded-lg transition-colors cursor-pointer"
                >
                  <Save className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {busyAction === 'save-settings' ? 'Publishing...' : 'Publish Live Settings'}
                  </span>
                </button>
              </div>
            </form>
          )}
        </main>
      </div>
    </div>
  );
}
