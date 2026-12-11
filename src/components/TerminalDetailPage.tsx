import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Monitor, ShieldCheck, Wifi } from 'lucide-react';
import { usePayzenStore } from '../context/PayzenStoreContext';
import { shouldHandleClientNav } from '../utils/router';

interface TerminalDetailPageProps {
  terminalId: string;
  onNavigate: (path: string) => void;
  onSelectTerminalQuote: (terminalName: string) => void;
  onApplyWithTerminal: (terminalName: string) => void;
}

export function TerminalDetailPage({
  terminalId,
  onNavigate,
  onSelectTerminalQuote,
  onApplyWithTerminal,
}: TerminalDetailPageProps) {
  const { terminals, siteSettings } = usePayzenStore();
  const [imgError, setImgError] = useState(false);

  const terminal = terminals.find((t) => t.id === terminalId);

  const handleLink = (path: string) => (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!shouldHandleClientNav(e)) return;
    e.preventDefault();
    onNavigate(path);
  };

  if (!terminal) {
    return (
      <section className="bg-white py-20">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="text-xs font-bold tracking-[0.08em] uppercase text-[#2563EB]">
            HARDWARE NOT FOUND
          </p>
          <h1 className="mt-3 text-3xl font-extrabold text-[#0F172A]">
            We couldn&apos;t find that Clover terminal.
          </h1>
          <p className="mt-3 text-sm text-slate-600">
            Browse our complete lineup of pre-programmed Clover POS hardware to view current models.
          </p>
          <a
            href="/pos-systems"
            onClick={handleLink('/pos-systems')}
            className="mt-7 inline-flex items-center gap-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold px-6 py-3 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to All POS Systems</span>
          </a>
        </div>
      </section>
    );
  }

  const relatedTerminals = terminals.filter((t) => t.id !== terminal.id).slice(0, 3);

  return (
    <section className="bg-white py-12 sm:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left Studio Showcase */}
          <div className="lg:col-span-6">
            <div className="aspect-[4/3] bg-[#F8FAFC] border border-slate-200 rounded-2xl overflow-hidden flex items-center justify-center p-8 sm:p-10">
              {!imgError ? (
                <img
                  src={terminal.image}
                  alt={terminal.imageAlt || `${terminal.name} POS system`}
                  onError={() => setImgError(true)}
                  className="w-full h-full object-contain object-center"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center gap-3 text-center">
                  <Monitor className="w-12 h-12 text-slate-400" aria-hidden="true" />
                  <span className="text-base font-semibold text-slate-600">{terminal.name}</span>
                </div>
              )}
            </div>

            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-[#F8FAFC] border border-slate-200/80 rounded-xl p-4">
                <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
                  <Wifi className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
                  <span>Connectivity</span>
                </p>
                <p className="mt-1.5 text-sm font-semibold text-[#0F172A]">
                  {terminal.connectivity}
                </p>
              </div>
              <div className="bg-[#F8FAFC] border border-slate-200/80 rounded-xl p-4">
                <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
                  <span>PayZen Processing Rate</span>
                </p>
                <p className="mt-1.5 text-sm font-semibold text-[#0F172A] tabular-nums">
                  {siteSettings.creditMarkupPercent}% over interchange · $0/mo
                </p>
              </div>
            </div>
          </div>

          {/* Right Specifications & Actions */}
          <div className="lg:col-span-6">
            <p className="text-xs font-bold tracking-[0.08em] uppercase text-[#2563EB]">
              {terminal.kicker}
            </p>
            <h1 className="mt-2.5 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0F172A] leading-[1.12] [text-wrap:balance]">
              {terminal.name}
            </h1>
            <p className="mt-4 text-base text-slate-600 leading-relaxed">
              {terminal.description}
            </p>

            <div className="mt-7 pt-6 border-t border-slate-200">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Key Hardware Specifications
              </h2>
              <ul className="mt-4 space-y-3">
                {terminal.specs.map((spec) => (
                  <li key={spec} className="flex items-start gap-3 text-sm text-slate-700">
                    <Check
                      className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{spec}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6 pt-5 border-t border-slate-200">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Best Suited For
              </p>
              <p className="mt-1.5 text-sm font-medium text-[#0F172A]">{terminal.idealFor}</p>
            </div>

            <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
              <button
                type="button"
                onClick={() => onSelectTerminalQuote(terminal.name)}
                className="flex-1 inline-flex items-center justify-center gap-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold px-6 py-3.5 rounded-xl transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
              >
                <span>Request Quote for {terminal.name}</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onApplyWithTerminal(terminal.name)}
                className="inline-flex items-center justify-center bg-[#0B1221] hover:bg-[#1E293B] text-white text-sm font-semibold px-5 py-3.5 rounded-xl transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
              >
                Apply Now
              </button>
            </div>
          </div>
        </div>

        {/* Related Devices */}
        {relatedTerminals.length > 0 && (
          <div className="mt-16 pt-12 border-t border-slate-200">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-xl font-extrabold tracking-tight text-[#0F172A]">
                Explore More Clover Terminals
              </h2>
              <a
                href="/pos-systems"
                onClick={handleLink('/pos-systems')}
                className="text-sm font-semibold text-[#2563EB] hover:text-[#1D4ED8] transition-colors whitespace-nowrap"
              >
                View All {terminals.length} Devices →
              </a>
            </div>

            <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6">
              {relatedTerminals.map((item) => (
                <a
                  key={item.id}
                  href={`/pos-systems/${item.id}`}
                  onClick={handleLink(`/pos-systems/${item.id}`)}
                  className="group bg-white border border-slate-200 hover:border-[#2563EB]/50 rounded-2xl overflow-hidden flex flex-col transition-all hover:shadow-md"
                >
                  <div className="aspect-[16/10] bg-white border-b border-slate-100 p-5 flex items-center justify-center">
                    <img
                      src={item.image}
                      alt={item.imageAlt || `${item.name} POS system`}
                      loading="lazy"
                      className="w-full h-full object-contain object-center group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <p className="text-xs text-slate-500">{item.kicker}</p>
                      <h3 className="mt-1 text-lg font-bold text-[#0F172A] group-hover:text-[#2563EB] transition-colors">
                        {item.name}
                      </h3>
                    </div>
                    <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB]">
                      View Specifications
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </a>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
