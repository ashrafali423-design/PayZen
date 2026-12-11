import { useState, type MouseEvent } from 'react';
import { ArrowRight, Check, ChevronRight, Monitor, Wifi } from 'lucide-react';
import { usePayzenStore } from '../context/PayzenStoreContext';
import { filterTerminals, type TerminalFilter } from '../utils/estimator';
import { shouldHandleClientNav } from '../utils/router';

interface HardwareSectionProps {
  activeFilter: TerminalFilter;
  onFilterChange: (filter: TerminalFilter) => void;
  onSelectTerminalQuote: (terminalName: string) => void;
  onOpenTerminalPage: (terminalId: string) => void;
}

const FILTER_TABS: { id: TerminalFilter; label: string }[] = [
  { id: 'all', label: 'All Terminals' },
  { id: 'countertop', label: 'Countertop' },
  { id: 'handheld', label: 'Handheld & Mobile' },
  { id: 'kiosk', label: 'Self-Service Kiosk' },
  { id: 'kitchen', label: 'Kitchen Display' },
];

export function HardwareSection({
  activeFilter,
  onFilterChange,
  onSelectTerminalQuote,
  onOpenTerminalPage,
}: HardwareSectionProps) {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const { terminals } = usePayzenStore();
  const visibleTerminals = filterTerminals(terminals, activeFilter);

  const handleDetailLink = (terminalId: string) => (e: MouseEvent<HTMLAnchorElement>) => {
    if (!shouldHandleClientNav(e)) return;
    e.preventDefault();
    onOpenTerminalPage(terminalId);
  };

  return (
    <section id="pos-systems" className="bg-white py-12 sm:py-16 lg:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <p className="text-xs font-bold tracking-[0.08em] uppercase text-[#2563EB]">
            COMPLETE CLOVER HARDWARE LINEUP
          </p>
          <h1 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0F172A] leading-[1.15] [text-wrap:balance]">
            Purpose-built Clover POS terminals for every counter and floor.
          </h1>
          <p className="mt-4 text-base text-slate-600 leading-relaxed">
            Every terminal arrives pre-programmed by PayZen with your menu, tax rules, and $0
            monthly fee processing — with free terminal placement available for qualifying US &amp;
            Canadian merchants.
          </p>
        </div>

        {/* Category Filter Segmented Control */}
        <div
          role="tablist"
          aria-label="Filter Clover POS hardware by category"
          className="mt-8 inline-flex flex-wrap items-center gap-1.5 bg-slate-100 p-1.5 rounded-xl"
        >
          {FILTER_TABS.map((tab) => {
            const isActive = activeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onFilterChange(tab.id)}
                className={`px-4 py-2 text-sm font-medium rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] ${
                  isActive
                    ? 'bg-white text-[#0F172A] shadow-sm font-semibold'
                    : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Hardware Cards Grid */}
        <div
          data-testid="terminal-grid"
          className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {visibleTerminals.map((terminal) => {
            const hasImgError = failedImages[terminal.id];
            const detailPath = `/pos-systems/${terminal.id}`;
            return (
              <article
                key={terminal.id}
                className="group bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs hover:shadow-md transition-shadow flex flex-col"
              >
                <a
                  href={detailPath}
                  onClick={handleDetailLink(terminal.id)}
                  className="aspect-[16/10] bg-white border-b border-slate-100 overflow-hidden relative flex items-center justify-center p-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2563EB]"
                >
                  {!hasImgError ? (
                    <img
                      src={terminal.image}
                      alt={terminal.imageAlt || `${terminal.name} POS system`}
                      loading="lazy"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [terminal.id]: true }))
                      }
                      className="w-full h-full object-contain object-center group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-slate-100 to-slate-200 p-6 text-center">
                      <Monitor className="w-10 h-10 text-slate-400" aria-hidden="true" />
                      <span className="text-sm font-semibold text-slate-600">{terminal.name}</span>
                    </div>
                  )}
                </a>

                <div className="p-6 flex flex-col flex-1">
                  <p className="text-xs font-medium text-slate-500">{terminal.kicker}</p>
                  <h2 className="mt-1.5 text-xl font-bold text-[#0F172A] tracking-tight">
                    <a
                      href={detailPath}
                      onClick={handleDetailLink(terminal.id)}
                      className="hover:text-[#2563EB] transition-colors"
                    >
                      {terminal.name}
                    </a>
                  </h2>
                  <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                    {terminal.description}
                  </p>

                  {/* Key Device Features rendered directly on card */}
                  <div className="mt-4 pt-4 border-t border-slate-100 flex-1">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Key Features
                    </p>
                    <ul className="mt-2.5 space-y-2">
                      {terminal.specs.map((spec) => (
                        <li
                          key={spec}
                          className="flex items-start gap-2 text-xs text-slate-700 leading-snug"
                        >
                          <Check
                            className="w-3.5 h-3.5 text-[#2563EB] shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <span>{spec}</span>
                        </li>
                      ))}
                    </ul>
                    <p className="mt-3 pt-2.5 border-t border-slate-100/80 flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                      <Wifi className="w-3.5 h-3.5 text-[#2563EB] shrink-0" aria-hidden="true" />
                      <span>{terminal.connectivity}</span>
                    </p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onSelectTerminalQuote(terminal.name)}
                      aria-label={`Get a Quote for ${terminal.name}`}
                      className="inline-flex items-center justify-center gap-2 bg-[#0B1221] hover:bg-[#1E293B] text-white text-sm font-semibold px-4 py-2.5 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
                    >
                      <span>Get a Quote</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>

                    <a
                      href={detailPath}
                      onClick={handleDetailLink(terminal.id)}
                      aria-label={`View Details for ${terminal.name}`}
                      className="inline-flex items-center gap-1 text-sm font-semibold text-[#2563EB] hover:text-[#1D4ED8] transition-colors whitespace-nowrap shrink-0 py-2 px-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded-md"
                    >
                      <span>View Details</span>
                      <ChevronRight className="w-4 h-4" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
