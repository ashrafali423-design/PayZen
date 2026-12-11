import { ArrowRight, Check } from 'lucide-react';
import { INDUSTRIES } from '../data/payzenData';
import type { TerminalFilter } from '../utils/estimator';

interface IndustriesSectionProps {
  onAskSpecialist: () => void;
  onInspectHardware: (filter: TerminalFilter) => void;
}

export function IndustriesSection({
  onAskSpecialist,
  onInspectHardware,
}: IndustriesSectionProps) {
  return (
    <section id="industries" className="scroll-mt-16 bg-white py-16 sm:py-20 lg:py-24 border-t border-slate-200/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-bold tracking-[0.08em] uppercase text-[#2563EB]">
              BUILT FOR US SMALL BUSINESSES
            </p>
            <h2 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0F172A] leading-[1.15] [text-wrap:balance]">
              Tailored Clover configurations for every storefront and counter.
            </h2>
          </div>

          <button
            type="button"
            onClick={onAskSpecialist}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] hover:text-[#1D4ED8] transition-colors self-start lg:self-auto whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded-md py-1"
          >
            <span>Ask a Specialist Which Setup Fits</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
          {INDUSTRIES.map((industry) => (
            <article
              key={industry.number}
              className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 flex flex-col justify-between shadow-xs hover:shadow-md transition-shadow"
            >
              <div>
                <span className="text-xs font-bold tracking-wider text-[#2563EB] tabular-nums">
                  {industry.number}
                </span>
                <h3 className="mt-2 text-xl sm:text-2xl font-bold text-[#0F172A] tracking-tight">
                  {industry.title}
                </h3>
                <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                  {industry.description}
                </p>

                <ul className="mt-5 space-y-2.5 text-sm text-slate-700">
                  {industry.bullets.map((bullet) => (
                    <li key={bullet} className="flex items-start gap-2.5">
                      <Check
                        className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 pt-5 border-t border-slate-100">
                <p className="text-xs text-slate-500 leading-relaxed">
                  Recommended:{' '}
                  <strong className="font-semibold text-[#0F172A]">{industry.recommended}</strong>
                </p>
                <button
                  type="button"
                  onClick={() => onInspectHardware(industry.filterTarget)}
                  className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] hover:text-[#1D4ED8] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded-md py-0.5"
                >
                  <span>Inspect Hardware</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
