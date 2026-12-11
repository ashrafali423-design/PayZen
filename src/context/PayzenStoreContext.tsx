import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  CLOVER_TERMINALS,
  PRICING_PLANS,
  TESTIMONIALS,
  type CloverTerminal,
  type PricingPlan,
  type TestimonialItem,
} from '../data/payzenData';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';

const BOOTSTRAP_ADMIN_EMAIL = 'ashrafali423@gmail.com';

export type SubmissionStatusValue = 'new' | 'reviewing' | 'contacted' | 'approved' | 'archived';

export interface SiteSettings {
  heroEyebrow: string;
  heroTitleLine1: string;
  heroTitleLine2: string;
  heroSubtitle: string;
  announcementBanner: string;
  phoneDisplay: string;
  whatsappDisplay: string;
  supportEmail: string;
  addressLine1: string;
  addressLine2: string;
  creditMarkupPercent: number;
  minMonthlyVolume: number;
}

export interface DynamicTerminal extends CloverTerminal {
  sortOrder: number;
  active: boolean;
}

export interface DynamicPricingPlan extends PricingPlan {
  badge: string;
  featured: boolean;
  sortOrder: number;
}

export interface DynamicTestimonial extends TestimonialItem {
  id: string;
  sortOrder: number;
}

export interface SubmissionRecord {
  referenceId: string;
  kind: 'quote' | 'application';
  region: 'us' | 'ca' | '';
  contactName: string;
  businessName: string;
  dbaName: string;
  businessStructure: string;
  businessType: string;
  email: string;
  phone: string;
  stateOrProvince: string;
  monthlyVolume: string;
  interest: string;
  hstGstNumber: string;
  notes: string;
  pdfFilename: string;
  attachmentCount: number;
  attachmentNames: string[];
  status: SubmissionStatusValue;
  adminNotes: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface SubmissionStatusPublic {
  referenceId: string;
  kind: 'quote' | 'application';
  region: 'us' | 'ca' | '';
  interest: string;
  attachmentCount: number;
  status: SubmissionStatusValue;
  statusMessage: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface PersistSubmissionInput {
  referenceId: string;
  kind: 'quote' | 'application';
  region: 'us' | 'ca' | '';
  contactName: string;
  businessName: string;
  dbaName: string;
  businessStructure: string;
  businessType: string;
  email: string;
  phone: string;
  stateOrProvince: string;
  monthlyVolume: string;
  interest: string;
  hstGstNumber: string;
  notes: string;
  pdfFilename: string;
  attachmentCount: number;
  attachmentNames: string[];
}

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  heroEyebrow: 'US & Canada Merchant Services · Authorized Clover POS Partner',
  heroTitleLine1: 'Smarter Payments.',
  heroTitleLine2: 'Better Business.',
  heroSubtitle:
    'Power your business with reliable POS technology and competitive payment processing solutions. Simplify transactions and focus on what matters most — growing your business.',
  announcementBanner: '',
  phoneDisplay: '+1 (347) 425-2608',
  whatsappDisplay: '+1 347-425-2608',
  supportEmail: 'support@payzenusca.com',
  addressLine1: '400 Cozine Ave',
  addressLine2: 'Brooklyn, NY 11207',
  creditMarkupPercent: 0.5,
  minMonthlyVolume: 1500,
};

const DEFAULT_DYNAMIC_TERMINALS: DynamicTerminal[] = CLOVER_TERMINALS.map((t, index) => ({
  ...t,
  sortOrder: index,
  active: true,
}));

const DEFAULT_DYNAMIC_PLANS: DynamicPricingPlan[] = PRICING_PLANS.map((p, index) => ({
  ...p,
  badge: p.badge ?? '',
  featured: Boolean(p.featured),
  sortOrder: index,
}));

const DEFAULT_DYNAMIC_TESTIMONIALS: DynamicTestimonial[] = TESTIMONIALS.map((t, index) => ({
  ...t,
  id: `testimonial-${index + 1}`,
  sortOrder: index,
}));

function clampStr(val: string, maxLen: number): string {
  return String(val ?? '').trim().slice(0, maxLen);
}

function toSafeDocId(raw: string): string {
  const cleaned = String(raw || '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return cleaned || `item-${Date.now()}`;
}

function tsToMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (val && typeof val === 'object' && 'toMillis' in val && typeof (val as { toMillis: () => number }).toMillis === 'function') {
    return (val as { toMillis: () => number }).toMillis();
  }
  return Date.now();
}

interface PayzenStoreContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  siteSettings: SiteSettings;
  terminals: DynamicTerminal[];
  allTerminals: DynamicTerminal[];
  pricingPlans: DynamicPricingPlan[];
  testimonials: DynamicTestimonial[];
  submissions: SubmissionRecord[];
  isCatalogSeeded: boolean;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  seedDefaultCatalog: () => Promise<void>;
  saveSiteSettings: (settings: SiteSettings) => Promise<void>;
  saveTerminal: (terminal: DynamicTerminal) => Promise<void>;
  deleteTerminal: (id: string) => Promise<void>;
  savePricingPlan: (plan: DynamicPricingPlan) => Promise<void>;
  deletePricingPlan: (id: string) => Promise<void>;
  saveTestimonial: (item: DynamicTestimonial) => Promise<void>;
  deleteTestimonial: (id: string) => Promise<void>;
  persistSubmissionToFirestore: (input: PersistSubmissionInput) => Promise<void>;
  lookupSubmissionStatus: (referenceId: string) => Promise<SubmissionStatusPublic | null>;
  updateSubmissionWorkflow: (
    referenceId: string,
    status: SubmissionStatusValue,
    adminNotes: string,
    statusMessage: string
  ) => Promise<void>;
  deleteSubmission: (referenceId: string) => Promise<void>;
}

const PayzenStoreContext = createContext<PayzenStoreContextValue | null>(null);

export function PayzenStoreProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  const [siteSettings, setSiteSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [remoteTerminals, setRemoteTerminals] = useState<DynamicTerminal[] | null>(null);
  const [remotePlans, setRemotePlans] = useState<DynamicPricingPlan[] | null>(null);
  const [remoteTestimonials, setRemoteTestimonials] = useState<DynamicTestimonial[] | null>(null);
  const [submissions, setSubmissions] = useState<SubmissionRecord[]>([]);
  const [hasRemoteSettings, setHasRemoteSettings] = useState(false);

  // 1. Auth & Admin RBAC listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser || !nextUser.emailVerified) {
        setIsAdmin(false);
        setAuthReady(true);
        return;
      }

      if (nextUser.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL) {
        setIsAdmin(true);
        setAuthReady(true);
        return;
      }

      try {
        const adminDoc = await getDoc(doc(db, 'admins', nextUser.uid));
        setIsAdmin(adminDoc.exists() && adminDoc.data()?.role === 'admin');
      } catch {
        setIsAdmin(false);
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsubscribe();
  }, []);

  // 2. Real-time Site Settings listener
  useEffect(() => {
    const ref = doc(db, 'site_settings', 'main');
    const unsubscribe = onSnapshot(
      ref,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          setHasRemoteSettings(true);
          setSiteSettings({
            heroEyebrow: String(data.heroEyebrow || DEFAULT_SITE_SETTINGS.heroEyebrow),
            heroTitleLine1: String(data.heroTitleLine1 || DEFAULT_SITE_SETTINGS.heroTitleLine1),
            heroTitleLine2: String(data.heroTitleLine2 || DEFAULT_SITE_SETTINGS.heroTitleLine2),
            heroSubtitle: String(data.heroSubtitle || DEFAULT_SITE_SETTINGS.heroSubtitle),
            announcementBanner: String(data.announcementBanner ?? ''),
            phoneDisplay: String(data.phoneDisplay || DEFAULT_SITE_SETTINGS.phoneDisplay),
            whatsappDisplay: String(data.whatsappDisplay || DEFAULT_SITE_SETTINGS.whatsappDisplay),
            supportEmail: String(data.supportEmail || DEFAULT_SITE_SETTINGS.supportEmail),
            addressLine1: String(data.addressLine1 || DEFAULT_SITE_SETTINGS.addressLine1),
            addressLine2: String(data.addressLine2 || DEFAULT_SITE_SETTINGS.addressLine2),
            creditMarkupPercent:
              typeof data.creditMarkupPercent === 'number'
                ? data.creditMarkupPercent
                : DEFAULT_SITE_SETTINGS.creditMarkupPercent,
            minMonthlyVolume:
              typeof data.minMonthlyVolume === 'number'
                ? data.minMonthlyVolume
                : DEFAULT_SITE_SETTINGS.minMonthlyVolume,
          });
        } else {
          setHasRemoteSettings(false);
        }
      },
      (error) => {
        console.warn('Site settings listener warning:', error.message);
      }
    );
    return () => unsubscribe();
  }, []);

  // 3. Real-time Terminals listener (admins see all; public queries active == true)
  useEffect(() => {
    if (!authReady) return;
    const terminalsRef = collection(db, 'terminals');
    const q = isAdmin ? query(terminalsRef) : query(terminalsRef, where('active', '==', true));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        if (snapshot.empty) {
          setRemoteTerminals(null);
          return;
        }
        const items: DynamicTerminal[] = snapshot.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              name: String(data.name || ''),
              category: data.category as CloverTerminal['category'],
              kicker: String(data.kicker || ''),
              description: String(data.description || ''),
              image: String(data.image || ''),
              imageAlt: String(data.imageAlt || ''),
              specs: Array.isArray(data.specs) ? data.specs.map(String) : [],
              connectivity: String(data.connectivity || ''),
              idealFor: String(data.idealFor || ''),
              sortOrder: typeof data.sortOrder === 'number' ? data.sortOrder : 0,
              active: Boolean(data.active),
            };
          })
          .sort((a, b) => a.sortOrder - b.sortOrder);
        setRemoteTerminals(items);
      },
      (error) => {
        console.warn('Terminals listener warning:', error.message);
      }
    );
    return () => unsubscribe();
  }, [authReady, isAdmin]);

  // 4. Real-time Pricing Plans listener
  useEffect(() => {
    const q = query(collection(db, 'pricing_plans'), where('sortOrder', '>=', 0), orderBy('sortOrder', 'asc'));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        if (snapshot.empty) {
          setRemotePlans(null);
          return;
        }
        const items: DynamicPricingPlan[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            title: String(data.title || ''),
            subtitle: String(data.subtitle || ''),
            badge: String(data.badge || ''),
            featured: Boolean(data.featured),
            rateHeadline: String(data.rateHeadline || ''),
            rateSubcopy: String(data.rateSubcopy || ''),
            highlightLine: String(data.highlightLine || ''),
            features: Array.isArray(data.features) ? data.features.map(String) : [],
            bestFor: String(data.bestFor || ''),
            ctaLabel: String(data.ctaLabel || ''),
            quoteInterestValue: String(data.quoteInterestValue || ''),
            sortOrder: typeof data.sortOrder === 'number' ? data.sortOrder : 0,
          };
        });
        setRemotePlans(items);
      },
      (error) => {
        console.warn('Pricing plans listener warning:', error.message);
      }
    );
    return () => unsubscribe();
  }, []);

  // 5. Real-time Testimonials listener
  useEffect(() => {
    const q = query(collection(db, 'testimonials'), where('sortOrder', '>=', 0), orderBy('sortOrder', 'asc'));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        if (snapshot.empty) {
          setRemoteTestimonials(null);
          return;
        }
        const items: DynamicTestimonial[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            metric: String(data.metric || ''),
            quote: String(data.quote || ''),
            author: String(data.author || ''),
            role: String(data.role || ''),
            sortOrder: typeof data.sortOrder === 'number' ? data.sortOrder : 0,
          };
        });
        setRemoteTestimonials(items);
      },
      (error) => {
        console.warn('Testimonials listener warning:', error.message);
      }
    );
    return () => unsubscribe();
  }, []);

  // 6. Admin-only Real-time Submissions listener
  useEffect(() => {
    if (!authReady || !isAdmin) {
      setSubmissions([]);
      return;
    }
    const q = query(collection(db, 'submissions'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const items: SubmissionRecord[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            referenceId: d.id,
            kind: data.kind === 'application' ? 'application' : 'quote',
            region: data.region === 'us' || data.region === 'ca' ? data.region : '',
            contactName: String(data.contactName || ''),
            businessName: String(data.businessName || ''),
            dbaName: String(data.dbaName || ''),
            businessStructure: String(data.businessStructure || ''),
            businessType: String(data.businessType || ''),
            email: String(data.email || ''),
            phone: String(data.phone || ''),
            stateOrProvince: String(data.stateOrProvince || ''),
            monthlyVolume: String(data.monthlyVolume || ''),
            interest: String(data.interest || ''),
            hstGstNumber: String(data.hstGstNumber || ''),
            notes: String(data.notes || ''),
            pdfFilename: String(data.pdfFilename || ''),
            attachmentCount: typeof data.attachmentCount === 'number' ? data.attachmentCount : 0,
            attachmentNames: Array.isArray(data.attachmentNames) ? data.attachmentNames.map(String) : [],
            status: (data.status as SubmissionStatusValue) || 'new',
            adminNotes: String(data.adminNotes || ''),
            createdAtMs: tsToMs(data.createdAt),
            updatedAtMs: tsToMs(data.updatedAt),
          };
        });
        setSubmissions(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'submissions');
      }
    );
    return () => unsubscribe();
  }, [authReady, isAdmin]);

  const signInWithGoogle = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
  }, []);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
  }, []);

  const seedDefaultCatalog = useCallback(async () => {
    if (!auth.currentUser) return;
    try {
      const batch = writeBatch(db);
      const now = serverTimestamp();

      batch.set(doc(db, 'site_settings', 'main'), {
        ...DEFAULT_SITE_SETTINGS,
        updatedAt: now,
        updatedBy: auth.currentUser.uid,
      });

      for (const terminal of DEFAULT_DYNAMIC_TERMINALS) {
        batch.set(doc(db, 'terminals', terminal.id), {
          ...terminal,
          updatedAt: now,
        });
      }

      for (const plan of DEFAULT_DYNAMIC_PLANS) {
        batch.set(doc(db, 'pricing_plans', plan.id), {
          ...plan,
          updatedAt: now,
        });
      }

      for (const item of DEFAULT_DYNAMIC_TESTIMONIALS) {
        batch.set(doc(db, 'testimonials', item.id), {
          ...item,
          updatedAt: now,
        });
      }

      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'site_settings/main');
    }
  }, []);

  const saveSiteSettings = useCallback(async (settings: SiteSettings) => {
    if (!auth.currentUser) return;
    const path = 'site_settings/main';
    try {
      await setDoc(doc(db, 'site_settings', 'main'), {
        heroEyebrow: clampStr(settings.heroEyebrow, 140) || DEFAULT_SITE_SETTINGS.heroEyebrow,
        heroTitleLine1: clampStr(settings.heroTitleLine1, 80) || DEFAULT_SITE_SETTINGS.heroTitleLine1,
        heroTitleLine2: clampStr(settings.heroTitleLine2, 80) || DEFAULT_SITE_SETTINGS.heroTitleLine2,
        heroSubtitle: clampStr(settings.heroSubtitle, 400) || DEFAULT_SITE_SETTINGS.heroSubtitle,
        announcementBanner: clampStr(settings.announcementBanner, 200),
        phoneDisplay: clampStr(settings.phoneDisplay, 40) || DEFAULT_SITE_SETTINGS.phoneDisplay,
        whatsappDisplay: clampStr(settings.whatsappDisplay, 40) || DEFAULT_SITE_SETTINGS.whatsappDisplay,
        supportEmail: clampStr(settings.supportEmail, 160) || DEFAULT_SITE_SETTINGS.supportEmail,
        addressLine1: clampStr(settings.addressLine1, 120) || DEFAULT_SITE_SETTINGS.addressLine1,
        addressLine2: clampStr(settings.addressLine2, 120) || DEFAULT_SITE_SETTINGS.addressLine2,
        creditMarkupPercent: Math.min(5, Math.max(0.05, Number(settings.creditMarkupPercent) || 0.5)),
        minMonthlyVolume: Math.min(100000, Math.max(500, Math.round(Number(settings.minMonthlyVolume) || 1500))),
        updatedAt: serverTimestamp(),
        updatedBy: auth.currentUser.uid,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }, []);

  const saveTerminal = useCallback(async (terminal: DynamicTerminal) => {
    const safeId = toSafeDocId(terminal.id || terminal.name);
    const path = `terminals/${safeId}`;
    const cleanedSpecs = terminal.specs
      .map((s) => clampStr(s, 240))
      .filter(Boolean)
      .slice(0, 12);
    if (cleanedSpecs.length === 0) {
      cleanedSpecs.push('Pre-programmed by PayZen with EMV chip & NFC tap-to-pay');
    }

    try {
      await setDoc(doc(db, 'terminals', safeId), {
        id: safeId,
        name: clampStr(terminal.name, 100),
        category: terminal.category,
        kicker: clampStr(terminal.kicker, 100),
        description: clampStr(terminal.description, 500),
        image: clampStr(terminal.image, 300) || '/assets/clover/clover-station-duo.png',
        imageAlt: clampStr(terminal.imageAlt || terminal.name, 240),
        specs: cleanedSpecs,
        connectivity: clampStr(terminal.connectivity, 140),
        idealFor: clampStr(terminal.idealFor, 200),
        sortOrder: Math.min(999, Math.max(0, Math.round(Number(terminal.sortOrder) || 0))),
        active: Boolean(terminal.active),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }, []);

  const deleteTerminal = useCallback(async (id: string) => {
    const path = `terminals/${id}`;
    try {
      await deleteDoc(doc(db, 'terminals', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }, []);

  const savePricingPlan = useCallback(async (plan: DynamicPricingPlan) => {
    const safeId = toSafeDocId(plan.id || plan.title);
    const path = `pricing_plans/${safeId}`;
    const cleanedFeatures = plan.features
      .map((f) => clampStr(f, 240))
      .filter(Boolean)
      .slice(0, 10);
    if (cleanedFeatures.length === 0) {
      cleanedFeatures.push('Transparent wholesale pass-through processing');
    }

    try {
      await setDoc(doc(db, 'pricing_plans', safeId), {
        id: safeId,
        title: clampStr(plan.title, 100),
        subtitle: clampStr(plan.subtitle, 160),
        badge: clampStr(plan.badge || '', 40),
        featured: Boolean(plan.featured),
        rateHeadline: clampStr(plan.rateHeadline, 60),
        rateSubcopy: clampStr(plan.rateSubcopy, 200),
        highlightLine: clampStr(plan.highlightLine, 160),
        features: cleanedFeatures,
        bestFor: clampStr(plan.bestFor, 220),
        ctaLabel: clampStr(plan.ctaLabel, 80),
        quoteInterestValue: clampStr(plan.quoteInterestValue || plan.title, 120),
        sortOrder: Math.min(999, Math.max(0, Math.round(Number(plan.sortOrder) || 0))),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }, []);

  const deletePricingPlan = useCallback(async (id: string) => {
    const path = `pricing_plans/${id}`;
    try {
      await deleteDoc(doc(db, 'pricing_plans', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }, []);

  const saveTestimonial = useCallback(async (item: DynamicTestimonial) => {
    const safeId = toSafeDocId(item.id || item.author);
    const path = `testimonials/${safeId}`;
    try {
      await setDoc(doc(db, 'testimonials', safeId), {
        id: safeId,
        metric: clampStr(item.metric, 80),
        quote: clampStr(item.quote, 600),
        author: clampStr(item.author, 100),
        role: clampStr(item.role, 160),
        sortOrder: Math.min(999, Math.max(0, Math.round(Number(item.sortOrder) || 0))),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }, []);

  const deleteTestimonial = useCallback(async (id: string) => {
    const path = `testimonials/${id}`;
    try {
      await deleteDoc(doc(db, 'testimonials', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }, []);

  const persistSubmissionToFirestore = useCallback(async (input: PersistSubmissionInput) => {
    const refId = clampStr(input.referenceId, 20);
    const path = `submissions/${refId}`;
    const safeAttachments = input.attachmentNames
      .map((n) => clampStr(n, 240))
      .filter(Boolean)
      .slice(0, 10);

    try {
      const batch = writeBatch(db);
      const now = serverTimestamp();

      batch.set(doc(db, 'submissions', refId), {
        referenceId: refId,
        kind: input.kind,
        region: input.region,
        contactName: clampStr(input.contactName, 120),
        businessName: clampStr(input.businessName, 160),
        dbaName: clampStr(input.dbaName, 160),
        businessStructure: clampStr(input.businessStructure, 100),
        businessType: clampStr(input.businessType, 100),
        email: clampStr(input.email, 160),
        phone: clampStr(input.phone, 40),
        stateOrProvince: clampStr(input.stateOrProvince, 80),
        monthlyVolume: clampStr(input.monthlyVolume, 80),
        interest: clampStr(input.interest, 140),
        hstGstNumber: clampStr(input.hstGstNumber, 60),
        notes: clampStr(input.notes, 1500),
        pdfFilename: clampStr(input.pdfFilename, 140),
        attachmentCount: Math.min(10, Math.max(0, input.attachmentCount)),
        attachmentNames: safeAttachments,
        status: 'new',
        adminNotes: '',
        createdAt: now,
        updatedAt: now,
      });

      batch.set(doc(db, 'submission_status', refId), {
        referenceId: refId,
        kind: input.kind,
        region: input.region,
        interest: clampStr(input.interest, 140),
        attachmentCount: Math.min(10, Math.max(0, input.attachmentCount)),
        status: 'new',
        statusMessage:
          input.kind === 'application'
            ? 'Application received and queued for PayZen underwriting review.'
            : 'Custom quote request received and assigned to a PayZen specialist.',
        createdAt: now,
        updatedAt: now,
      });

      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }, []);

  const lookupSubmissionStatus = useCallback(
    async (referenceId: string): Promise<SubmissionStatusPublic | null> => {
      const normalized = referenceId.trim().toUpperCase();
      if (!/^PZ-(QTE|APP)-[A-Z0-9]{6}$/.test(normalized)) {
        return null;
      }
      const path = `submission_status/${normalized}`;
      try {
        const snap = await getDoc(doc(db, 'submission_status', normalized));
        if (!snap.exists()) return null;
        const data = snap.data();
        return {
          referenceId: snap.id,
          kind: data.kind === 'application' ? 'application' : 'quote',
          region: data.region === 'us' || data.region === 'ca' ? data.region : '',
          interest: String(data.interest || ''),
          attachmentCount: typeof data.attachmentCount === 'number' ? data.attachmentCount : 0,
          status: (data.status as SubmissionStatusValue) || 'new',
          statusMessage: String(data.statusMessage || ''),
          createdAtMs: tsToMs(data.createdAt),
          updatedAtMs: tsToMs(data.updatedAt),
        };
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, path);
      }
    },
    []
  );

  const updateSubmissionWorkflow = useCallback(
    async (
      referenceId: string,
      status: SubmissionStatusValue,
      adminNotes: string,
      statusMessage: string
    ) => {
      const path = `submissions/${referenceId}`;
      try {
        const batch = writeBatch(db);
        const now = serverTimestamp();

        batch.update(doc(db, 'submissions', referenceId), {
          status,
          adminNotes: clampStr(adminNotes, 1500),
          updatedAt: now,
        });

        batch.update(doc(db, 'submission_status', referenceId), {
          status,
          statusMessage: clampStr(statusMessage, 300),
          updatedAt: now,
        });

        await batch.commit();
      } catch (error) {
        // Fallback if companion status doc wasn't created
        try {
          await updateDoc(doc(db, 'submissions', referenceId), {
            status,
            adminNotes: clampStr(adminNotes, 1500),
            updatedAt: serverTimestamp(),
          });
        } catch (innerErr) {
          handleFirestoreError(innerErr, OperationType.UPDATE, path);
        }
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    []
  );

  const deleteSubmission = useCallback(async (referenceId: string) => {
    const path = `submissions/${referenceId}`;
    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'submissions', referenceId));
      batch.delete(doc(db, 'submission_status', referenceId));
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }, []);

  const allTerminals = remoteTerminals ?? DEFAULT_DYNAMIC_TERMINALS;
  const activeTerminals = useMemo(
    () => allTerminals.filter((t) => t.active),
    [allTerminals]
  );
  const pricingPlans = remotePlans ?? DEFAULT_DYNAMIC_PLANS;
  const testimonials = remoteTestimonials ?? DEFAULT_DYNAMIC_TESTIMONIALS;
  const isCatalogSeeded = Boolean(
    hasRemoteSettings && remoteTerminals && remotePlans && remoteTestimonials
  );

  const value: PayzenStoreContextValue = {
    user,
    authReady,
    isAdmin,
    siteSettings,
    terminals: activeTerminals,
    allTerminals,
    pricingPlans,
    testimonials,
    submissions,
    isCatalogSeeded,
    signInWithGoogle,
    signOutUser,
    seedDefaultCatalog,
    saveSiteSettings,
    saveTerminal,
    deleteTerminal,
    savePricingPlan,
    deletePricingPlan,
    saveTestimonial,
    deleteTestimonial,
    persistSubmissionToFirestore,
    lookupSubmissionStatus,
    updateSubmissionWorkflow,
    deleteSubmission,
  };

  return <PayzenStoreContext.Provider value={value}>{children}</PayzenStoreContext.Provider>;
}

export function usePayzenStore(): PayzenStoreContextValue {
  const ctx = useContext(PayzenStoreContext);
  if (!ctx) {
    throw new Error('usePayzenStore must be used inside PayzenStoreProvider');
  }
  return ctx;
}
