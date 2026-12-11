import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminDashboard } from './components/AdminDashboard';
import { CrmDashboard } from './components/CrmDashboard';
import { Footer } from './components/Footer';
import { HardwareSection } from './components/HardwareSection';
import { HeroSection } from './components/HeroSection';
import { HomeOverviewSection } from './components/HomeOverviewSection';
import { IndustriesSection } from './components/IndustriesSection';
import { MerchantApplicationSection } from './components/MerchantApplicationSection';
import { Navbar } from './components/Navbar';
import { PageBreadcrumb } from './components/PageBreadcrumb';
import { PricingSection } from './components/PricingSection';
import { QuoteSection } from './components/QuoteSection';
import { StatusTrackerSection } from './components/StatusTrackerSection';
import { TerminalDetailPage } from './components/TerminalDetailPage';
import { TestimonialsSection } from './components/TestimonialsSection';
import { usePayzenStore } from './context/PayzenStoreContext';
import type { TerminalFilter } from './utils/estimator';
import {
  getPageTitle,
  normalizeLegacyHash,
  parseRoute,
  type AppRoute,
} from './utils/router';

function readCurrentRoute(): AppRoute {
  if (typeof window === 'undefined') return { page: 'home' };
  return parseRoute(window.location.pathname, window.location.search, window.location.hash);
}

export default function App() {
  const { terminals } = usePayzenStore();
  const [route, setRoute] = useState<AppRoute>(() => readCurrentRoute());
  const [activeFilter, setActiveFilter] = useState<TerminalFilter>('all');
  const [preselectedInterest, setPreselectedInterest] = useState<string>('Clover Station Duo');
  const [preselectedVolume, setPreselectedVolume] = useState<string>('$15,000 – $50,000');
  const [trackedReferenceId, setTrackedReferenceId] = useState<string | undefined>(() => {
    const initial = readCurrentRoute();
    return initial.page === 'track' ? initial.refId : undefined;
  });

  // Normalize legacy hash URLs (e.g. /#pricing -> /pricing) on initial load
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const legacy = normalizeLegacyHash(window.location.hash);
    if (legacy) {
      window.history.replaceState(null, '', legacy);
      setRoute(parseRoute(legacy, '', ''));
    }
  }, []);

  // Keep state synced with browser Back/Forward navigation and hash changes
  useEffect(() => {
    const syncFromLocation = () => {
      const legacy = normalizeLegacyHash(window.location.hash);
      if (legacy) {
        window.history.replaceState(null, '', legacy);
      }
      const next = readCurrentRoute();
      setRoute(next);
      if (next.page === 'track' && next.refId) {
        setTrackedReferenceId(next.refId);
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    };

    window.addEventListener('popstate', syncFromLocation);
    window.addEventListener('hashchange', syncFromLocation);
    return () => {
      window.removeEventListener('popstate', syncFromLocation);
      window.removeEventListener('hashchange', syncFromLocation);
    };
  }, []);

  const currentTerminal = useMemo(() => {
    if (route.page !== 'terminal-detail') return undefined;
    return terminals.find((t) => t.id === route.terminalId);
  }, [route, terminals]);

  // Update document title for every page
  useEffect(() => {
    document.title = getPageTitle(route, currentTerminal?.name);
  }, [route, currentTerminal]);

  const navigate = useCallback((path: string) => {
    const url = new URL(path, window.location.origin);
    const fullTarget = `${url.pathname}${url.search}`;
    const currentFull = `${window.location.pathname}${window.location.search}`;
    if (fullTarget !== currentFull) {
      window.history.pushState(null, '', fullTarget);
    }
    const nextRoute = parseRoute(url.pathname, url.search, '');
    setRoute(nextRoute);
    if (nextRoute.page === 'track' && nextRoute.refId) {
      setTrackedReferenceId(nextRoute.refId);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleSelectTerminalQuote = useCallback(
    (terminalName: string) => {
      setPreselectedInterest(terminalName);
      navigate('/quote');
    },
    [navigate]
  );

  const handleApplyWithTerminal = useCallback(
    (terminalName: string) => {
      setPreselectedInterest(terminalName);
      navigate('/apply');
    },
    [navigate]
  );

  const handleSelectPlan = useCallback(
    (interestValue: string, volumeBand?: string) => {
      setPreselectedInterest(interestValue);
      if (volumeBand) {
        setPreselectedVolume(volumeBand);
      }
      navigate('/quote');
    },
    [navigate]
  );

  const handleInspectHardware = useCallback(
    (filter: TerminalFilter) => {
      setActiveFilter(filter);
      navigate('/pos-systems');
    },
    [navigate]
  );

  const handleOpenTerminalPage = useCallback(
    (terminalId: string) => {
      navigate(`/pos-systems/${encodeURIComponent(terminalId)}`);
    },
    [navigate]
  );

  const handleTrackReference = useCallback(
    (refId: string) => {
      setTrackedReferenceId(refId);
      navigate(`/track?ref=${encodeURIComponent(refId)}`);
    },
    [navigate]
  );

  if (route.page === 'admin') {
    return <AdminDashboard onExitAdmin={() => navigate('/')} />;
  }

  if (route.page === 'crm') {
    return <CrmDashboard onExitCrm={() => navigate('/')} />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#0F172A]">
      <Navbar currentPage={route.page} onNavigate={navigate} />

      <main className="flex-1 flex flex-col">
        {route.page === 'home' && (
          <>
            <HeroSection onNavigate={navigate} />
            <HomeOverviewSection onNavigate={navigate} />
          </>
        )}

        {route.page === 'pos-systems' && (
          <>
            <PageBreadcrumb
              items={[{ label: 'Home', href: '/' }, { label: 'POS Systems' }]}
              onNavigate={navigate}
            />
            <HardwareSection
              activeFilter={activeFilter}
              onFilterChange={setActiveFilter}
              onSelectTerminalQuote={handleSelectTerminalQuote}
              onOpenTerminalPage={handleOpenTerminalPage}
            />
          </>
        )}

        {route.page === 'terminal-detail' && (
          <>
            <PageBreadcrumb
              items={[
                { label: 'Home', href: '/' },
                { label: 'POS Systems', href: '/pos-systems' },
                { label: currentTerminal?.name || 'Terminal Details' },
              ]}
              onNavigate={navigate}
            />
            <TerminalDetailPage
              terminalId={route.terminalId}
              onNavigate={navigate}
              onSelectTerminalQuote={handleSelectTerminalQuote}
              onApplyWithTerminal={handleApplyWithTerminal}
            />
          </>
        )}

        {route.page === 'pricing' && (
          <>
            <PageBreadcrumb
              items={[{ label: 'Home', href: '/' }, { label: 'Pricing & Calculator' }]}
              onNavigate={navigate}
            />
            <div className="flex-1 bg-[#F8FAFC]">
              <PricingSection onSelectPlan={handleSelectPlan} />
            </div>
          </>
        )}

        {route.page === 'industries' && (
          <>
            <PageBreadcrumb
              items={[{ label: 'Home', href: '/' }, { label: 'Industries' }]}
              onNavigate={navigate}
            />
            <IndustriesSection
              onAskSpecialist={() => navigate('/quote')}
              onInspectHardware={handleInspectHardware}
            />
          </>
        )}

        {route.page === 'testimonials' && (
          <>
            <PageBreadcrumb
              items={[{ label: 'Home', href: '/' }, { label: 'Merchant Testimonials' }]}
              onNavigate={navigate}
              variant="dark"
            />
            <div className="flex-1 bg-[#081122]">
              <TestimonialsSection onNavigate={navigate} />
            </div>
          </>
        )}

        {route.page === 'apply' && (
          <>
            <PageBreadcrumb
              items={[{ label: 'Home', href: '/' }, { label: 'US & Canada Merchant Application' }]}
              onNavigate={navigate}
            />
            <div className="flex-1 bg-[#F8FAFC]">
              <MerchantApplicationSection
                preselectedHardware={preselectedInterest}
                onTrackReference={handleTrackReference}
              />
            </div>
          </>
        )}

        {route.page === 'quote' && (
          <>
            <PageBreadcrumb
              items={[{ label: 'Home', href: '/' }, { label: 'Get a Free Quote' }]}
              onNavigate={navigate}
            />
            <div className="flex-1 bg-[#F8FAFC]">
              <QuoteSection
                preselectedInterest={preselectedInterest}
                preselectedVolume={preselectedVolume}
                onTrackReference={handleTrackReference}
              />
            </div>
          </>
        )}

        {route.page === 'track' && (
          <>
            <PageBreadcrumb
              items={[{ label: 'Home', href: '/' }, { label: 'Live Status Tracker' }]}
              onNavigate={navigate}
            />
            <div className="flex-1 bg-white">
              <StatusTrackerSection initialReferenceId={route.refId || trackedReferenceId} />
            </div>
          </>
        )}
      </main>

      <Footer
        onNavigate={navigate}
        onRequestAudit={() => handleSelectPlan('Custom Merchant Proposal')}
      />
    </div>
  );
}
