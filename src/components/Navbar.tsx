import { useState, type MouseEvent } from 'react';
import { Menu, X } from 'lucide-react';
import { shouldHandleClientNav, type AppRoute } from '../utils/router';
import { PayzenLogo } from './PayzenLogo';

interface NavbarProps {
  currentPage: AppRoute['page'];
  onNavigate: (path: string) => void;
}

const NAV_LINKS: { label: string; href: string; matchPages: AppRoute['page'][] }[] = [
  { label: 'POS Systems', href: '/pos-systems', matchPages: ['pos-systems', 'terminal-detail'] },
  { label: 'Pricing', href: '/pricing', matchPages: ['pricing'] },
  { label: 'Industries', href: '/industries', matchPages: ['industries'] },
  { label: 'Testimonials', href: '/testimonials', matchPages: ['testimonials'] },
  { label: 'Apply', href: '/apply', matchPages: ['apply'] },
];

export function Navbar({ currentPage, onNavigate }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLinkClick = (path: string) => (e: MouseEvent<HTMLAnchorElement>) => {
    if (!shouldHandleClientNav(e)) return;
    e.preventDefault();
    setMobileOpen(false);
    onNavigate(path);
  };

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-8 h-16">
          {/* Zone 1: Brand Logo */}
          <a
            href="/"
            onClick={handleLinkClick('/')}
            aria-label="PayZen Home"
            className="inline-flex items-center shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded-md"
          >
            <PayzenLogo variant="light" />
          </a>

          {/* Zone 2: Primary Desktop Navigation */}
          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
          >
            {NAV_LINKS.map((link) => {
              const isActive = link.matchPages.includes(currentPage);
              return (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={handleLinkClick(link.href)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 ${
                    isActive
                      ? 'text-[#0F172A] font-semibold border-[#2563EB]'
                      : 'border-transparent hover:text-[#0F172A] hover:border-slate-300'
                  }`}
                >
                  {link.label}
                </a>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action (Desktop) / Menu Toggle (Mobile) */}
          <div className="flex items-center shrink-0">
            <a
              href="/quote"
              onClick={handleLinkClick('/quote')}
              aria-current={currentPage === 'quote' ? 'page' : undefined}
              className={`hidden md:inline-flex items-center justify-center text-white text-sm font-semibold px-5 py-2.5 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2 ${
                currentPage === 'quote'
                  ? 'bg-[#1D4ED8]'
                  : 'bg-[#2563EB] hover:bg-[#1D4ED8]'
              }`}
            >
              Get a Free Quote
            </a>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-controls="mobile-navigation-drawer"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg text-[#0F172A] hover:bg-slate-100 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
            >
              {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Dropdown Navigation */}
      {mobileOpen && (
        <div
          id="mobile-navigation-drawer"
          className="md:hidden border-t border-slate-200 bg-white px-4 pt-3 pb-5 shadow-lg"
        >
          <nav aria-label="Mobile Navigation" className="flex flex-col space-y-1">
            {NAV_LINKS.map((link) => {
              const isActive = link.matchPages.includes(currentPage);
              return (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={handleLinkClick(link.href)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`px-3 py-3 text-base rounded-lg transition-colors ${
                    isActive
                      ? 'bg-slate-100 text-[#2563EB] font-semibold'
                      : 'font-medium text-slate-700 hover:text-[#0F172A] hover:bg-slate-50'
                  }`}
                >
                  {link.label}
                </a>
              );
            })}
            <a
              href="/track"
              onClick={handleLinkClick('/track')}
              aria-current={currentPage === 'track' ? 'page' : undefined}
              className={`px-3 py-3 text-base rounded-lg transition-colors ${
                currentPage === 'track'
                  ? 'bg-slate-100 text-[#2563EB] font-semibold'
                  : 'font-medium text-slate-700 hover:text-[#0F172A] hover:bg-slate-50'
              }`}
            >
              Track Status
            </a>
            <div className="pt-3 mt-2 border-t border-slate-100">
              <a
                href="/quote"
                onClick={handleLinkClick('/quote')}
                className="block w-full text-center bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold px-5 py-3 rounded-lg transition-colors"
              >
                Get a Free Quote
              </a>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
