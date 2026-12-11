import type { MouseEvent } from 'react';
import { ArrowRight } from 'lucide-react';
import { usePayzenStore } from '../context/PayzenStoreContext';
import { shouldHandleClientNav } from '../utils/router';

interface TestimonialsSectionProps {
  onNavigate?: (path: string) => void;
}

export function TestimonialsSection({ onNavigate }: TestimonialsSectionProps) {
  const { testimonials } = usePayzenStore();

  const handleLink = (path: string) => (e: MouseEvent<HTMLAnchorElement>) => {
    if (!onNavigate || !shouldHandleClientNav(e)) return;
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <section id="testimonials" className="bg-[#081122] text-white py-14 sm:py-16 lg:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <p className="text-xs font-bold tracking-[0.08em] uppercase text-[#60A5FA]">
            MERCHANT RESULTS
          </p>
          <h1 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight text-white leading-[1.15] [text-wrap:balance]">
            Measured savings and reliable hardware across thousands of counters.
          </h1>
        </div>

        <div className="mt-10 grid grid-cols-1 lg:grid-cols-3 gap-6">
          {testimonials.map((item) => (
            <article
              key={item.id}
              className="bg-[#101C33] border border-white/10 rounded-2xl p-6 sm:p-7 flex flex-col justify-between"
            >
              <div>
                <h2 className="text-base font-bold text-[#60A5FA]">{item.metric}</h2>
                <blockquote className="mt-4 text-sm sm:text-[15px] text-slate-200 leading-relaxed">
                  {item.quote}
                </blockquote>
              </div>

              <div className="mt-6 pt-5 border-t border-white/10">
                <p className="text-sm font-bold text-white">{item.author}</p>
                <p className="mt-0.5 text-xs text-slate-400">{item.role}</p>
              </div>
            </article>
          ))}
        </div>

        {onNavigate && (
          <div className="mt-14 pt-10 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div>
              <h2 className="text-xl font-bold text-white">
                See what PayZen can save your business.
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                Request a side-by-side statement comparison or start your merchant application online.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <a
                href="/quote"
                onClick={handleLink('/quote')}
                className="inline-flex items-center gap-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold px-5 py-3 rounded-lg transition-colors whitespace-nowrap"
              >
                <span>Get a Free Quote</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>
              <a
                href="/apply"
                onClick={handleLink('/apply')}
                className="inline-flex items-center justify-center bg-white/[0.06] hover:bg-white/[0.12] text-white border border-slate-600/80 text-sm font-semibold px-5 py-3 rounded-lg transition-colors whitespace-nowrap"
              >
                Start Application
              </a>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
