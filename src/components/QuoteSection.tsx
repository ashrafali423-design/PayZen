import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Download,
  FileSpreadsheet,
  Headphones,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  Paperclip,
  Phone,
  Upload,
  X,
  Zap,
} from 'lucide-react';
import { BUSINESS_TYPES, INTEREST_OPTIONS, VOLUME_BANDS } from '../data/payzenData';
import { usePayzenStore } from '../context/PayzenStoreContext';
import {
  validateQuoteForm,
  type QuoteFormData,
  type QuoteFormErrors,
} from '../utils/estimator';
import {
  ALLOWED_UPLOAD_ACCEPT,
  buildMailtoLink,
  downloadPdfFromBase64,
  formatFileSize,
  postFormDataSubmission,
  validateClientFile,
  type SubmissionApiSuccess,
} from '../utils/submissionClient';

interface QuoteSectionProps {
  preselectedInterest: string;
  preselectedVolume: string;
  onTrackReference?: (referenceId: string) => void;
}

const BENEFITS = [
  {
    icon: FileSpreadsheet,
    title: 'Side-by-Side Statement Audit',
    description:
      'Share your volume or attach a recent statement and see exact penny-for-penny savings.',
  },
  {
    icon: CreditCard,
    title: 'Free Terminal Options & Pre-Programmed Setup',
    description:
      'Qualifying merchants can get a free Clover terminal pre-loaded with tax rules and $0 monthly fee processing.',
  },
  {
    icon: Zap,
    title: 'Fast US & Canada Underwriting & Next-Day Funding',
    description:
      'Same-day merchant approval and direct deposits to your business checking account.',
  },
  {
    icon: Headphones,
    title: 'Dedicated Onboarding Specialist',
    description:
      'Live setup support over phone, WhatsApp, or screen-share until your first transaction runs.',
  },
];

export function QuoteSection({
  preselectedInterest,
  preselectedVolume,
  onTrackReference,
}: QuoteSectionProps) {
  const { siteSettings, terminals, pricingPlans, persistSubmissionToFirestore } = usePayzenStore();

  const dynamicInterests = Array.from(
    new Set([
      ...terminals.map((t) => t.name),
      ...pricingPlans.map((p) => p.quoteInterestValue || p.title),
      ...INTEREST_OPTIONS,
    ])
  );

  const phoneDigits = siteSettings.phoneDisplay.replace(/\D/g, '') || '13474252608';
  const whatsappDigits = siteSettings.whatsappDisplay.replace(/\D/g, '') || '13474252608';
  const mapsQuery = encodeURIComponent(
    `${siteSettings.addressLine1}, ${siteSettings.addressLine2}`
  );

  const [formData, setFormData] = useState<QuoteFormData>({
    fullName: '',
    businessName: '',
    workEmail: '',
    usPhone: '',
    businessType: BUSINESS_TYPES[0],
    monthlyVolume: preselectedVolume || VOLUME_BANDS[1],
    primaryInterest: preselectedInterest || INTEREST_OPTIONS[0],
    notes: '',
  });

  const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [errors, setErrors] = useState<QuoteFormErrors>({});
  const [submittedQuote, setSubmittedQuote] = useState<{
    data: QuoteFormData;
    result: SubmissionApiSuccess;
  } | null>(null);

  useEffect(() => {
    if (preselectedInterest) {
      setFormData((prev) => ({ ...prev, primaryInterest: preselectedInterest }));
      setSubmittedQuote(null);
    }
  }, [preselectedInterest]);

  useEffect(() => {
    if (preselectedVolume) {
      setFormData((prev) => ({ ...prev, monthlyVolume: preselectedVolume }));
    }
  }, [preselectedVolume]);

  const handleFieldChange = (field: keyof QuoteFormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setSubmitError(null);
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleAddFiles = (e: ChangeEvent<HTMLInputElement>) => {
    const incoming = Array.from(e.target.files || []);
    e.target.value = '';
    if (incoming.length === 0) return;

    const nextFiles = [...attachedFiles];
    for (const file of incoming) {
      if (nextFiles.length >= 4) {
        setFileError('You can attach up to 4 files with your quote request.');
        break;
      }
      const err = validateClientFile(file);
      if (err) {
        setFileError(err);
        return;
      }
      nextFiles.push(file);
    }
    setFileError(null);
    setAttachedFiles(nextFiles);
  };

  const handleRemoveFile = (index: number) => {
    setAttachedFiles((prev) => prev.filter((_, i) => i !== index));
    setFileError(null);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitError(null);
    const validationErrors = validateQuoteForm(formData);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    try {
      const body = new FormData();
      body.append('fullName', formData.fullName);
      body.append('businessName', formData.businessName);
      body.append('workEmail', formData.workEmail);
      body.append('usPhone', formData.usPhone);
      body.append('businessType', formData.businessType);
      body.append('monthlyVolume', formData.monthlyVolume);
      body.append('primaryInterest', formData.primaryInterest);
      body.append('notes', formData.notes);

      const labels = attachedFiles.map((_, idx) => `Merchant Statement / Document ${idx + 1}`);
      body.append('documentLabels', JSON.stringify(labels));
      for (const file of attachedFiles) {
        body.append('documents', file, file.name);
      }

      const response = await postFormDataSubmission('/api/submissions/quote', body);
      if (!response.ok) {
        setSubmitError(response.error);
        return;
      }

      try {
        await persistSubmissionToFirestore({
          referenceId: response.referenceId,
          kind: 'quote',
          region: '',
          contactName: formData.fullName,
          businessName: formData.businessName,
          dbaName: '',
          businessStructure: '',
          businessType: formData.businessType,
          email: formData.workEmail,
          phone: formData.usPhone,
          stateOrProvince: '',
          monthlyVolume: formData.monthlyVolume,
          interest: formData.primaryInterest,
          hstGstNumber: '',
          notes: formData.notes,
          pdfFilename: response.pdfFilename,
          attachmentCount: response.attachmentCount,
          attachmentNames: attachedFiles.map((f) => f.name),
        });
      } catch (persistErr) {
        console.warn('Firestore quote persistence notice:', persistErr);
      }

      setSubmittedQuote({ data: formData, result: response });
    } catch {
      setSubmitError(
        'Unable to submit your quote right now. Please try again or reach us at +1 (347) 425-2608.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setSubmittedQuote(null);
    setAttachedFiles([]);
    setFileError(null);
    setSubmitError(null);
    setFormData({
      fullName: '',
      businessName: '',
      workEmail: '',
      usPhone: '',
      businessType: BUSINESS_TYPES[0],
      monthlyVolume: VOLUME_BANDS[1],
      primaryInterest: INTEREST_OPTIONS[0],
      notes: '',
    });
    setErrors({});
  };

  const buildQuoteSummaryText = (quote: { data: QuoteFormData; result: SubmissionApiSuccess }) =>
    [
      `Hello PayZen Team, I just requested a custom POS & Rate Quote.`,
      `Ref: ${quote.result.referenceId}`,
      `Name: ${quote.data.fullName}`,
      `Business: ${quote.data.businessName}`,
      `Email: ${quote.data.workEmail}`,
      `Phone: ${quote.data.usPhone}`,
      `Monthly Volume: ${quote.data.monthlyVolume}`,
      `Interest: ${quote.data.primaryInterest}`,
      `PDF Packet: ${quote.result.pdfFilename} (${quote.result.attachmentCount} file(s) attached)`,
    ].join('\n');

  return (
    <section
      id="quote"
      className="scroll-mt-16 bg-[#F8FAFC] py-16 sm:py-20 lg:py-24 border-t border-slate-200/70"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left Column: Info & Contact Details */}
          <div className="lg:col-span-5">
            <p className="text-xs font-bold tracking-[0.06em] text-[#2563EB]">
              Get Started with PayZen
            </p>
            <h2 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0F172A] leading-[1.15] [text-wrap:balance]">
              Request your custom Clover hardware &amp; rate quote.
            </h2>
            <p className="mt-4 text-base text-slate-600 leading-relaxed">
              Tell us a bit about your business and optionally attach a recent processing statement.
              We will generate your quote PDF packet and notify our specialists immediately.
            </p>

            <div className="mt-8 space-y-5">
              {BENEFITS.map((benefit) => {
                const Icon = benefit.icon;
                return (
                  <div key={benefit.title} className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 text-[#2563EB] flex items-center justify-center shrink-0 mt-0.5">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-[#0F172A]">{benefit.title}</h3>
                      <p className="mt-1 text-sm text-slate-600 leading-relaxed">
                        {benefit.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-8 pt-6 border-t border-slate-200 space-y-4">
              <a
                href={`tel:+${phoneDigits}`}
                className="flex items-center gap-3.5 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded-lg p-1 -ml-1"
              >
                <span className="w-11 h-11 rounded-xl bg-[#0B1221] text-white flex items-center justify-center shrink-0 group-hover:bg-[#1E293B] transition-colors">
                  <Phone className="w-5 h-5" aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-xs text-slate-500">Call a Specialist</span>
                  <span className="block text-base font-bold text-[#0F172A] group-hover:text-[#2563EB] transition-colors tabular-nums">
                    {siteSettings.phoneDisplay}
                  </span>
                </span>
              </a>

              <a
                href={`https://wa.me/${whatsappDigits}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3.5 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded-lg p-1 -ml-1"
              >
                <span className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0 group-hover:bg-emerald-100 transition-colors">
                  <MessageCircle className="w-5 h-5" aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-xs text-slate-500">24/7 WhatsApp Support</span>
                  <span className="block text-base font-bold text-[#0F172A] group-hover:text-emerald-700 transition-colors tabular-nums">
                    {siteSettings.whatsappDisplay}
                  </span>
                </span>
              </a>

              <a
                href={`mailto:${siteSettings.supportEmail}`}
                className="flex items-center gap-3.5 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded-lg p-1 -ml-1"
              >
                <span className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-100 text-[#2563EB] flex items-center justify-center shrink-0 group-hover:bg-blue-100 transition-colors">
                  <Mail className="w-5 h-5" aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-xs text-slate-500">Email Support</span>
                  <span className="block text-base font-bold text-[#0F172A] group-hover:text-[#2563EB] transition-colors">
                    {siteSettings.supportEmail}
                  </span>
                </span>
              </a>

              <a
                href={`https://maps.google.com/?q=${mapsQuery}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start gap-3.5 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded-lg p-1 -ml-1"
              >
                <span className="w-11 h-11 rounded-xl bg-slate-100 border border-slate-200 text-[#0F172A] flex items-center justify-center shrink-0 group-hover:bg-slate-200/70 transition-colors mt-0.5">
                  <MapPin className="w-5 h-5" aria-hidden="true" />
                </span>
                <address className="not-italic">
                  <span className="block text-xs text-slate-500">Office Address</span>
                  <span className="block text-base font-bold text-[#0F172A] group-hover:text-[#2563EB] transition-colors leading-snug">
                    {siteSettings.addressLine1}
                    <br />
                    {siteSettings.addressLine2}
                  </span>
                </address>
              </a>
            </div>
          </div>

          {/* Right Column: Interactive Quote Form Card */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs">
            {submittedQuote ? (
              <div
                data-testid="quote-confirmation"
                role="status"
                className="py-6 text-center max-w-lg mx-auto"
              >
                <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-8 h-8" aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-2xl font-bold text-[#0F172A]">
                  Quote Request Received
                </h3>
                <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                  Thank you,{' '}
                  <strong className="text-[#0F172A]">{submittedQuote.data.fullName}</strong>. Your
                  quote PDF packet for{' '}
                  <strong className="text-[#0F172A]">{submittedQuote.data.businessName}</strong> has
                  been compiled and submitted to{' '}
                  <strong className="text-[#0F172A]">PayZen</strong>.
                </p>

                <div className="mt-6 bg-[#F8FAFC] border border-slate-200 rounded-xl p-4 text-left text-xs space-y-2">
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500">Reference ID</span>
                    <span className="font-bold text-[#2563EB] tabular-nums">
                      {submittedQuote.result.referenceId}
                    </span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500">Selected Interest</span>
                    <span className="font-semibold text-[#0F172A] text-right">
                      {submittedQuote.data.primaryInterest}
                    </span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500">Monthly Volume</span>
                    <span className="font-semibold text-[#0F172A] tabular-nums">
                      {submittedQuote.data.monthlyVolume}
                    </span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500">Email</span>
                    <span className="font-semibold text-[#0F172A]">
                      {submittedQuote.data.workEmail}
                    </span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500">PDF Packet &amp; Docs</span>
                    <span className="font-semibold text-[#0F172A] tabular-nums">
                      {submittedQuote.result.pdfFilename} ({submittedQuote.result.attachmentCount}{' '}
                      attached)
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  data-testid="download-quote-pdf"
                  onClick={() =>
                    downloadPdfFromBase64(
                      submittedQuote.result.pdfBase64,
                      submittedQuote.result.pdfFilename
                    )
                  }
                  className="mt-5 w-full inline-flex items-center justify-center gap-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold px-5 py-3.5 rounded-xl transition-colors cursor-pointer"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>Download Complete Quote PDF ({submittedQuote.result.pdfFilename})</span>
                </button>

                <div className="mt-3">
                  <a
                    href={buildMailtoLink(
                      `PayZen Quote Request ${submittedQuote.result.referenceId} - ${submittedQuote.data.businessName}`,
                      buildQuoteSummaryText(submittedQuote)
                    )}
                    className="w-full inline-flex items-center justify-center gap-2 bg-[#0B1221] hover:bg-[#1E293B] text-white text-sm font-semibold px-4 py-3 rounded-xl transition-colors"
                  >
                    <Mail className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Email {siteSettings.supportEmail}</span>
                  </a>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
                  {onTrackReference && (
                    <button
                      type="button"
                      onClick={() => onTrackReference(submittedQuote.result.referenceId)}
                      className="inline-flex items-center justify-center px-4 py-2 text-sm font-semibold text-[#0F172A] border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
                    >
                      Track Live Status
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex items-center justify-center px-5 py-2 text-sm font-semibold text-[#2563EB] hover:text-[#1D4ED8] transition-colors cursor-pointer"
                  >
                    Submit Another Request
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                {submitError && (
                  <p
                    role="alert"
                    className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3"
                  >
                    {submitError}
                  </p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="quote-full-name"
                      className="block text-sm font-semibold text-[#0F172A] mb-1.5"
                    >
                      Full Name <span className="text-[#2563EB]">*</span>
                    </label>
                    <input
                      id="quote-full-name"
                      type="text"
                      autoComplete="name"
                      placeholder="Jordan Taylor"
                      value={formData.fullName}
                      onChange={(e) => handleFieldChange('fullName', e.target.value)}
                      aria-invalid={Boolean(errors.fullName)}
                      className={`w-full rounded-xl border px-4 py-3 text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] transition-colors ${
                        errors.fullName ? 'border-red-500 bg-red-50/30' : 'border-slate-200 bg-white'
                      }`}
                    />
                    {errors.fullName && (
                      <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">
                        {errors.fullName}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="quote-business-name"
                      className="block text-sm font-semibold text-[#0F172A] mb-1.5"
                    >
                      Business Name <span className="text-[#2563EB]">*</span>
                    </label>
                    <input
                      id="quote-business-name"
                      type="text"
                      autoComplete="organization"
                      placeholder="Harbor Roasters LLC"
                      value={formData.businessName}
                      onChange={(e) => handleFieldChange('businessName', e.target.value)}
                      aria-invalid={Boolean(errors.businessName)}
                      className={`w-full rounded-xl border px-4 py-3 text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] transition-colors ${
                        errors.businessName
                          ? 'border-red-500 bg-red-50/30'
                          : 'border-slate-200 bg-white'
                      }`}
                    />
                    {errors.businessName && (
                      <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">
                        {errors.businessName}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="quote-work-email"
                      className="block text-sm font-semibold text-[#0F172A] mb-1.5"
                    >
                      Email <span className="text-[#2563EB]">*</span>
                    </label>
                    <input
                      id="quote-work-email"
                      type="email"
                      autoComplete="email"
                      placeholder="jordan@example.com"
                      value={formData.workEmail}
                      onChange={(e) => handleFieldChange('workEmail', e.target.value)}
                      aria-invalid={Boolean(errors.workEmail)}
                      className={`w-full rounded-xl border px-4 py-3 text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] transition-colors ${
                        errors.workEmail
                          ? 'border-red-500 bg-red-50/30'
                          : 'border-slate-200 bg-white'
                      }`}
                    />
                    {errors.workEmail && (
                      <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">
                        {errors.workEmail}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="quote-us-phone"
                      className="block text-sm font-semibold text-[#0F172A] mb-1.5"
                    >
                      Phone Number <span className="text-[#2563EB]">*</span>
                    </label>
                    <input
                      id="quote-us-phone"
                      type="tel"
                      autoComplete="tel"
                      placeholder="(512) 555-0148"
                      value={formData.usPhone}
                      onChange={(e) => handleFieldChange('usPhone', e.target.value)}
                      aria-invalid={Boolean(errors.usPhone)}
                      className={`w-full rounded-xl border px-4 py-3 text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] transition-colors ${
                        errors.usPhone ? 'border-red-500 bg-red-50/30' : 'border-slate-200 bg-white'
                      }`}
                    />
                    {errors.usPhone && (
                      <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">
                        {errors.usPhone}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="quote-business-type"
                      className="block text-sm font-semibold text-[#0F172A] mb-1.5"
                    >
                      Business Type
                    </label>
                    <select
                      id="quote-business-type"
                      value={formData.businessType}
                      onChange={(e) => handleFieldChange('businessType', e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB]"
                    >
                      {BUSINESS_TYPES.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="quote-monthly-volume"
                      className="block text-sm font-semibold text-[#0F172A] mb-1.5"
                    >
                      Monthly Card Volume
                    </label>
                    <select
                      id="quote-monthly-volume"
                      value={formData.monthlyVolume}
                      onChange={(e) => handleFieldChange('monthlyVolume', e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB]"
                    >
                      {VOLUME_BANDS.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="quote-primary-interest"
                    className="block text-sm font-semibold text-[#0F172A] mb-1.5"
                  >
                    Primary POS Hardware or Rate Plan Interest
                  </label>
                  <select
                    id="quote-primary-interest"
                    value={formData.primaryInterest}
                    onChange={(e) => handleFieldChange('primaryInterest', e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB]"
                  >
                    {dynamicInterests.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="quote-notes"
                    className="block text-sm font-semibold text-[#0F172A] mb-1.5"
                  >
                    Number of Terminals or Specific Needs (Optional)
                  </label>
                  <textarea
                    id="quote-notes"
                    rows={3}
                    placeholder="e.g., 2 Station Duos, 3 Flex handhelds, and Dual Pricing quote..."
                    value={formData.notes}
                    onChange={(e) => handleFieldChange('notes', e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB]"
                  />
                </div>

                {/* Optional Statement / Supporting Document Upload */}
                <div>
                  <label className="block text-sm font-semibold text-[#0F172A] mb-1.5">
                    Attach Merchant Statement or Supporting Docs (Optional · PDF, JPG, PNG)
                  </label>
                  <div className="rounded-xl border border-dashed border-slate-300 bg-[#F8FAFC] p-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <p className="text-xs text-slate-600">
                        Attached files are merged into your PayZen quote PDF packet (up to 4 files,
                        10 MB each).
                      </p>
                      <label
                        htmlFor="quote-file-input"
                        className="inline-flex items-center justify-center gap-1.5 bg-white hover:bg-slate-50 border border-slate-300 text-[#0F172A] text-xs font-semibold px-3.5 py-2 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Upload className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
                        <span>Attach Files</span>
                        <input
                          id="quote-file-input"
                          data-testid="quote-file-input"
                          type="file"
                          multiple
                          accept={ALLOWED_UPLOAD_ACCEPT}
                          onChange={handleAddFiles}
                          className="sr-only"
                        />
                      </label>
                    </div>

                    {fileError && (
                      <p role="alert" className="mt-2.5 text-xs font-medium text-red-600">
                        {fileError}
                      </p>
                    )}

                    {attachedFiles.length > 0 && (
                      <ul className="mt-3 space-y-2">
                        {attachedFiles.map((file, idx) => (
                          <li
                            key={`${file.name}-${idx}`}
                            className="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs"
                          >
                            <span className="inline-flex items-center gap-2 text-[#0F172A] font-medium truncate">
                              <Paperclip className="w-3.5 h-3.5 text-[#2563EB] shrink-0" aria-hidden="true" />
                              <span className="truncate">{file.name}</span>
                              <span className="text-slate-400 shrink-0 tabular-nums">
                                ({formatFileSize(file.size)})
                              </span>
                            </span>
                            <button
                              type="button"
                              onClick={() => handleRemoveFile(idx)}
                              aria-label={`Remove ${file.name}`}
                              className="text-slate-400 hover:text-red-600 p-0.5 cursor-pointer shrink-0"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full inline-flex items-center justify-center gap-2 bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-65 text-white text-base font-semibold px-6 py-4 rounded-xl transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      <span>Generating PDF &amp; Submitting to PayZen...</span>
                    </>
                  ) : (
                    <>
                      <span>Get My Free Custom Quote</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </>
                  )}
                </button>

                <p className="text-center text-xs text-slate-500">
                  No obligation · Generates your complete PDF packet and submits to PayZen immediately.
                </p>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
