import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Clock, FileCheck2, Search, ShieldCheck } from 'lucide-react';
import {
  usePayzenStore,
  type SubmissionStatusPublic,
  type SubmissionStatusValue,
} from '../context/PayzenStoreContext';

interface StatusTrackerSectionProps {
  initialReferenceId?: string;
}

const STEPS: { key: SubmissionStatusValue; label: string }[] = [
  { key: 'new', label: 'Submitted' },
  { key: 'reviewing', label: 'Under Review' },
  { key: 'contacted', label: 'Specialist Contacted' },
  { key: 'approved', label: 'Approved' },
];

function getStepIndex(status: SubmissionStatusValue): number {
  if (status === 'new') return 0;
  if (status === 'reviewing') return 1;
  if (status === 'contacted') return 2;
  if (status === 'approved') return 3;
  return 1;
}

function formatDate(ms: number): string {
  return new Date(ms).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function StatusTrackerSection({ initialReferenceId }: StatusTrackerSectionProps) {
  const { lookupSubmissionStatus, siteSettings } = usePayzenStore();
  const [queryId, setQueryId] = useState(initialReferenceId || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SubmissionStatusPublic | null>(null);
  const [searchedId, setSearchedId] = useState<string | null>(null);

  const runLookup = async (rawId: string) => {
    const normalized = rawId.trim().toUpperCase();
    if (!normalized) {
      setError('Enter your Reference ID (for example, PZ-APP-1A2B3C or PZ-QTE-1A2B3C).');
      setResult(null);
      return;
    }
    if (!/^PZ-(QTE|APP)-[A-Z0-9]{6}$/.test(normalized)) {
      setError('Reference IDs follow the format PZ-APP-XXXXXX or PZ-QTE-XXXXXX.');
      setResult(null);
      return;
    }

    setError(null);
    setLoading(true);
    setSearchedId(normalized);
    try {
      const found = await lookupSubmissionStatus(normalized);
      if (!found) {
        setResult(null);
        setError(`No record found for ${normalized}. Please double-check your Reference ID.`);
      } else {
        setResult(found);
      }
    } catch {
      setResult(null);
      setError('Unable to check status right now. Please try again in a moment.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialReferenceId) {
      setQueryId(initialReferenceId);
      void runLookup(initialReferenceId);
    }
  }, [initialReferenceId]);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void runLookup(queryId);
  };

  const activeStep = result ? getStepIndex(result.status) : -1;

  return (
    <section
      id="track"
      className="scroll-mt-16 bg-white py-14 sm:py-16 border-t border-slate-200/80"
    >
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto">
          <p className="text-xs font-bold tracking-[0.08em] uppercase text-[#2563EB]">
            LIVE STATUS TRACKER
          </p>
          <h2 className="mt-2.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F172A] [text-wrap:balance]">
            Check your Quote or Application progress in real time.
          </h2>
          <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
            Enter the Reference ID from your confirmation PDF to view your current PayZen
            underwriting stage. No personal details are shown publicly.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="mt-7 flex flex-col sm:flex-row items-stretch gap-3 max-w-xl mx-auto"
          noValidate
        >
          <label htmlFor="track-reference-input" className="sr-only">
            Reference ID
          </label>
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="track-reference-input"
              data-testid="track-reference-input"
              type="text"
              value={queryId}
              onChange={(e) => setQueryId(e.target.value.toUpperCase())}
              placeholder="PZ-APP-A1B2C3 or PZ-QTE-A1B2C3"
              className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 py-3 text-sm font-mono uppercase text-[#0F172A] placeholder:text-slate-400 placeholder:font-sans placeholder:normal-case focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB]"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            data-testid="track-status-submit"
            className="inline-flex items-center justify-center gap-2 bg-[#0B1221] hover:bg-[#1E293B] disabled:opacity-60 text-white text-sm font-semibold px-6 py-3 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {loading ? 'Checking...' : 'Check Status'}
          </button>
        </form>

        {error && (
          <p
            role="alert"
            className="mt-4 max-w-xl mx-auto text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-center"
          >
            {error}
          </p>
        )}

        {result && (
          <div
            data-testid="track-status-result"
            className="mt-7 bg-[#F8FAFC] border border-slate-200 rounded-2xl p-6 sm:p-7"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-slate-200">
              <div>
                <p className="text-xs text-slate-500">
                  <span>{result.kind === 'application' ? 'Merchant Application' : 'Custom Quote'}</span>
                  {result.region && (
                    <>
                      <span aria-hidden="true"> · </span>
                      <span>{result.region === 'ca' ? 'Canada' : 'United States'}</span>
                    </>
                  )}
                  <span aria-hidden="true"> · </span>
                  <span className="tabular-nums">{result.attachmentCount} document(s) attached</span>
                </p>
                <h3 className="mt-1 text-xl font-bold text-[#0F172A] font-mono tabular-nums">
                  {result.referenceId}
                </h3>
              </div>
              <div className="text-left sm:text-right text-xs text-slate-500">
                <p className="font-semibold text-[#0F172A]">{result.interest}</p>
                <p className="mt-0.5 tabular-nums">Updated {formatDate(result.updatedAtMs)}</p>
              </div>
            </div>

            {result.status === 'archived' ? (
              <div className="mt-5 flex items-start gap-3 text-sm text-slate-700">
                <Clock className="w-5 h-5 text-slate-500 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[#0F172A]">Archived</p>
                  <p className="mt-1 text-slate-600">
                    {result.statusMessage ||
                      `This request has been archived. Contact ${siteSettings.supportEmail} if you would like to reopen it.`}
                  </p>
                </div>
              </div>
            ) : (
              <>
                <ol className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {STEPS.map((step, index) => {
                    const completed = index <= activeStep;
                    const isCurrent = index === activeStep;
                    return (
                      <li key={step.key} className="flex flex-col gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 tabular-nums ${
                              completed
                                ? 'bg-[#2563EB] text-white'
                                : 'bg-slate-200 text-slate-500'
                            }`}
                          >
                            {completed ? <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" /> : index + 1}
                          </span>
                          <span
                            className={`text-xs font-semibold ${
                              isCurrent
                                ? 'text-[#2563EB]'
                                : completed
                                  ? 'text-[#0F172A]'
                                  : 'text-slate-400'
                            }`}
                          >
                            {step.label}
                          </span>
                        </div>
                        <div
                          className={`h-1.5 rounded-full ${
                            completed ? 'bg-[#2563EB]' : 'bg-slate-200'
                          }`}
                        />
                      </li>
                    );
                  })}
                </ol>

                <div className="mt-6 pt-5 border-t border-slate-200 flex items-start gap-3 text-sm">
                  <FileCheck2
                    className="w-5 h-5 text-[#2563EB] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-semibold text-[#0F172A]">Latest Update</p>
                    <p className="mt-1 text-slate-600 leading-relaxed">
                      {result.statusMessage ||
                        'Your submission is actively being processed by our onboarding team.'}
                    </p>
                  </div>
                </div>
              </>
            )}

            <div className="mt-5 pt-4 border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
                <span>Private details are protected and hidden from public status lookups.</span>
              </span>
              <span className="tabular-nums">
                Submitted {formatDate(result.createdAtMs)}
                {searchedId ? '' : ''}
              </span>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
