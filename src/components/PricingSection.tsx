import { useEffect, useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { VALUE_HIGHLIGHTS } from '../data/payzenData';
import { usePayzenStore } from '../context/PayzenStoreContext';
import {
  calculateCreditSavings,
  formatCurrency,
  getVolumeBandForAmount,
} from '../utils/estimator';

interface PricingSectionProps {
  onSelectPlan: (interestValue: string, volumeBand?: string) => void;
}

export function PricingSection({ onSelectPlan }: PricingSectionProps) {
  const { pricingPlans, siteSettings } = usePayzenStore();
  const minVolume = Math.max(500, siteSettings.minMonthlyVolume || 1500);
  const markupPct = siteSettings.creditMarkupPercent || 0.5;

  const [monthlyVolume, setMonthlyVolume] = useState<number>(45000);
  const [averageTicket, setAverageTicket] = useState<number>(40);

  useEffect(() => {
    if (monthlyVolume < minVolume) {
      setMonthlyVolume(minVolume);
    }
  }, [minVolume, monthlyVolume]);

  const estimate = calculateCreditSavings(monthlyVolume, averageTicket, markupPct);

  const volumePct = ((monthlyVolume - minVolume) / (250000 - minVolume)) * 100;
  const ticketPct = ((averageTicket - 15) / (200 - 15)) * 100;

  return (
    <section
      id="pricing"
      className="scroll-mt-16 bg-[#F8FAFC] border-t border-slate-200/80 py-16 sm:py-20 lg:py-24"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <p className="text-xs font-bold tracking-[0.08em] uppercase text-[#2563EB]">
            MERCHANT PROCESSING RATES
          </p>
          <h2 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0F172A] leading-[1.15] [text-wrap:balance]">
            Transparent Pricing. Competitive Processing.
          </h2>
          <p className="mt-4 text-base text-slate-600 leading-relaxed">
            Straightforward credit card processing at just{' '}
            <strong className="font-semibold text-[#0F172A]">
              {markupPct}% over wholesale interchange
            </strong>{' '}
            with <strong className="font-semibold text-[#0F172A]">$0 monthly fee</strong> and zero
            extra per-transaction markup. Qualifying merchants can also receive a free Clover
            terminal. Debit card rates are quoted separately based on your business profile so every
            number is accurate with no miscommitments.
          </p>
        </div>

        {/* Dynamic Pricing Cards */}
        <div className="mt-10 grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          {pricingPlans.map((plan) => {
            const isDark = Boolean(plan.featured);
            return (
              <div
                key={plan.id}
                className={`rounded-2xl p-6 sm:p-7 flex flex-col justify-between ${
                  isDark
                    ? 'bg-[#081122] text-white border border-slate-800 shadow-xl'
                    : 'bg-white text-[#0F172A] border border-slate-200 shadow-xs'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-4">
                    <h3 className="text-xl font-bold tracking-tight">{plan.title}</h3>
                    {plan.badge && (
                      <span className="text-xs font-semibold text-[#7AA7F9] text-right shrink-0">
                        {plan.badge}
                      </span>
                    )}
                  </div>
                  <p
                    className={`mt-1 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}
                  >
                    {plan.subtitle}
                  </p>

                  <div className="mt-6">
                    <div className="text-3xl sm:text-4xl font-extrabold tracking-tight tabular-nums">
                      {plan.rateHeadline}
                    </div>
                    <p
                      className={`mt-1.5 text-sm ${isDark ? 'text-slate-300' : 'text-slate-600'}`}
                    >
                      {plan.rateSubcopy}
                    </p>
                    <p
                      className={`mt-3 text-xs font-semibold ${
                        isDark ? 'text-[#60A5FA]' : 'text-[#2563EB]'
                      }`}
                    >
                      {plan.highlightLine}
                    </p>
                  </div>

                  <ul
                    className={`mt-6 pt-6 border-t space-y-3.5 text-sm leading-relaxed ${
                      isDark
                        ? 'border-white/10 text-slate-200'
                        : 'border-slate-100 text-slate-600'
                    }`}
                  >
                    {plan.features.map((feature) => (
                      <li key={feature} className="flex items-start gap-2.5">
                        <Check
                          className={`w-4 h-4 shrink-0 mt-0.5 ${
                            isDark ? 'text-[#60A5FA]' : 'text-[#2563EB]'
                          }`}
                          aria-hidden="true"
                        />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-8 pt-5 border-t border-current/10">
                  <p
                    className={`text-xs leading-relaxed ${
                      isDark ? 'text-slate-400' : 'text-slate-500'
                    }`}
                  >
                    <span className="font-semibold">Best for:</span> {plan.bestFor}
                  </p>

                  <button
                    type="button"
                    onClick={() => onSelectPlan(plan.quoteInterestValue)}
                    className={`mt-4 w-full inline-flex items-center justify-center gap-2 text-sm font-semibold px-5 py-3.5 rounded-xl transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] ${
                      isDark
                        ? 'bg-[#2563EB] hover:bg-[#1D4ED8] text-white'
                        : 'bg-[#0B1221] hover:bg-[#1E293B] text-white'
                    }`}
                  >
                    <span>{plan.ctaLabel}</span>
                    <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Interactive Credit Card Markup Estimator */}
        <div className="mt-10 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            {/* Left Sliders Column */}
            <div className="lg:col-span-6">
              <h3 className="text-2xl font-extrabold tracking-tight text-[#0F172A] leading-snug">
                Credit Card Markup Estimator ({markupPct}% Over Interchange)
              </h3>
              <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                See how PayZen&apos;s flat {markupPct}% credit markup with $0 per-transaction markup
                compares against standard 2.90% + $0.30 flat-rate providers.
              </p>

              <div className="mt-7 space-y-6">
                {/* Slider 1: Monthly Volume */}
                <div>
                  <div className="flex items-baseline justify-between gap-4 mb-2.5">
                    <label
                      htmlFor="monthly-volume-slider"
                      className="text-sm font-semibold text-[#0F172A]"
                    >
                      Monthly Credit Card Volume
                    </label>
                    <span
                      data-testid="estimator-volume-value"
                      className="text-base font-bold text-[#2563EB] tabular-nums whitespace-nowrap"
                    >
                      {formatCurrency(monthlyVolume)} / mo
                    </span>
                  </div>
                  <input
                    id="monthly-volume-slider"
                    type="range"
                    min={minVolume}
                    max={250000}
                    step={500}
                    value={monthlyVolume}
                    onChange={(e) => setMonthlyVolume(Number(e.target.value))}
                    style={{
                      background: `linear-gradient(to right, #2563EB ${volumePct}%, #E2E8F0 ${volumePct}%)`,
                    }}
                    className="w-full payzen-range cursor-pointer"
                  />
                  <div className="mt-2 flex items-center justify-between text-xs text-slate-400 tabular-nums">
                    <span>{formatCurrency(minVolume)}</span>
                    <span>$125,000</span>
                    <span>$250,000</span>
                  </div>
                </div>

                {/* Slider 2: Average Ticket */}
                <div>
                  <div className="flex items-baseline justify-between gap-4 mb-2.5">
                    <label
                      htmlFor="average-ticket-slider"
                      className="text-sm font-semibold text-[#0F172A]"
                    >
                      Average Credit Ticket Size
                    </label>
                    <span
                      data-testid="estimator-ticket-value"
                      className="text-base font-bold text-[#2563EB] tabular-nums whitespace-nowrap"
                    >
                      {formatCurrency(averageTicket)} ({estimate.txCount.toLocaleString('en-US')}{' '}
                      tx/mo)
                    </span>
                  </div>
                  <input
                    id="average-ticket-slider"
                    type="range"
                    min={15}
                    max={200}
                    step={5}
                    value={averageTicket}
                    onChange={(e) => setAverageTicket(Number(e.target.value))}
                    style={{
                      background: `linear-gradient(to right, #2563EB ${ticketPct}%, #E2E8F0 ${ticketPct}%)`,
                    }}
                    className="w-full payzen-range cursor-pointer"
                  />
                  <div className="mt-2 flex items-center justify-between text-xs text-slate-400 tabular-nums">
                    <span>$15</span>
                    <span>$100</span>
                    <span>$200</span>
                  </div>
                </div>
              </div>

              <p className="mt-6 text-xs text-slate-500 leading-relaxed">
                *Illustrative estimate for credit card volume only. PayZen charges 0.5% markup over
                wholesale interchange with $0 extra per-transaction markup. Actual network
                interchange varies by card type, entry method, and industry MCC. Debit card rates
                are quoted separately after underwriting review.
              </p>
            </div>

            {/* Right Results Summary Column */}
            <div className="lg:col-span-6 bg-[#F8FAFC] border border-slate-200/90 rounded-xl p-5 sm:p-6">
              <div className="flex items-start justify-between gap-4 pb-5 border-b border-slate-200/80">
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    Illustrative Annual Credit Savings
                  </p>
                  <div
                    data-testid="estimator-annual-savings"
                    className="mt-1 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#2563EB] tabular-nums"
                  >
                    {formatCurrency(estimate.annualSavings)}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs font-medium text-slate-500">PayZen Credit Markup</p>
                  <div className="mt-1 text-2xl font-bold text-[#0F172A] tabular-nums">
                    {markupPct}%
                  </div>
                </div>
              </div>

              <dl className="mt-5 space-y-3.5 text-sm">
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-slate-600">Standard 2.90% + $0.30 Benchmark</dt>
                  <dd
                    data-testid="estimator-standard-monthly"
                    className="font-semibold text-[#0F172A] tabular-nums whitespace-nowrap"
                  >
                    {formatCurrency(estimate.standardMonthly)}/mo
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <dt className="text-slate-600">PayZen Credit Markup ({markupPct}% only)</dt>
                  <dd
                    data-testid="estimator-payzen-markup"
                    className="font-semibold text-[#0F172A] tabular-nums whitespace-nowrap"
                  >
                    {formatCurrency(estimate.payzenMarkupMonthly)}/mo
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <dt className="text-slate-600">Illustrative Network Interchange (~1.65%)*</dt>
                  <dd
                    data-testid="estimator-interchange"
                    className="font-semibold text-[#0F172A] tabular-nums whitespace-nowrap"
                  >
                    {formatCurrency(estimate.interchangeMonthly)}/mo
                  </dd>
                </div>

                <div className="pt-3.5 border-t border-slate-200/80 flex items-center justify-between gap-4">
                  <dt className="font-semibold text-[#2563EB]">Estimated Monthly Savings</dt>
                  <dd
                    data-testid="estimator-monthly-savings"
                    className="font-bold text-[#2563EB] tabular-nums whitespace-nowrap"
                  >
                    {formatCurrency(estimate.monthlySavings)}/mo
                  </dd>
                </div>
              </dl>

              <button
                type="button"
                onClick={() =>
                  onSelectPlan(
                    'Credit Interchange-Plus (IC + 0.5%)',
                    getVolumeBandForAmount(monthlyVolume)
                  )
                }
                className="mt-6 w-full inline-flex items-center justify-center gap-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold px-5 py-3.5 rounded-xl transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
              >
                <span>Request Verified Rate Proposal</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* 3-Column Merchant Value Highlights */}
        <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
          {VALUE_HIGHLIGHTS.map((item) => (
            <div
              key={item.title}
              className="bg-white border border-slate-200/90 rounded-2xl p-6"
            >
              <h3 className="text-base font-bold text-[#0F172A]">{item.title}</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
