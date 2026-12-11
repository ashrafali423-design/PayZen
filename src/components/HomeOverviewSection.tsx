import { ArrowRight } from 'lucide-react';
import { usePayzenStore } from '../context/PayzenStoreContext';
import { shouldHandleClientNav } from '../utils/router';

interface HomeOverviewSectionProps {
  onNavigate: (path: string) => void;
}

export function HomeOverviewSection({ onNavigate }: HomeOverviewSectionProps) {
  const { terminals, pricingPlans, testimonials, siteSettings } = usePayzenStore();

  const handleLink = (path: string) => (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!shouldHandleClientNav(e)) return;
    e.preventDefault();
    onNavigate(path);
  };

  const destinations = [
    {
      number: '01',
      title: 'Clover POS Hardware Lineup',
      meta: `${terminals.length} pre-programmed Clover devices`,
      description:
        'Compare countertop registers, handheld flex units, self-service kiosks, mobile readers, and kitchen display systems with full specs.',
      href: '/pos-systems',
      cta: 'Browse POS Systems',
    },
    {
      number: '02',
      title: 'Transparent Pricing & Calculator',
      meta: `${siteSettings.creditMarkupPercent}% credit markup · $0 monthly fee · ${pricingPlans.length} plans`,
      description:
        'Estimate annual credit card processing savings over standard 2.90% + $0.30 rates and review free terminal placement options.',
      href: '/pricing',
      cta: 'Open Pricing & Calculator',
    },
    {
      number: '03',
      title: 'Industries We Serve',
      meta: 'Restaurants · Retail · Salons · Service Businesses',
      description:
        'Explore tailored Clover terminal bundles, tip prompts, inventory sync, and tableside workflows built for your vertical.',
      href: '/industries',
      cta: 'Explore Industries',
    },
    {
      number: '04',
      title: 'US & Canada Merchant Application',
      meta: '24–48 hr approval · PDF underwriting packet',
      description:
        'Submit your US or Canadian merchant onboarding application online with direct document upload and instant confirmation PDF.',
      href: '/apply',
      cta: 'Start Merchant Application',
    },
  ];

  return (
    <>
      <section className="bg-white py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <p className="text-xs font-bold tracking-[0.06em] text-[#2563EB]">
              Explore PayZen
            </p>
            <h2 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0F172A] leading-[1.15] [text-wrap:balance]">
              Everything you need to launch and manage your Clover POS.
            </h2>
            <p className="mt-4 text-base text-slate-600 leading-relaxed">
              Open any dedicated section below to compare hardware specifications, model your
              processing savings, apply online, or track an existing submission.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
            {destinations.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={handleLink(item.href)}
                className="group bg-white border border-slate-200 hover:border-[#2563EB]/50 rounded-2xl p-6 sm:p-7 flex flex-col justify-between transition-all hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
              >
                <div>
                  <div className="flex items-center justify-between gap-4 text-xs">
                    <span className="font-bold tracking-wider text-[#2563EB] tabular-nums">
                      {item.number}
                    </span>
                    <span className="text-slate-500 font-medium">{item.meta}</span>
                  </div>
                  <h3 className="mt-3 text-xl sm:text-2xl font-bold text-[#0F172A] tracking-tight group-hover:text-[#2563EB] transition-colors">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                    {item.description}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100 inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] group-hover:text-[#1D4ED8]">
                  <span>{item.cta}</span>
                  <ArrowRight
                    className="w-4 h-4 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </div>
              </a>
            ))}
          </div>

          {/* Secondary Utility Pages Row */}
          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
            <a
              href="/testimonials"
              onClick={handleLink('/testimonials')}
              className="group bg-[#F8FAFC] border border-slate-200 hover:border-[#2563EB]/50 rounded-2xl p-6 flex items-center justify-between gap-4 transition-all hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
            >
              <div>
                <p className="text-xs font-medium text-slate-500">
                  Verified Merchant Results · {testimonials.length} stories
                </p>
                <h3 className="mt-1 text-lg font-bold text-[#0F172A] group-hover:text-[#2563EB] transition-colors">
                  Read Merchant Testimonials
                </h3>
              </div>
              <ArrowRight
                className="w-5 h-5 text-[#2563EB] shrink-0 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </a>

            <a
              href="/track"
              onClick={handleLink('/track')}
              className="group bg-[#F8FAFC] border border-slate-200 hover:border-[#2563EB]/50 rounded-2xl p-6 flex items-center justify-between gap-4 transition-all hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
            >
              <div>
                <p className="text-xs font-medium text-slate-500">
                  Real-Time Underwriting Status · Privacy Protected
                </p>
                <h3 className="mt-1 text-lg font-bold text-[#0F172A] group-hover:text-[#2563EB] transition-colors">
                  Track Your Quote or Application
                </h3>
              </div>
              <ArrowRight
                className="w-5 h-5 text-[#2563EB] shrink-0 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </a>
          </div>
        </div>
      </section>

      {/* Conversion Banner */}
      <section className="bg-[#081122] text-white py-14 sm:py-16 border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-2xl">
            <p className="text-xs font-bold tracking-[0.08em] uppercase text-[#60A5FA]">
              FREE SIDE-BY-SIDE RATE AUDIT
            </p>
            <h2 className="mt-2.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-white [text-wrap:balance]">
              Ready for a tailored Clover quote or verified statement audit?
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed">
              Speak directly with our Brooklyn-based US &amp; Canada onboarding specialists or
              request your custom proposal online in under two minutes.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3.5 shrink-0">
            <a
              href="/quote"
              onClick={handleLink('/quote')}
              className="inline-flex items-center justify-center gap-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold text-sm sm:text-base px-6 py-3.5 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <span>Get a Free Quote</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>
            <a
              href="/apply"
              onClick={handleLink('/apply')}
              className="inline-flex items-center justify-center bg-white/[0.06] hover:bg-white/[0.12] text-white border border-slate-600/80 font-semibold text-sm sm:text-base px-6 py-3.5 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Apply Now
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
