import { useState, type MouseEvent } from 'react';
import { ArrowRight, Monitor } from 'lucide-react';
import { HERO_IMAGE, HERO_STATS } from '../data/payzenData';
import { usePayzenStore } from '../context/PayzenStoreContext';
import { shouldHandleClientNav } from '../utils/router';

interface HeroSectionProps {
  onNavigate: (path: string) => void;
}

export function HeroSection({ onNavigate }: HeroSectionProps) {
  const [imgError, setImgError] = useState(false);
  const { siteSettings } = usePayzenStore();

  const liveStats = HERO_STATS.map((stat, idx) =>
    idx === 1 ? { ...stat, value: `${siteSettings.creditMarkupPercent}%` } : stat
  );

  const handleLink = (path: string) => (e: MouseEvent<HTMLAnchorElement>) => {
    if (!shouldHandleClientNav(e)) return;
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <section
      id="top"
      className="bg-[#081122] text-white pt-10 pb-14 sm:pt-14 sm:pb-16 lg:pt-20 lg:pb-20 overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {siteSettings.announcementBanner.trim() && (
          <div className="mb-8 pb-4 border-b border-white/10 text-xs sm:text-sm font-medium text-[#93C5FD]">
            {siteSettings.announcementBanner}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Copy Column */}
          <div className="lg:col-span-6">
            <p className="text-xs sm:text-sm font-medium text-[#7AA7F9] tracking-wide mb-4">
              {siteSettings.heroEyebrow}
            </p>

            <h1 className="text-4xl sm:text-5xl lg:text-[56px] font-extrabold tracking-tight leading-[1.08] text-white [text-wrap:balance]">
              {siteSettings.heroTitleLine1}
              <br />
              {siteSettings.heroTitleLine2}
            </h1>

            <p className="mt-5 text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
              {siteSettings.heroSubtitle}
            </p>

            <div className="mt-8 flex flex-col sm:flex-row items-start sm:items-center gap-3.5">
              <a
                href="/quote"
                onClick={handleLink('/quote')}
                className="inline-flex items-center justify-center gap-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold text-base px-6 py-3.5 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA] focus-visible:ring-offset-2 focus-visible:ring-offset-[#081122]"
              >
                <span>Get a Free Quote</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>

              <a
                href="/pos-systems"
                onClick={handleLink('/pos-systems')}
                className="inline-flex items-center justify-center bg-white/[0.04] hover:bg-white/[0.1] text-white border border-slate-600/80 font-semibold text-base px-6 py-3.5 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
              >
                Explore POS Systems
              </a>
            </div>
          </div>

          {/* Right Media Card Column */}
          <div className="lg:col-span-6">
            <div className="relative rounded-2xl overflow-hidden border border-white/10 bg-[#0F1B33] shadow-2xl aspect-[16/10] sm:aspect-[16/10]">
              {!imgError ? (
                <img
                  src={HERO_IMAGE}
                  alt="Clover Station POS system on a cafe counter accepting EMV and tap-to-pay transactions"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover object-center"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-[#0F1B33] to-[#1E3A5F] p-8 text-center">
                  <Monitor className="w-12 h-12 text-[#60A5FA]" aria-hidden="true" />
                  <p className="text-lg font-semibold text-white">Clover Station POS System</p>
                </div>
              )}

              {/* Bottom Scrim Caption matching reference video */}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#060D1B]/95 via-[#060D1B]/70 to-transparent pt-12 pb-4 px-5">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-1 text-xs sm:text-sm">
                  <span className="font-semibold text-white">Clover Station POS System</span>
                  <span className="text-slate-300">EMV · Tap-to-Pay · Dual Pricing Ready</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 4-Column Hero Metrics Strip */}
        <div className="mt-12 pt-9 border-t border-white/10 grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-7">
          {liveStats.map((stat) => (
            <div key={stat.label}>
              <div className="text-2xl sm:text-3xl font-bold tracking-tight text-white tabular-nums">
                {stat.value}
              </div>
              <p className="mt-1.5 text-xs sm:text-sm text-slate-400 leading-snug">{stat.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
