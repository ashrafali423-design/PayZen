import type { MouseEvent } from 'react';

export type AppRoute =
  | { page: 'home' }
  | { page: 'pos-systems' }
  | { page: 'terminal-detail'; terminalId: string }
  | { page: 'pricing' }
  | { page: 'industries' }
  | { page: 'testimonials' }
  | { page: 'apply' }
  | { page: 'quote' }
  | { page: 'track'; refId?: string }
  | { page: 'admin' }
  | { page: 'crm' };

const HASH_TO_PATH: Record<string, string> = {
  '#top': '/',
  '#pos-systems': '/pos-systems',
  '#pricing': '/pricing',
  '#industries': '/industries',
  '#testimonials': '/testimonials',
  '#apply': '/apply',
  '#quote': '/quote',
  '#track': '/track',
  '#admin': '/admin',
  '#crm': '/crm',
};

export function normalizeLegacyHash(hash: string): string | null {
  const key = hash.trim().toLowerCase();
  return HASH_TO_PATH[key] || null;
}

export function parseRoute(pathname: string, search = '', hash = ''): AppRoute {
  const legacyPath = normalizeLegacyHash(hash);
  const rawPath = legacyPath || pathname || '/';
  const cleaned = rawPath.replace(/\/+$/, '') || '/';

  if (cleaned === '/' || cleaned === '/home') {
    return { page: 'home' };
  }
  if (cleaned === '/pos-systems') {
    return { page: 'pos-systems' };
  }
  if (cleaned.startsWith('/pos-systems/')) {
    const terminalId = decodeURIComponent(cleaned.slice('/pos-systems/'.length));
    if (terminalId) {
      return { page: 'terminal-detail', terminalId };
    }
    return { page: 'pos-systems' };
  }
  if (cleaned === '/pricing') {
    return { page: 'pricing' };
  }
  if (cleaned === '/industries') {
    return { page: 'industries' };
  }
  if (cleaned === '/testimonials') {
    return { page: 'testimonials' };
  }
  if (cleaned === '/apply') {
    return { page: 'apply' };
  }
  if (cleaned === '/quote') {
    return { page: 'quote' };
  }
  if (cleaned === '/track') {
    const params = new URLSearchParams(search);
    const refId = params.get('ref')?.trim().toUpperCase() || undefined;
    return { page: 'track', refId };
  }
  if (cleaned === '/admin') {
    return { page: 'admin' };
  }
  if (cleaned === '/crm') {
    return { page: 'crm' };
  }

  return { page: 'home' };
}

export function getPageTitle(route: AppRoute, terminalName?: string): string {
  switch (route.page) {
    case 'pos-systems':
      return 'Clover POS Systems — PayZen';
    case 'terminal-detail':
      return `${terminalName || 'Clover Terminal'} — PayZen POS Systems`;
    case 'pricing':
      return 'Transparent Pricing & Rate Calculator — PayZen';
    case 'industries':
      return 'Industries We Serve — PayZen';
    case 'testimonials':
      return 'Merchant Testimonials & Results — PayZen';
    case 'apply':
      return 'US & Canada Merchant Application — PayZen';
    case 'quote':
      return 'Get a Free Quote — PayZen';
    case 'track':
      return 'Live Application Status Tracker — PayZen';
    case 'admin':
      return 'Admin Portal — PayZen';
    case 'crm':
      return 'Customer CRM — PayZen';
    case 'home':
    default:
      return 'Payzen | Clover POS Systems & Merchant Services US & Canada';
  }
}

/**
 * Returns true if the click should be handled by the client-side router,
 * leaving Cmd/Ctrl/Shift/middle-click free to open the URL in a separate browser tab.
 */
export function shouldHandleClientNav(e: MouseEvent<HTMLAnchorElement>): boolean {
  if (e.defaultPrevented) return false;
  if (e.button !== 0) return false;
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return false;
  return true;
}
