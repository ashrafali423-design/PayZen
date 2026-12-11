import type { MouseEvent } from 'react';
import { Lock, MapPin, MessageCircle } from 'lucide-react';
import { usePayzenStore } from '../context/PayzenStoreContext';
import { shouldHandleClientNav } from '../utils/router';
import { PayzenLogo } from './PayzenLogo';

interface FooterProps {
  onNavigate: (path: string) => void;
  onRequestAudit: () => void;
}

export function Footer({ onNavigate, onRequestAudit }: FooterProps) {
  const { siteSettings, terminals } = usePayzenStore();

  const splitIndex = Math.ceil(terminals.length / 2);
  const lineupCol1 = terminals.slice(0, splitIndex);
  const lineupCol2 = terminals.slice(splitIndex);

  const phoneDigits = siteSettings.phoneDisplay.replace(/\D/g, '') || '13474252608';
  const whatsappDigits = siteSettings.whatsappDisplay.replace(/\D/g, '') || '13474252608';
  const mapsQuery = encodeURIComponent(
    `${siteSettings.addressLine1}, ${siteSettings.addressLine2}`
  );

  const handleLinkClick = (path: string) => (e: MouseEvent<HTMLAnchorElement>) => {
    if (!shouldHandleClientNav(e)) return;
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <footer className="bg-[#060D1B] text-slate-300 border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-white/10">
          {/* Brand Column */}
          <div className="lg:col-span-4">
            <a
              href="/"
              onClick={handleLinkClick('/')}
              aria-label="PayZen Home"
              className="inline-flex focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA] rounded-lg"
            >
              <PayzenLogo variant="dark" />
            </a>

            <p className="mt-4 text-sm text-slate-400 leading-relaxed max-w-sm">
              North American point-of-sale systems, Clover terminal deployments, and transparent
              merchant processing built for growing businesses across the US &amp; Canada.
            </p>

            <div className="mt-5 space-y-2 text-sm text-slate-400">
              <p>
                Sales &amp; Support:{' '}
                <a
                  href={`tel:+${phoneDigits}`}
                  className="text-white font-semibold hover:text-[#60A5FA] transition-colors tabular-nums"
                >
                  {siteSettings.phoneDisplay}
                </a>
              </p>
              <p>
                24/7 WhatsApp Support:{' '}
                <a
                  href={`https://wa.me/${whatsappDigits}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-emerald-400 font-semibold hover:text-emerald-300 transition-colors tabular-nums inline-flex items-center gap-1.5"
                >
                  <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{siteSettings.whatsappDisplay}</span>
                </a>
              </p>
              <p>
                Email:{' '}
                <a
                  href={`mailto:${siteSettings.supportEmail}`}
                  className="text-white font-semibold hover:text-[#60A5FA] transition-colors"
                >
                  {siteSettings.supportEmail}
                </a>
              </p>
              <div className="flex items-start gap-1.5 pt-0.5">
                <span className="shrink-0">Address:</span>
                <a
                  href={`https://maps.google.com/?q=${mapsQuery}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-white font-semibold hover:text-[#60A5FA] transition-colors inline-flex items-start gap-1.5"
                >
                  <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#60A5FA]" aria-hidden="true" />
                  <address className="not-italic leading-snug">
                    {siteSettings.addressLine1}
                    <br />
                    {siteSettings.addressLine2}
                  </address>
                </a>
              </div>
              <p className="text-slate-400 pt-0.5">Serving US &amp; Canada Merchants</p>
            </div>
          </div>

          {/* Clover POS Lineup */}
          <div className="lg:col-span-3">
            <h3 className="text-sm font-bold text-white tracking-tight">Clover POS Lineup</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {lineupCol1.map((item) => (
                <li key={item.id}>
                  <a
                    href={`/pos-systems/${item.id}`}
                    onClick={handleLinkClick(`/pos-systems/${item.id}`)}
                    className="text-slate-400 hover:text-white transition-colors"
                  >
                    {item.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Countertop & Kitchen */}
          <div className="lg:col-span-3">
            <h3 className="text-sm font-bold text-white tracking-tight">
              Countertop, Kiosk &amp; Kitchen
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {lineupCol2.map((item) => (
                <li key={item.id}>
                  <a
                    href={`/pos-systems/${item.id}`}
                    onClick={handleLinkClick(`/pos-systems/${item.id}`)}
                    className="text-slate-400 hover:text-white transition-colors"
                  >
                    {item.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Solutions & Pricing */}
          <div className="lg:col-span-2">
            <h3 className="text-sm font-bold text-white tracking-tight">Solutions &amp; Pricing</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <a
                  href="/pos-systems"
                  onClick={handleLinkClick('/pos-systems')}
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  All Clover POS Systems
                </a>
              </li>
              <li>
                <a
                  href="/pricing"
                  onClick={handleLinkClick('/pricing')}
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  Transparent Processing Rates
                </a>
              </li>
              <li>
                <a
                  href="/industries"
                  onClick={handleLinkClick('/industries')}
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  Industries We Serve
                </a>
              </li>
              <li>
                <a
                  href="/testimonials"
                  onClick={handleLinkClick('/testimonials')}
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  Merchant Testimonials
                </a>
              </li>
              <li>
                <a
                  href="/apply"
                  onClick={handleLinkClick('/apply')}
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  US &amp; Canada Merchant Application
                </a>
              </li>
              <li>
                <a
                  href="/track"
                  onClick={handleLinkClick('/track')}
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  Track Application Status
                </a>
              </li>
              <li>
                <a
                  href="/quote"
                  onClick={(e) => {
                    if (!shouldHandleClientNav(e)) return;
                    e.preventDefault();
                    onRequestAudit();
                  }}
                  className="text-[#60A5FA] hover:text-[#93C5FD] font-semibold transition-colors"
                >
                  Request a Custom Rate Audit
                </a>
              </li>
              <li className="pt-2 border-t border-white/10">
                <a
                  href="/admin"
                  data-testid="footer-admin-portal-btn"
                  onClick={handleLinkClick('/admin')}
                  className="inline-flex items-center gap-1.5 text-slate-400 hover:text-white transition-colors"
                >
                  <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Admin Portal</span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Legal Notice */}
        <div className="pt-7 space-y-3 text-xs text-slate-500">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p>&copy; 2026 PayZen Merchant Services LLC. All rights reserved.</p>
            <p>
              PCI DSS Level 1 Compliant · Authorized Clover Reseller · Registered ISO/MSP of US
              Partner Banks
            </p>
          </div>
          <p className="text-[11px] leading-relaxed text-slate-500 border-t border-white/5 pt-3">
            Clover and all other product names, logos and brands are the property of their
            respective owners and are used here only to identify hardware that PayZen supplies and
            supports. Their use does not imply affiliation with, endorsement by, or sponsorship
            from their owners.
          </p>
        </div>
      </div>
    </footer>
  );
}
