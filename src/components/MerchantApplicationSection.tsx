import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Download,
  FileCheck2,
  Loader2,
  Mail,
  MessageCircle,
  Paperclip,
  Phone,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import {
  BUSINESS_STRUCTURES,
  CANADA_PROVINCES,
  CLOVER_TERMINALS,
  MERCHANT_REQUIRED_DOCS,
  US_STATES,
  VOLUME_BANDS,
} from '../data/payzenData';
import {
  validateMerchantApplication,
  type MerchantApplicationData,
  type MerchantApplicationErrors,
  type MerchantRegion,
} from '../utils/estimator';
import {
  ALLOWED_UPLOAD_ACCEPT,
  buildMailtoLink,
  buildWhatsAppLink,
  downloadPdfFromBase64,
  formatFileSize,
  postFormDataSubmission,
  validateClientFile,
  type SubmissionApiSuccess,
} from '../utils/submissionClient';
import { usePayzenStore } from '../context/PayzenStoreContext';

interface MerchantApplicationSectionProps {
  preselectedHardware?: string;
  onTrackReference?: (referenceId: string) => void;
}

const DEFAULT_HARDWARE_OPTIONS = [
  ...CLOVER_TERMINALS.map((terminal) => terminal.name),
  'Multiple Terminals / Not Sure Yet',
];

function getInitialHardware(preselected?: string): string {
  if (preselected && DEFAULT_HARDWARE_OPTIONS.includes(preselected)) {
    return preselected;
  }
  return 'Clover Station Duo';
}

export function MerchantApplicationSection({
  preselectedHardware,
  onTrackReference,
}: MerchantApplicationSectionProps) {
  const { terminals, persistSubmissionToFirestore } = usePayzenStore();
  const HARDWARE_OPTIONS = Array.from(
    new Set([
      ...terminals.map((t) => t.name),
      ...DEFAULT_HARDWARE_OPTIONS,
    ])
  );
  const [region, setRegion] = useState<MerchantRegion>('us');
  const [readyDocs, setReadyDocs] = useState<Record<string, boolean>>({});
  const [attachedDocs, setAttachedDocs] = useState<Record<string, File>>({});
  const [fileError, setFileError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState<MerchantApplicationData>({
    region: 'us',
    legalBusinessName: '',
    dbaName: '',
    businessStructure: BUSINESS_STRUCTURES[0],
    ownerFullName: '',
    email: '',
    phone: '',
    stateOrProvince: '',
    monthlyVolume: VOLUME_BANDS[1],
    preferredHardware: getInitialHardware(preselectedHardware),
    hstGstNumber: '',
  });
  const [errors, setErrors] = useState<MerchantApplicationErrors>({});
  const [submittedApplication, setSubmittedApplication] = useState<{
    data: MerchantApplicationData;
    readyCount: number;
    totalCount: number;
    result: SubmissionApiSuccess;
  } | null>(null);

  useEffect(() => {
    if (preselectedHardware && HARDWARE_OPTIONS.includes(preselectedHardware)) {
      setFormData((prev) => ({ ...prev, preferredHardware: preselectedHardware }));
    }
  }, [preselectedHardware]);

  const requiredDocs = MERCHANT_REQUIRED_DOCS[region];
  const locationOptions = region === 'ca' ? CANADA_PROVINCES : US_STATES;
  const readyCount = requiredDocs.filter((doc) => readyDocs[doc.id] || attachedDocs[doc.id]).length;
  const attachedCount = requiredDocs.filter((doc) => Boolean(attachedDocs[doc.id])).length;

  const handleRegionChange = (nextRegion: MerchantRegion) => {
    if (nextRegion === region) return;
    setRegion(nextRegion);
    setSubmittedApplication(null);
    setFileError(null);
    setSubmitError(null);
    setFormData((prev) => ({
      ...prev,
      region: nextRegion,
      stateOrProvince: '',
      hstGstNumber: nextRegion === 'ca' ? prev.hstGstNumber : '',
    }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next.stateOrProvince;
      return next;
    });
  };

  const toggleDocReady = (docId: string) => {
    setReadyDocs((prev) => ({ ...prev, [docId]: !prev[docId] }));
  };

  const handleAttachDoc = (docId: string, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const validationMsg = validateClientFile(file);
    if (validationMsg) {
      setFileError(validationMsg);
      return;
    }

    setFileError(null);
    setAttachedDocs((prev) => ({ ...prev, [docId]: file }));
    setReadyDocs((prev) => ({ ...prev, [docId]: true }));
  };

  const handleRemoveDoc = (docId: string) => {
    setAttachedDocs((prev) => {
      const next = { ...prev };
      delete next[docId];
      return next;
    });
    setFileError(null);
  };

  const handleFieldChange = (field: keyof MerchantApplicationData, value: string) => {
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

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitError(null);
    const payload: MerchantApplicationData = { ...formData, region };
    const validationErrors = validateMerchantApplication(payload);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    try {
      const body = new FormData();
      body.append('region', payload.region);
      body.append('legalBusinessName', payload.legalBusinessName);
      body.append('dbaName', payload.dbaName);
      body.append('businessStructure', payload.businessStructure);
      body.append('ownerFullName', payload.ownerFullName);
      body.append('email', payload.email);
      body.append('phone', payload.phone);
      body.append('stateOrProvince', payload.stateOrProvince);
      body.append('monthlyVolume', payload.monthlyVolume);
      body.append('preferredHardware', payload.preferredHardware);
      body.append('hstGstNumber', payload.hstGstNumber);

      const checklistSummary = requiredDocs.map((doc) => ({
        number: doc.number,
        title: doc.title,
        ready: Boolean(readyDocs[doc.id] || attachedDocs[doc.id]),
        attachedFile: attachedDocs[doc.id]?.name,
      }));
      body.append('checklistSummary', JSON.stringify(checklistSummary));

      const labels: string[] = [];
      for (const doc of requiredDocs) {
        const file = attachedDocs[doc.id];
        if (file) {
          body.append('documents', file, file.name);
          labels.push(`${doc.number}. ${doc.title}`);
        }
      }
      body.append('documentLabels', JSON.stringify(labels));

      const response = await postFormDataSubmission('/api/submissions/application', body);
      if (!response.ok) {
        setSubmitError(response.error);
        return;
      }

      try {
        await persistSubmissionToFirestore({
          referenceId: response.referenceId,
          kind: 'application',
          region: payload.region,
          contactName: payload.ownerFullName,
          businessName: payload.legalBusinessName,
          dbaName: payload.dbaName,
          businessStructure: payload.businessStructure,
          businessType: '',
          email: payload.email,
          phone: payload.phone,
          stateOrProvince: payload.stateOrProvince,
          monthlyVolume: payload.monthlyVolume,
          interest: payload.preferredHardware,
          hstGstNumber: payload.hstGstNumber,
          notes: `Checklist ready: ${readyCount}/${requiredDocs.length}`,
          pdfFilename: response.pdfFilename,
          attachmentCount: response.attachmentCount,
          attachmentNames: requiredDocs
            .map((d) => attachedDocs[d.id]?.name)
            .filter((name): name is string => Boolean(name)),
        });
      } catch (persistErr) {
        console.warn('Firestore application persistence notice:', persistErr);
      }

      setSubmittedApplication({
        data: payload,
        readyCount,
        totalCount: requiredDocs.length,
        result: response,
      });
    } catch {
      setSubmitError(
        'Unable to submit your application right now. Please try again or reach us at +1 (347) 425-2608.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setSubmittedApplication(null);
    setAttachedDocs({});
    setReadyDocs({});
    setFileError(null);
    setSubmitError(null);
    setFormData({
      region,
      legalBusinessName: '',
      dbaName: '',
      businessStructure: BUSINESS_STRUCTURES[0],
      ownerFullName: '',
      email: '',
      phone: '',
      stateOrProvince: '',
      monthlyVolume: VOLUME_BANDS[1],
      preferredHardware: 'Clover Station Duo',
      hstGstNumber: '',
    });
    setErrors({});
  };

  const buildApplicationSummaryText = (app: {
    data: MerchantApplicationData;
    result: SubmissionApiSuccess;
  }) => {
    const countryLabel = app.data.region === 'ca' ? 'Canada' : 'United States';
    return [
      `Hello PayZen Team, I just submitted a ${countryLabel} Merchant Application.`,
      `Ref: ${app.result.referenceId}`,
      `Legal Business: ${app.data.legalBusinessName}`,
      `Owner: ${app.data.ownerFullName}`,
      `Location: ${app.data.stateOrProvince}, ${countryLabel}`,
      `Email: ${app.data.email}`,
      `Phone: ${app.data.phone}`,
      `Hardware: ${app.data.preferredHardware}`,
      `Monthly Volume: ${app.data.monthlyVolume}`,
      `PDF Packet: ${app.result.pdfFilename} (${app.result.attachmentCount} document(s) attached)`,
    ].join('\n');
  };

  return (
    <section
      id="apply"
      className="scroll-mt-16 bg-white py-16 sm:py-20 lg:py-24 border-t border-slate-200/70"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-3xl">
            <p className="text-xs font-bold tracking-[0.08em] uppercase text-[#2563EB]">
              US &amp; CANADA MERCHANT APPLICATION
            </p>
            <h2 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0F172A] leading-[1.15] [text-wrap:balance]">
              Apply for your US or Canadian merchant account.
            </h2>
            <p className="mt-4 text-base text-slate-600 leading-relaxed">
              Select your country, attach your required onboarding documents (PDF, JPG, or PNG),
              and submit. PayZen compiles your full application and attached documents into a single
              PDF packet and alerts our onboarding team immediately.
            </p>
          </div>

          {/* Country Selector Segmented Control */}
          <div
            role="tablist"
            aria-label="Select Merchant Application Country"
            className="inline-flex items-center gap-1.5 bg-slate-100 p-1.5 rounded-xl self-start lg:self-auto shrink-0"
          >
            <button
              type="button"
              role="tab"
              aria-selected={region === 'us'}
              data-testid="region-tab-us"
              onClick={() => handleRegionChange('us')}
              className={`px-5 py-2.5 text-sm font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] ${
                region === 'us'
                  ? 'bg-[#081122] text-white shadow-sm'
                  : 'text-slate-600 hover:text-[#0F172A]'
              }`}
            >
              United States
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={region === 'ca'}
              data-testid="region-tab-ca"
              onClick={() => handleRegionChange('ca')}
              className={`px-5 py-2.5 text-sm font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] ${
                region === 'ca'
                  ? 'bg-[#081122] text-white shadow-sm'
                  : 'text-slate-600 hover:text-[#0F172A]'
              }`}
            >
              Canada
            </button>
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Left Column: Required Documents Checklist + Per-Document File Attachment */}
          <div className="lg:col-span-5 bg-[#081122] text-white rounded-2xl p-6 sm:p-7 border border-slate-800 shadow-lg">
            <div className="flex items-start justify-between gap-4 pb-5 border-b border-white/10">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#7AA7F9]">
                  {region === 'ca' ? 'Canada Onboarding' : 'United States Onboarding'}
                </p>
                <h3 className="mt-1.5 text-xl font-bold tracking-tight text-white">
                  {region === 'ca' ? 'Canada Required Documents' : 'US Required Documents'}
                </h3>
              </div>
              <div className="w-10 h-10 rounded-xl bg-white/10 text-[#60A5FA] flex items-center justify-center shrink-0">
                <FileCheck2 className="w-5 h-5" aria-hidden="true" />
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between text-xs text-slate-300">
              <span>Check off or attach PDF / photo files</span>
              <span
                data-testid="docs-ready-count"
                className="font-semibold text-[#7AA7F9] tabular-nums whitespace-nowrap"
              >
                {readyCount} of {requiredDocs.length} ready
                {attachedCount > 0 ? ` · ${attachedCount} attached` : ''}
              </span>
            </div>

            {fileError && (
              <p
                role="alert"
                className="mt-3 text-xs font-medium text-red-300 bg-red-950/50 border border-red-500/30 rounded-lg px-3 py-2"
              >
                {fileError}
              </p>
            )}

            <ul
              data-testid="required-docs-list"
              className="mt-4 space-y-3"
              aria-label={
                region === 'ca'
                  ? 'Required documents for Canadian merchants'
                  : 'Required documents for US merchants'
              }
            >
              {requiredDocs.map((doc) => {
                const attachedFile = attachedDocs[doc.id];
                const isChecked = Boolean(readyDocs[doc.id] || attachedFile);
                return (
                  <li
                    key={doc.id}
                    className={`p-3.5 rounded-xl border transition-colors ${
                      isChecked
                        ? 'bg-blue-500/15 border-[#60A5FA]/50'
                        : 'bg-white/[0.03] border-white/10'
                    }`}
                  >
                    <label
                      htmlFor={`doc-check-${doc.id}`}
                      className="flex items-start gap-3 cursor-pointer"
                    >
                      <input
                        id={`doc-check-${doc.id}`}
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleDocReady(doc.id)}
                        className="sr-only"
                      />
                      <span
                        aria-hidden="true"
                        className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                          isChecked
                            ? 'bg-[#2563EB] border-[#2563EB] text-white'
                            : 'border-slate-500 bg-transparent text-transparent'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                          <span className="text-xs font-bold text-[#7AA7F9] tabular-nums">
                            {doc.number}.
                          </span>
                          <span className="text-sm font-semibold text-white leading-snug">
                            {doc.title}
                          </span>
                          {doc.optional && (
                            <span className="text-[11px] font-medium text-amber-300">
                              (Optional — may be required in some cases)
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-slate-400 leading-relaxed">{doc.note}</p>
                      </div>
                    </label>

                    {/* Per-Document Attachment Row */}
                    <div className="mt-2.5 pl-8 flex items-center justify-between gap-2">
                      {attachedFile ? (
                        <div className="flex items-center justify-between gap-2 w-full bg-emerald-500/15 border border-emerald-400/30 rounded-lg px-2.5 py-1.5 text-xs">
                          <span className="inline-flex items-center gap-1.5 text-emerald-300 font-medium truncate">
                            <Paperclip className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span className="truncate">{attachedFile.name}</span>
                            <span className="text-emerald-200/70 shrink-0 tabular-nums">
                              ({formatFileSize(attachedFile.size)})
                            </span>
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveDoc(doc.id)}
                            aria-label={`Remove ${attachedFile.name}`}
                            className="text-slate-300 hover:text-white p-0.5 rounded cursor-pointer shrink-0"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <label
                          htmlFor={`doc-file-${doc.id}`}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7AA7F9] hover:text-white transition-colors cursor-pointer"
                        >
                          <Upload className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>Attach PDF or Photo</span>
                          <input
                            id={`doc-file-${doc.id}`}
                            data-testid={`doc-file-${doc.id}`}
                            type="file"
                            accept={ALLOWED_UPLOAD_ACCEPT}
                            onChange={(e) => handleAttachDoc(doc.id, e)}
                            className="sr-only"
                          />
                        </label>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="mt-5 pt-5 border-t border-white/10 flex items-start gap-3 text-xs text-slate-300 leading-relaxed">
              <ShieldCheck
                className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <p>
                <strong className="text-white font-semibold">PDF Packet Packaging:</strong> All
                attached PDFs and document photos are compiled in memory into a single PayZen PDF
                packet and delivered directly to our onboarding contacts without storing files on
                public disk.
              </p>
            </div>
          </div>

          {/* Right Column: Merchant Intake Application Form */}
          <div className="lg:col-span-7 bg-[#F8FAFC] border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs">
            {submittedApplication ? (
              <div
                data-testid="merchant-application-confirmation"
                role="status"
                className="py-5 text-center max-w-lg mx-auto"
              >
                <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-8 h-8" aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-2xl font-bold text-[#0F172A]">
                  {submittedApplication.data.region === 'ca'
                    ? 'Canada Merchant Application Submitted'
                    : 'US Merchant Application Submitted'}
                </h3>
                <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                  Thank you,{' '}
                  <strong className="text-[#0F172A]">
                    {submittedApplication.data.ownerFullName}
                  </strong>
                  . Your complete application PDF packet for{' '}
                  <strong className="text-[#0F172A]">
                    {submittedApplication.data.legalBusinessName}
                  </strong>{' '}
                  has been compiled with{' '}
                  <strong className="text-[#0F172A]">
                    {submittedApplication.result.attachmentCount} attached document(s)
                  </strong>{' '}
                  and submitted to{' '}
                  <strong className="text-[#0F172A]">PayZen</strong>.
                </p>

                <div className="mt-6 bg-white border border-slate-200 rounded-xl p-4 text-left text-xs space-y-2.5">
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500">Reference ID</span>
                    <span className="font-bold text-[#2563EB] tabular-nums">
                      {submittedApplication.result.referenceId}
                    </span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500">Region</span>
                    <span className="font-semibold text-[#0F172A]">
                      {submittedApplication.data.region === 'ca' ? 'Canada' : 'United States'} (
                      {submittedApplication.data.stateOrProvince})
                    </span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500">Preferred Hardware</span>
                    <span className="font-semibold text-[#0F172A]">
                      {submittedApplication.data.preferredHardware}
                    </span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500">PDF Packet File</span>
                    <span className="font-semibold text-[#0F172A] truncate">
                      {submittedApplication.result.pdfFilename}
                    </span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500">Documents Attached / Ready</span>
                    <span className="font-semibold text-[#0F172A] tabular-nums">
                      {submittedApplication.result.attachmentCount} attached ·{' '}
                      {submittedApplication.readyCount} of {submittedApplication.totalCount} ready
                    </span>
                  </div>
                </div>

                {/* Primary PDF Download Action */}
                <button
                  type="button"
                  data-testid="download-application-pdf"
                  onClick={() =>
                    downloadPdfFromBase64(
                      submittedApplication.result.pdfBase64,
                      submittedApplication.result.pdfFilename
                    )
                  }
                  className="mt-5 w-full inline-flex items-center justify-center gap-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold px-5 py-3.5 rounded-xl transition-colors cursor-pointer"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>Download Complete Application PDF ({submittedApplication.result.pdfFilename})</span>
                </button>

                {/* Direct Contact Notification Actions */}
                <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <a
                    href={buildWhatsAppLink(buildApplicationSummaryText(submittedApplication))}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold px-4 py-3 rounded-xl transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Send via WhatsApp</span>
                  </a>
                  <a
                    href={buildMailtoLink(
                      `PayZen Merchant Application ${submittedApplication.result.referenceId} - ${submittedApplication.data.legalBusinessName}`,
                      buildApplicationSummaryText(submittedApplication)
                    )}
                    className="inline-flex items-center justify-center gap-2 bg-[#0B1221] hover:bg-[#1E293B] text-white text-sm font-semibold px-4 py-3 rounded-xl transition-colors"
                  >
                    <Mail className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Email support@payzenusca.com</span>
                  </a>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-slate-500">
                  {onTrackReference && (
                    <button
                      type="button"
                      onClick={() => onTrackReference(submittedApplication.result.referenceId)}
                      className="inline-flex items-center justify-center px-3.5 py-1.5 font-semibold text-[#0F172A] border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
                    >
                      Track Live Status
                    </button>
                  )}
                  <a
                    href="tel:+13474252608"
                    className="inline-flex items-center gap-1.5 font-semibold text-slate-700 hover:text-[#2563EB]"
                  >
                    <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Call +1 (347) 425-2608</span>
                  </a>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="font-semibold text-[#2563EB] hover:text-[#1D4ED8] cursor-pointer"
                  >
                    Start Another Application
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                <div className="pb-4 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-bold text-[#0F172A]">
                      {region === 'ca'
                        ? 'Canadian Merchant Account Application'
                        : 'US Merchant Account Application'}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      0.5% Credit Markup Over Interchange · $0 Monthly Account Fee
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-[#2563EB]">
                    {region === 'ca' ? 'CAD / Canada' : 'USD / United States'}
                  </span>
                </div>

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
                      htmlFor="apply-legal-name"
                      className="block text-sm font-semibold text-[#0F172A] mb-1.5"
                    >
                      Legal Business Name <span className="text-[#2563EB]">*</span>
                    </label>
                    <input
                      id="apply-legal-name"
                      type="text"
                      placeholder={
                        region === 'ca' ? 'Maple Leaf Bistro Inc.' : 'Harbor Roasters LLC'
                      }
                      value={formData.legalBusinessName}
                      onChange={(e) => handleFieldChange('legalBusinessName', e.target.value)}
                      aria-invalid={Boolean(errors.legalBusinessName)}
                      className={`w-full rounded-xl border px-4 py-3 text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] transition-colors ${
                        errors.legalBusinessName
                          ? 'border-red-500 bg-red-50/30'
                          : 'border-slate-200 bg-white'
                      }`}
                    />
                    {errors.legalBusinessName && (
                      <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">
                        {errors.legalBusinessName}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="apply-dba-name"
                      className="block text-sm font-semibold text-[#0F172A] mb-1.5"
                    >
                      DBA / Trade Name (Optional)
                    </label>
                    <input
                      id="apply-dba-name"
                      type="text"
                      placeholder="Storefront display name"
                      value={formData.dbaName}
                      onChange={(e) => handleFieldChange('dbaName', e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="apply-owner-name"
                      className="block text-sm font-semibold text-[#0F172A] mb-1.5"
                    >
                      Owner / Principal Full Name <span className="text-[#2563EB]">*</span>
                    </label>
                    <input
                      id="apply-owner-name"
                      type="text"
                      autoComplete="name"
                      placeholder="Jordan Taylor"
                      value={formData.ownerFullName}
                      onChange={(e) => handleFieldChange('ownerFullName', e.target.value)}
                      aria-invalid={Boolean(errors.ownerFullName)}
                      className={`w-full rounded-xl border px-4 py-3 text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] transition-colors ${
                        errors.ownerFullName
                          ? 'border-red-500 bg-red-50/30'
                          : 'border-slate-200 bg-white'
                      }`}
                    />
                    {errors.ownerFullName && (
                      <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">
                        {errors.ownerFullName}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="apply-business-structure"
                      className="block text-sm font-semibold text-[#0F172A] mb-1.5"
                    >
                      Business Structure
                    </label>
                    <select
                      id="apply-business-structure"
                      value={formData.businessStructure}
                      onChange={(e) => handleFieldChange('businessStructure', e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB]"
                    >
                      {BUSINESS_STRUCTURES.map((structure) => (
                        <option key={structure} value={structure}>
                          {structure}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="apply-email"
                      className="block text-sm font-semibold text-[#0F172A] mb-1.5"
                    >
                      Email <span className="text-[#2563EB]">*</span>
                    </label>
                    <input
                      id="apply-email"
                      type="email"
                      autoComplete="email"
                      placeholder="owner@example.com"
                      value={formData.email}
                      onChange={(e) => handleFieldChange('email', e.target.value)}
                      aria-invalid={Boolean(errors.email)}
                      className={`w-full rounded-xl border px-4 py-3 text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] transition-colors ${
                        errors.email ? 'border-red-500 bg-red-50/30' : 'border-slate-200 bg-white'
                      }`}
                    />
                    {errors.email && (
                      <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">
                        {errors.email}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="apply-phone"
                      className="block text-sm font-semibold text-[#0F172A] mb-1.5"
                    >
                      Phone Number <span className="text-[#2563EB]">*</span>
                    </label>
                    <input
                      id="apply-phone"
                      type="tel"
                      autoComplete="tel"
                      placeholder={region === 'ca' ? '(416) 555-0192' : '(512) 555-0148'}
                      value={formData.phone}
                      onChange={(e) => handleFieldChange('phone', e.target.value)}
                      aria-invalid={Boolean(errors.phone)}
                      className={`w-full rounded-xl border px-4 py-3 text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] transition-colors ${
                        errors.phone ? 'border-red-500 bg-red-50/30' : 'border-slate-200 bg-white'
                      }`}
                    />
                    {errors.phone && (
                      <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">
                        {errors.phone}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="apply-state-province"
                      className="block text-sm font-semibold text-[#0F172A] mb-1.5"
                    >
                      {region === 'ca' ? 'Province / Territory' : 'State'}{' '}
                      <span className="text-[#2563EB]">*</span>
                    </label>
                    <select
                      id="apply-state-province"
                      value={formData.stateOrProvince}
                      onChange={(e) => handleFieldChange('stateOrProvince', e.target.value)}
                      aria-invalid={Boolean(errors.stateOrProvince)}
                      className={`w-full rounded-xl border px-4 py-3 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] transition-colors ${
                        errors.stateOrProvince
                          ? 'border-red-500 bg-red-50/30'
                          : 'border-slate-200 bg-white'
                      }`}
                    >
                      <option value="">
                        {region === 'ca' ? 'Select province or territory' : 'Select state'}
                      </option>
                      {locationOptions.map((loc) => (
                        <option key={loc} value={loc}>
                          {loc}
                        </option>
                      ))}
                    </select>
                    {errors.stateOrProvince && (
                      <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">
                        {errors.stateOrProvince}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="apply-monthly-volume"
                      className="block text-sm font-semibold text-[#0F172A] mb-1.5"
                    >
                      Estimated Monthly Card Volume
                    </label>
                    <select
                      id="apply-monthly-volume"
                      value={formData.monthlyVolume}
                      onChange={(e) => handleFieldChange('monthlyVolume', e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB]"
                    >
                      {VOLUME_BANDS.map((band) => (
                        <option key={band} value={band}>
                          {band}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {region === 'ca' && (
                  <div>
                    <label
                      htmlFor="apply-hst-gst"
                      className="block text-sm font-semibold text-[#0F172A] mb-1.5"
                    >
                      HST / GST Number (Optional at Intake)
                    </label>
                    <input
                      id="apply-hst-gst"
                      type="text"
                      placeholder="e.g., 123456789 RT0001"
                      value={formData.hstGstNumber}
                      onChange={(e) => handleFieldChange('hstGstNumber', e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB]"
                    />
                  </div>
                )}

                <div>
                  <label
                    htmlFor="apply-preferred-hardware"
                    className="block text-sm font-semibold text-[#0F172A] mb-1.5"
                  >
                    Preferred Clover POS Hardware
                  </label>
                  <select
                    id="apply-preferred-hardware"
                    value={formData.preferredHardware}
                    onChange={(e) => handleFieldChange('preferredHardware', e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB]"
                  >
                    {HARDWARE_OPTIONS.map((hardware) => (
                      <option key={hardware} value={hardware}>
                        {hardware}
                      </option>
                    ))}
                  </select>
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
                      <span>
                        {region === 'ca'
                          ? 'Submit Canada Merchant Application'
                          : 'Submit US Merchant Application'}
                      </span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </>
                  )}
                </button>

                <p className="text-center text-xs text-slate-500">
                  Compiles your application + {attachedCount} attached document(s) into a single
                  PDF packet and submits to PayZen via Email.
                </p>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
