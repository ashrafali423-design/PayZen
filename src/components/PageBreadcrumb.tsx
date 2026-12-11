import { ArrowLeft, ChevronRight } from 'lucide-react';
import { shouldHandleClientNav } from '../utils/router';

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface PageBreadcrumbProps {
  items: BreadcrumbItem[];
  onNavigate: (path: string) => void;
  variant?: 'light' | 'dark';
}

export function PageBreadcrumb({
  items,
  onNavigate,
  variant = 'light',
}: PageBreadcrumbProps) {
  const isDark = variant === 'dark';

  const handleLinkClick = (path: string) => (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!shouldHandleClientNav(e)) return;
    e.preventDefault();
    onNavigate(path);
  };

  const parentItem = items.length >= 2 ? items[items.length - 2] : { label: 'Home', href: '/' };

  return (
    <div
      className={
        isDark
          ? 'bg-[#060D1B] border-b border-white/10 text-slate-400'
          : 'bg-[#F8FAFC] border-b border-slate-200/80 text-slate-500'
      }
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4 text-xs sm:text-sm">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 min-w-0">
          {items.map((item, idx) => {
            const isLast = idx === items.length - 1;
            return (
              <span key={`${item.label}-${idx}`} className="inline-flex items-center gap-1.5 min-w-0">
                {idx > 0 && (
                  <ChevronRight
                    className={`w-3.5 h-3.5 shrink-0 ${isDark ? 'text-slate-600' : 'text-slate-400'}`}
                    aria-hidden="true"
                  />
                )}
                {item.href && !isLast ? (
                  <a
                    href={item.href}
                    onClick={handleLinkClick(item.href)}
                    className={`transition-colors whitespace-nowrap shrink-0 ${
                      isDark ? 'hover:text-white' : 'hover:text-[#0F172A]'
                    }`}
                  >
                    {item.label}
                  </a>
                ) : (
                  <span
                    aria-current={isLast ? 'page' : undefined}
                    className={`font-semibold truncate ${
                      isDark ? 'text-white' : 'text-[#0F172A]'
                    }`}
                  >
                    {item.label}
                  </span>
                )}
              </span>
            );
          })}
        </nav>

        {parentItem?.href && (
          <a
            href={parentItem.href}
            onClick={handleLinkClick(parentItem.href)}
            className={`inline-flex items-center gap-1.5 font-medium transition-colors whitespace-nowrap shrink-0 ${
              isDark
                ? 'text-[#60A5FA] hover:text-[#93C5FD]'
                : 'text-[#2563EB] hover:text-[#1D4ED8]'
            }`}
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to {parentItem.label}</span>
          </a>
        )}
      </div>
    </div>
  );
}
