import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Box,
  Calendar,
  Check,
  ChevronRight,
  Info,
  MapPin,
  Menu,
  Moon,
  Phone,
  Send,
  ShieldCheck,
  ShoppingBag,
  Star,
  Sun,
  X,
} from 'lucide-react';
import openbarExteriorImg from './assets/images/openbar_exterior_masho_1795693397158.jpg';
import tvunitExteriorImg from './assets/images/tvunit_exterior_masho_1795693396066.jpg';
import { AreaMeasurementGuide } from './components/AreaMeasurementGuide';
import { FloatingContactWidget } from './components/FloatingContactWidget';
import { MashoLogo } from './components/MashoLogo';
import { RatingModal } from './components/RatingModal';
import type { ArchitecturalPairingSelection } from './components/DaylightHarmonyStudio';
import {
  CATALOG_PRODUCTS,
  CATEGORY_INFO,
  CatalogProduct,
  CustomOrderRecord,
  DEFAULT_ORDER_CHECKLIST,
  KitchenLayout,
  Language,
  MATERIALS,
  MaterialId,
  ProductCategory,
  ProductReview,
  ProductStockStatus,
  UI_COPY,
  formatEtb,
  normalizeOrderRecord,
} from './data/catalogData';
import {
  CompletedWorkItem,
  deleteCustomWorkFromDb,
  loadCustomWorksFromDb,
  saveCustomWorkToDb,
} from './utils/worksStorage';
import { isSupabaseConfigured, requireSupabase, supabase } from './lib/supabase';
import {
  createOrder,
  listAllReviews,
  listApprovedReviews,
  listCustomProducts,
  listOrders,
  listProductStatuses,
  moderateReview,
  saveCatalogProduct,
  submitReview,
  updateOrder as persistOrderUpdate,
  updateProductStatus as persistProductStatus,
  type ModeratedProductReview,
} from './utils/supabaseData';
import {
  TELEGRAM_BASE_URL,
  TELEGRAM_CHANNEL_URL,
  TELEGRAM_CHANNEL_USERNAME,
  TELEGRAM_HANDLE,
  TELEGRAM_USERNAME,
  buildTelegramUrl,
  triggerTelegramSend,
} from './utils/telegram';

const AdminPortalPage = lazy(() =>
  import('./components/AdminPortalPage').then((module) => ({ default: module.AdminPortalPage }))
);
const AdminSignIn = lazy(() =>
  import('./components/AdminSignIn').then((module) => ({ default: module.AdminSignIn }))
);
const DaylightHarmonyStudio = lazy(() =>
  import('./components/DaylightHarmonyStudio').then((module) => ({
    default: module.DaylightHarmonyStudio,
  }))
);
const OrderPage = lazy(() =>
  import('./components/OrderPage').then((module) => ({ default: module.OrderPage }))
);
const Showroom3D = lazy(() =>
  import('./components/Showroom3D').then((module) => ({ default: module.Showroom3D }))
);
const UnifiedBeforeAfterShowcase = lazy(() =>
  import('./components/UnifiedBeforeAfterShowcase').then((module) => ({
    default: module.UnifiedBeforeAfterShowcase,
  }))
);
const WorksGalleryPage = lazy(() =>
  import('./components/WorksGalleryPage').then((module) => ({ default: module.WorksGalleryPage }))
);

function DeferredMount({
  children,
  fallback,
  rootMargin = '400px 0px',
}: {
  children: React.ReactNode;
  fallback: React.ReactNode;
  rootMargin?: string;
}) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [isNearViewport, setIsNearViewport] = useState(false);

  useEffect(() => {
    const node = mountRef.current;
    if (!node) return;
    if (!('IntersectionObserver' in window)) {
      setIsNearViewport(true);
      return;
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setIsNearViewport(true);
        observer.disconnect();
      }
    }, { rootMargin });
    observer.observe(node);
    return () => observer.disconnect();
  }, [rootMargin]);

  return (
    <div ref={mountRef}>
      {isNearViewport ? <Suspense fallback={fallback}>{children}</Suspense> : fallback}
    </div>
  );
}

const THEME_STORAGE_KEY = 'masho_theme_v1';
const MISSING_SUPABASE_SCHEMA_ERROR =
  'Supabase is connected, but the MASHO tables are missing. Apply the SQL migration from the Supabase SQL Editor.';

const HERO_BACKGROUNDS = [
  {
    id: 'kitchen',
    src: '/assets/catalog/hero_kitchen.jpg',
    labelEn: 'Cream & Honey Oak Kitchen',
    labelAm: 'ዘመናዊ ክሬም እና ኦክ ኪችን',
    alt: 'MASHO Furniture Kitchen Collection — warm cream handleless cabinetry with recessed oak LED niche',
  },
  {
    id: 'tv-unit',
    src: tvunitExteriorImg,
    labelEn: 'Fluted Oak Media Wall',
    labelAm: 'የተቀረጸ የኦክ የቲቪ ዩኒት',
    alt: 'MASHO Furniture Architectural TV Unit — fluted Honey Oak wall slats with 3000K warm showcase lighting',
  },
  {
    id: 'open-bar',
    src: openbarExteriorImg,
    labelEn: 'Illuminated Hosting Open Bar',
    labelAm: 'በብርሃን የደመቀ ክፍት ባር',
    alt: 'MASHO Furniture Bespoke Open Bar — recessed Honey Oak wine niches and smoked black vitrines',
  },
];

export default function App() {
  const [lang, setLang] = useState<Language>('en');
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // ignore
    }
    return 'light';
  });
  const [isScrolled, setIsScrolled] = useState(false);
  const [heroSlide, setHeroSlide] = useState(0);
  const [activeView, setActiveView] = useState<'catalog' | 'works' | 'order' | 'admin'>(() =>
    window.location.pathname.replace(/\/+$/, '') === '/admin' ? 'admin' : 'catalog'
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handlePopState = () => {
      setActiveView(window.location.pathname.replace(/\/+$/, '') === '/admin' ? 'admin' : 'catalog');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    const nextPath = activeView === 'admin' ? '/admin' : '/';
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
  }, [activeView]);

  // Collections filtering
  const [categoryFilter, setCategoryFilter] = useState<'all' | ProductCategory>('all');
  const [layoutFilter, setLayoutFilter] = useState<'all' | KitchenLayout>('all');
  const [materialFilter, setMaterialFilter] = useState<'all' | MaterialId>('all');

  // 3D Showroom state
  const [showroomCategory, setShowroomCategory] = useState<ProductCategory>('kitchen');
  const [showroomLayout, setShowroomLayout] = useState<KitchenLayout>('l-shaped');
  const [showroomMaterial, setShowroomMaterial] = useState<MaterialId>('mixed');

  // Budget Calculator state
  const [calcCategory, setCalcCategory] = useState<ProductCategory>('kitchen');
  const [calcLayout, setCalcLayout] = useState<KitchenLayout>('straight');
  const [calcMaterial, setCalcMaterial] = useState<MaterialId>('mixed');
  const [calcPairing, setCalcPairing] = useState<ArchitecturalPairingSelection | null>(null);
  const [calcMeasurementChecks, setCalcMeasurementChecks] = useState<Record<string, string>>({});
  const [calcDimensions, setCalcDimensions] = useState({
    kitchen: {
      mainRunSectionsCm: [30, 60, 120],
      sideRun1Cm: 200,
      sideRun2Cm: 200,
      upperHeightCm: 120,
      backsplashHeightCm: 60,
      baseHeightCm: 90,
    },
    closet: { widthCm: 300, heightCm: 240 },
    'tv-unit': { widthCm: 300, heightCm: 220, tvSizeIn: 55 },
    'open-bar': { widthCm: 240, heightCm: 210 },
  });
  const [calcVat, setCalcVat] = useState<boolean>(true);

  const updateFurnitureDimension = (field: 'widthCm' | 'heightCm', value: number) => {
    if (calcCategory === 'kitchen') return;
    setCalcDimensions((current) => {
      if (calcCategory === 'closet') {
        return { ...current, closet: { ...current.closet, [field]: value } };
      }
      if (calcCategory === 'tv-unit') {
        return { ...current, 'tv-unit': { ...current['tv-unit'], [field]: value } };
      }
      return { ...current, 'open-bar': { ...current['open-bar'], [field]: value } };
    });
  };

  const updateKitchenSection = (index: number, value: number) => {
    setCalcDimensions((current) => ({
      ...current,
      kitchen: {
        ...current.kitchen,
        mainRunSectionsCm: current.kitchen.mainRunSectionsCm.map((section, sectionIndex) =>
          sectionIndex === index ? value : section
        ),
      },
    }));
  };

  const updateKitchenDimension = (
    field: 'sideRun1Cm' | 'sideRun2Cm' | 'upperHeightCm' | 'backsplashHeightCm' | 'baseHeightCm',
    value: number
  ) => {
    setCalcDimensions((current) => ({
      ...current,
      kitchen: { ...current.kitchen, [field]: value },
    }));
  };

  const addKitchenSection = () => {
    setCalcDimensions((current) => ({
      ...current,
      kitchen: {
        ...current.kitchen,
        mainRunSectionsCm: [...current.kitchen.mainRunSectionsCm, 30],
      },
    }));
  };

  const removeKitchenSection = (index: number) => {
    setCalcDimensions((current) => {
      if (current.kitchen.mainRunSectionsCm.length <= 1) return current;
      return {
        ...current,
        kitchen: {
          ...current.kitchen,
          mainRunSectionsCm: current.kitchen.mainRunSectionsCm.filter(
            (_, sectionIndex) => sectionIndex !== index
          ),
        },
      };
    });
  };

  // Order Page initial selection state
  const [orderDraft, setOrderDraft] = useState<{
    category: ProductCategory;
    layout: KitchenLayout;
    material: MaterialId;
    areaM2: number;
    includeVat: boolean;
    notes: string;
  }>({
    category: 'kitchen',
    layout: 'l-shaped',
    material: 'mixed',
    areaM2: 12,
    includeVat: true,
    notes: '',
  });

  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [adminReviews, setAdminReviews] = useState<ModeratedProductReview[]>([]);
  const [ratingTarget, setRatingTarget] = useState<CatalogProduct | null>(null);

  const [orders, setOrders] = useState<CustomOrderRecord[]>([]);
  const [customProducts, setCustomProducts] = useState<CatalogProduct[]>([]);
  const [productStatuses, setProductStatuses] = useState<Record<string, ProductStockStatus>>({});
  const [customWorks, setCustomWorks] = useState<CompletedWorkItem[]>([]);
  const [adminAccess, setAdminAccess] = useState<
    'checking' | 'authorized' | 'unauthorized' | 'not-configured'
  >(isSupabaseConfigured ? 'checking' : 'not-configured');
  const [adminAuthError, setAdminAuthError] = useState<string | null>(null);
  const [isAdminSubmitting, setIsAdminSubmitting] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [isAppointmentSubmitting, setIsAppointmentSubmitting] = useState(false);
  const [appointmentError, setAppointmentError] = useState<string | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let active = true;
    void Promise.all([
      listApprovedReviews(),
      listCustomProducts(),
      listProductStatuses(),
      loadCustomWorksFromDb(),
    ])
      .then(([loadedReviews, loadedProducts, loadedStatuses, loadedWorks]) => {
        if (!active) return;
        setReviews(loadedReviews);
        setCustomProducts(loadedProducts);
        setProductStatuses(loadedStatuses);
        setCustomWorks(loadedWorks);
      })
      .catch((error: unknown) => {
        if (active) {
          setDataError(
            error instanceof Error ? error.message : 'Could not load data from Supabase.'
          );
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!supabase) {
      setAdminAccess('not-configured');
      return;
    }

    const client = supabase;
    let active = true;
    const verifyAdmin = async (userId: string) => {
      setAdminAccess('checking');
      const { data, error } = await client
        .from('admin_users')
        .select('user_id')
        .eq('user_id', userId)
        .maybeSingle();
      if (!active) return;
      if (error) {
        setAdminAuthError(
          error.code === 'PGRST205' || error.code === '42P01'
            ? MISSING_SUPABASE_SCHEMA_ERROR
            : error.message
        );
        setAdminAccess('unauthorized');
        return;
      }
      if (!data) {
        setAdminAuthError('This account is not authorized to access the admin portal.');
        setAdminAccess('unauthorized');
        setOrders([]);
        setAdminReviews([]);
        await client.auth.signOut();
        return;
      }
      setAdminAuthError(null);
      setAdminAccess('authorized');
    };

    void client.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) {
        setAdminAuthError(error.message);
        setAdminAccess('unauthorized');
      } else if (data.session) {
        void verifyAdmin(data.session.user.id);
      } else {
        setAdminAccess('unauthorized');
      }
    });

    const { data } = client.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      if (!session) {
        setAdminAccess('unauthorized');
        setOrders([]);
        setAdminReviews([]);
        return;
      }
      window.setTimeout(() => {
        if (active) void verifyAdmin(session.user.id);
      }, 0);
    });

    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (adminAccess !== 'authorized') {
      setOrders([]);
      setAdminReviews([]);
      return;
    }
    let active = true;
    void Promise.all([listOrders(), listAllReviews()])
      .then(([loadedOrders, loadedReviews]) => {
        if (!active) return;
        setOrders(loadedOrders);
        setAdminReviews(loadedReviews);
      })
      .catch((error: unknown) => {
        if (active) {
          setDataError(
            error instanceof Error ? error.message : 'Could not load admin records from Supabase.'
          );
        }
      });
    return () => {
      active = false;
    };
  }, [adminAccess]);

  // Footer Showroom Appointment Form
  const [apptName, setApptName] = useState('');
  const [apptPhone, setApptPhone] = useState('');
  const [apptCategory, setApptCategory] = useState<ProductCategory>('kitchen');
  const [apptDate, setApptDate] = useState('');
  const [apptNote, setApptNote] = useState('');
  const [apptSubmitted, setApptSubmitted] = useState(false);
  const [apptTelegramUrl, setApptTelegramUrl] = useState<string>(TELEGRAM_BASE_URL);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = lang === 'am' ? 'am' : 'en';
  }, [lang]);

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (activeView !== 'catalog') return;
    const timer = window.setInterval(() => {
      setHeroSlide((prev) => (prev + 1) % HERO_BACKGROUNDS.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [activeView]);

  const copy = UI_COPY[lang];
  const isHeaderTransparent = activeView === 'catalog' && !isScrolled;
  const allProducts = [...CATALOG_PRODUCTS, ...customProducts];

  const filteredProducts = allProducts.filter((p) => {
    const status = productStatuses[p.id] ?? p.status ?? 'active';
    if (status === 'archived') return false;
    const matchCategory = categoryFilter === 'all' || p.category === categoryFilter;
    const matchLayout =
      categoryFilter !== 'kitchen' && categoryFilter !== 'all'
        ? true
        : layoutFilter === 'all' || p.layout === layoutFilter;
    const matchMaterial = materialFilter === 'all' || p.material === materialFilter;
    return matchCategory && matchLayout && matchMaterial;
  });

  // Calculator totals
  const calcMatSpec = MATERIALS[calcMaterial];
  const calcMainRunCm = calcDimensions.kitchen.mainRunSectionsCm.reduce(
    (total, section) => total + section,
    0
  );
  const calcTotalRunCm =
    calcMainRunCm +
    (calcLayout === 'straight' ? 0 : calcDimensions.kitchen.sideRun1Cm) +
    (calcLayout === 'u-shaped' ? calcDimensions.kitchen.sideRun2Cm : 0);
  const calcFurnitureDimensions =
    calcCategory === 'kitchen' ? calcDimensions.closet : calcDimensions[calcCategory];
  const tvDiagonalCm = calcDimensions['tv-unit'].tvSizeIn * 2.54;
  const tvOpeningWidthCm = (tvDiagonalCm * 16) / Math.sqrt(16 ** 2 + 9 ** 2);
  const tvOpeningHeightCm = (tvDiagonalCm * 9) / Math.sqrt(16 ** 2 + 9 ** 2);
  const calcArea = Number(
    (
      calcCategory === 'kitchen'
        ? (calcTotalRunCm *
            (calcDimensions.kitchen.upperHeightCm + calcDimensions.kitchen.baseHeightCm)) /
          10000
        : calcCategory === 'tv-unit'
          ? Math.max(
              0,
              (calcDimensions['tv-unit'].widthCm * calcDimensions['tv-unit'].heightCm -
                tvOpeningWidthCm * tvOpeningHeightCm) /
                10000
            )
        : (calcFurnitureDimensions.widthCm * calcFurnitureDimensions.heightCm) / 10000
    ).toFixed(2)
  );
  const calcBase = calcArea * calcMatSpec.priceExclVat;
  const calcVatAmt = calcVat ? calcBase * 0.15 : 0;
  const calcTotal = calcBase + calcVatAmt;

  const calcCatInfo = CATEGORY_INFO[calcCategory];
  const toggleCalcMeasurement = (id: string, labelEn: string) => {
    setCalcMeasurementChecks((current) => {
      const next = { ...current };
      if (next[id]) {
        delete next[id];
      } else {
        next[id] = labelEn;
      }
      return next;
    });
  };
  const buildEstimatorOrderNotes = () => {
    const measurementLines =
      calcCategory === 'kitchen'
        ? [
            `Kitchen layout: ${calcLayout}`,
            `Main run sections (cm): ${calcDimensions.kitchen.mainRunSectionsCm.join(' + ')} = ${calcMainRunCm}`,
            ...(calcLayout === 'straight'
              ? []
              : [`Side run 1 (cm): ${calcDimensions.kitchen.sideRun1Cm}`]),
            ...(calcLayout === 'u-shaped'
              ? [`Side run 2 (cm): ${calcDimensions.kitchen.sideRun2Cm}`]
              : []),
            `Upper cabinet height: ${calcDimensions.kitchen.upperHeightCm} cm`,
            `Backsplash/work-area height: ${calcDimensions.kitchen.backsplashHeightCm} cm (measured, not priced)`,
            `Base cabinet height: ${calcDimensions.kitchen.baseHeightCm} cm`,
          ]
        : calcCategory === 'tv-unit'
          ? [
              `TV unit outside dimensions (cm): ${calcDimensions['tv-unit'].widthCm} W × ${calcDimensions['tv-unit'].heightCm} H`,
              `TV screen diagonal: ${calcDimensions['tv-unit'].tvSizeIn} in (opening estimate assumes 16:9)`,
            ]
          : [
              `Outside dimensions (cm): ${calcFurnitureDimensions.widthCm} W × ${calcFurnitureDimensions.heightCm} H`,
            ];
    const completedChecks = Object.entries(calcMeasurementChecks)
      .filter(([id]) => id.startsWith(`${calcCategory}:`))
      .map(([, label]) => label);

    return [
      ...(calcPairing ? ['Architectural sample-board pairing:'] : []),
      ...(calcPairing
        ? [
            `Cabinetry finish: ${calcPairing.cabinetryFinish}`,
            `Floor material: ${calcPairing.floorMaterial} (${calcPairing.floorColor})`,
            `Wall tone: ${calcPairing.wallTone} (${calcPairing.wallColor})`,
            `Lighting: ${calcPairing.lighting}`,
          ]
        : []),
      `Estimator selection: ${calcCatInfo.nameEn}${calcCategory === 'kitchen' ? ` (${calcLayout})` : ''} · ${calcMatSpec.nameEn}`,
      'Entered measurements:',
      ...measurementLines,
      `Priced furniture area: ${calcArea} m²`,
      ...(completedChecks.length
        ? [`Measurement checklist completed: ${completedChecks.join(', ')}`]
        : []),
    ].join('\n');
  };
  const telegramEstimateUrl = buildTelegramUrl(
    `Hello MASHO Furniture (${TELEGRAM_HANDLE}), I would like a custom woodwork consultation:\n` +
      `• Category: ${calcCatInfo.nameEn}${calcCategory === 'kitchen' ? ` (${calcLayout.toUpperCase()})` : ''}\n` +
      `• Material: ${calcMatSpec.nameEn} (${formatEtb(calcMatSpec.priceExclVat)} ETB/m²)\n` +
      `• Est. Area: ${calcArea} m²\n` +
      `• VAT (15%): ${calcVat ? 'Included' : 'Excluded'}\n` +
      `• Estimated Total: ${formatEtb(calcTotal)} ETB`
  );

  const navigateToSection = (sectionId: string) => {
    setMobileMenuOpen(false);
    if (activeView !== 'catalog') {
      setActiveView('catalog');
      setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const openOrderFor = (
    category: ProductCategory,
    layout: KitchenLayout,
    material: MaterialId,
    areaM2?: number,
    includeVat = true,
    notes = ''
  ) => {
    const defaultArea =
      areaM2 ??
      (category === 'kitchen'
        ? layout === 'straight'
          ? 10
          : layout === 'l-shaped'
            ? 14
            : 19
        : CATEGORY_INFO[category].defaultAreaM2);
    setOrderDraft({ category, layout, material, areaM2: defaultArea, includeVat, notes });
    setActiveView('order');
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleInspect3D = (product: CatalogProduct) => {
    setShowroomCategory(product.category);
    if (product.layout) setShowroomLayout(product.layout);
    setShowroomMaterial(product.material);
    navigateToSection('showroom-3d');
  };

  const handleAdminSignIn = async (email: string, password: string) => {
    setIsAdminSubmitting(true);
    setAdminAuthError(null);
    try {
      const client = requireSupabase();
      const { data, error } = await client.auth.signInWithPassword({ email, password });
      if (error) throw new Error(error.message);
      if (!data.user) throw new Error('Supabase did not return an authenticated user.');
      const { data: access, error: accessError } = await client
        .from('admin_users')
        .select('user_id')
        .eq('user_id', data.user.id)
        .maybeSingle();
      if (accessError) {
        throw new Error(
          accessError.code === 'PGRST205' || accessError.code === '42P01'
            ? MISSING_SUPABASE_SCHEMA_ERROR
            : accessError.message
        );
      }
      if (!access) {
        await client.auth.signOut();
        throw new Error('This account is not authorized to access the admin portal.');
      }
      setAdminAccess('authorized');
    } catch (error) {
      setAdminAuthError(error instanceof Error ? error.message : 'Admin sign-in failed.');
      setAdminAccess('unauthorized');
    } finally {
      setIsAdminSubmitting(false);
    }
  };

  const handleAdminSignOut = async () => {
    try {
      const { error } = await requireSupabase().auth.signOut();
      if (error) throw new Error(error.message);
      setAdminAccess('unauthorized');
      setOrders([]);
      setAdminReviews([]);
    } catch (error) {
      setDataError(error instanceof Error ? error.message : 'Could not sign out.');
    }
  };

  const runAdminMutation = (action: () => Promise<void>) => {
    setDataError(null);
    void action().catch((error: unknown) => {
      setDataError(error instanceof Error ? error.message : 'Could not save this change.');
    });
  };

  const handleAddReview = async (newRev: Omit<ProductReview, 'id' | 'date'>) => {
    await submitReview(newRev);
  };

  const handleModerateReview = async (
    reviewId: string,
    status: 'approved' | 'rejected'
  ) => {
    await moderateReview(reviewId, status);
    const updated = adminReviews.map((review) =>
      review.id === reviewId ? { ...review, status } : review
    );
    setAdminReviews(updated);
    setReviews(
      updated
        .filter((review) => review.status === 'approved')
        .map(({ status: _status, ...review }) => review)
    );
  };

  const handlePlaceOrder = async (order: CustomOrderRecord) => {
    const normalized = normalizeOrderRecord({
      ...order,
      assignedTeam: order.source === 'admin-manual' ? order.assignedTeam : 'Unassigned',
    });
    await createOrder(normalized);
    setOrders((prev) => [normalized, ...prev]);
  };

  const handleUpdateOrder = async (
    orderCode: string,
    patch: Partial<CustomOrderRecord>
  ) => {
    await persistOrderUpdate(orderCode, patch);
    setOrders((prev) =>
      prev.map((order) =>
        order.orderCode === orderCode
          ? normalizeOrderRecord({ ...order, ...patch })
          : order
      )
    );
  };

  const handleUpdateProductStatus = async (
    productId: string,
    status: ProductStockStatus
  ) => {
    await persistProductStatus(productId, status);
    setProductStatuses((prev) => ({ ...prev, [productId]: status }));
  };

  const handleAddProduct = async (product: CatalogProduct) => {
    const saved = await saveCatalogProduct(product);
    setCustomProducts((prev) => [saved, ...prev]);
  };

  const handleAddWork = async (
    item: Omit<CompletedWorkItem, 'coverImage' | 'galleryImages' | 'videoSrc'>,
    files: {
      coverFile?: File;
      galleryFiles?: File[];
      videoFile?: File;
    }
  ) => {
    const saved = await saveCustomWorkToDb(item, files);
    setCustomWorks((prev) => [saved, ...prev]);
  };

  const handleDeleteWork = async (id: string) => {
    await deleteCustomWorkFromDb(id);
    setCustomWorks((prev) => prev.filter((w) => w.id !== id));
  };

  const handleDeleteWorkFromAdmin = async (id: string) => {
    try {
      await handleDeleteWork(id);
    } catch (error) {
      setDataError(error instanceof Error ? error.message : 'Could not delete the completed work.');
    }
  };

  const handleAppointmentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!apptName.trim() || !apptPhone.trim()) return;

    setAppointmentError(null);
    setIsAppointmentSubmitting(true);
    const area = CATEGORY_INFO[apptCategory].defaultAreaM2;
    const total = area * MATERIALS.mixed.priceInclVat;
    const code = `MASHO-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    const dateLabel = apptDate || 'Next Available Slot';
    const noteText = apptNote.trim();

    try {
      await handlePlaceOrder({
        orderCode: code,
        createdAt: new Date().toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        }),
        customerName: apptName.trim(),
        phone: apptPhone.trim(),
        subCity: 'Bole / Addis Ababa',
        preferredDate: dateLabel,
        category: apptCategory,
        layout: 'l-shaped',
        material: 'mixed',
        areaM2: area,
        includeVat: true,
        estimatedTotalEtb: total,
        notes:
          noteText ||
          'Requested site measurement / showroom visit via footer booking form.',
        status: 'new',
        assignedTeam: 'Unassigned',
        depositPaidEtb: 0,
        checklist: { ...DEFAULT_ORDER_CHECKLIST },
        workshopNotes: '',
        source: 'footer-appointment',
      });

      const telegramMessage =
        `Hello MASHO Furniture (${TELEGRAM_HANDLE}), Book Measurement Request (${code}):\n` +
        `Name: ${apptName.trim()}\n` +
        `Phone: ${apptPhone.trim()}\n` +
        `Category: ${CATEGORY_INFO[apptCategory].nameEn}\n` +
        `Preferred Date: ${dateLabel}` +
        (noteText ? `\nMessage: ${noteText}` : '');
      const sentUrl = triggerTelegramSend(telegramMessage);
      setApptTelegramUrl(sentUrl);
      setApptSubmitted(true);
      setTimeout(() => {
        setApptName('');
        setApptPhone('');
        setApptDate('');
        setApptNote('');
      }, 300);
    } catch (error) {
      setAppointmentError(error instanceof Error ? error.message : 'Could not save your request.');
    } finally {
      setIsAppointmentSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F5F0] dark:bg-[#1B1410] text-[#181818] dark:text-[#F4EDE2] flex flex-col transition-colors duration-300">
      {/* A. Adaptive Transparent-to-Solid Navigation Bar */}
      <header
        className={`${
          activeView === 'catalog' ? 'fixed top-0 left-0 right-0' : 'sticky top-0'
        } z-40 border-b transition-colors duration-300 ${
          isHeaderTransparent
            ? 'border-white/15 bg-transparent'
            : 'border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0]/92 dark:bg-[#1B1410]/94 backdrop-blur-md'
        }`}
      >
        <div className="mx-auto max-w-[1360px] px-4 sm:px-6 h-18 flex items-center justify-between gap-4 lg:gap-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => {
              setActiveView('catalog');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center whitespace-nowrap shrink-0 cursor-pointer"
            aria-label="MASHO Furniture Home"
          >
            <MashoLogo variant={isHeaderTransparent || theme === 'dark' ? 'light' : 'dark'} />
          </button>

          {/* Zone 2: Single-line Navigation Links */}
          <nav
            className={`hidden lg:flex items-center gap-5 xl:gap-6 text-xs font-medium tracking-wide transition-colors ${
              isHeaderTransparent
                ? 'text-[#F7F5F0]/90'
                : 'text-[#66625C] dark:text-[#C5B6A2]'
            }`}
          >
            <button
              type="button"
              onClick={() => navigateToSection('collections')}
              className={`transition-colors whitespace-nowrap shrink-0 underline-offset-4 hover:underline cursor-pointer ${
                isHeaderTransparent
                  ? 'hover:text-[#E5B887]'
                  : 'hover:text-[#181818] dark:hover:text-[#F4EDE2]'
              }`}
            >
              {copy.nav.collections}
            </button>
            <button
              type="button"
              onClick={() => navigateToSection('showroom-3d')}
              className={`transition-colors whitespace-nowrap shrink-0 underline-offset-4 hover:underline cursor-pointer ${
                isHeaderTransparent
                  ? 'hover:text-[#E5B887]'
                  : 'hover:text-[#181818] dark:hover:text-[#F4EDE2]'
              }`}
            >
              {copy.nav.showroom3d}
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveView('works');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`transition-colors whitespace-nowrap shrink-0 underline-offset-4 hover:underline cursor-pointer ${
                activeView === 'works'
                  ? 'text-[#181818] dark:text-[#F4EDE2] underline font-semibold'
                  : isHeaderTransparent
                    ? 'hover:text-[#E5B887]'
                    : 'hover:text-[#181818] dark:hover:text-[#F4EDE2]'
              }`}
            >
              {copy.nav.works}
            </button>
            <button
              type="button"
              onClick={() => navigateToSection('materials')}
              className={`transition-colors whitespace-nowrap shrink-0 underline-offset-4 hover:underline cursor-pointer ${
                isHeaderTransparent
                  ? 'hover:text-[#E5B887]'
                  : 'hover:text-[#181818] dark:hover:text-[#F4EDE2]'
              }`}
            >
              {copy.nav.materials}
            </button>
            <button
              type="button"
              onClick={() => navigateToSection('estimator')}
              className={`transition-colors whitespace-nowrap shrink-0 underline-offset-4 hover:underline cursor-pointer ${
                isHeaderTransparent
                  ? 'hover:text-[#E5B887]'
                  : 'hover:text-[#181818] dark:hover:text-[#F4EDE2]'
              }`}
            >
              {copy.nav.estimator}
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveView('order');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`transition-colors whitespace-nowrap shrink-0 underline-offset-4 hover:underline cursor-pointer ${
                activeView === 'order'
                  ? 'text-[#181818] dark:text-[#F4EDE2] underline font-semibold'
                  : isHeaderTransparent
                    ? 'hover:text-[#E5B887]'
                    : 'hover:text-[#181818] dark:hover:text-[#F4EDE2]'
              }`}
            >
              {copy.nav.order}
            </button>
          </nav>

          {/* Zone 3: Language Toggle + Theme Toggle + Primary Action */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div
              className={`flex items-center border p-0.5 text-[11px] font-medium transition-colors ${
                isHeaderTransparent
                  ? 'border-white/25 bg-black/25'
                  : 'border-[#E2DDD5] dark:border-[#3E3026] bg-[#EFECE6] dark:bg-[#241C16]'
              }`}
              role="group"
              aria-label="Language switch"
            >
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2 py-1 transition-colors whitespace-nowrap cursor-pointer ${
                  lang === 'en'
                    ? isHeaderTransparent
                      ? 'bg-[#F7F5F0] text-[#181818]'
                      : 'bg-[#181818] text-[#F7F5F0] dark:bg-[#C49A6C] dark:text-[#1B1410]'
                    : isHeaderTransparent
                      ? 'text-[#F7F5F0]/80 hover:text-[#F7F5F0]'
                      : 'text-[#66625C] dark:text-[#C5B6A2] hover:text-[#181818] dark:hover:text-[#F4EDE2]'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang('am')}
                className={`px-2 py-1 transition-colors whitespace-nowrap cursor-pointer ${
                  lang === 'am'
                    ? isHeaderTransparent
                      ? 'bg-[#F7F5F0] text-[#181818]'
                      : 'bg-[#181818] text-[#F7F5F0] dark:bg-[#C49A6C] dark:text-[#1B1410]'
                    : isHeaderTransparent
                      ? 'text-[#F7F5F0]/80 hover:text-[#F7F5F0]'
                      : 'text-[#66625C] dark:text-[#C5B6A2] hover:text-[#181818] dark:hover:text-[#F4EDE2]'
                }`}
              >
                አማ
              </button>
            </div>

            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
              className={`inline-flex items-center justify-center w-8 h-8 border transition-colors shrink-0 cursor-pointer ${
                isHeaderTransparent
                  ? 'border-white/25 bg-black/25 text-[#F7F5F0] hover:border-[#C49A6C] hover:text-[#E5B887]'
                  : 'border-[#E2DDD5] dark:border-[#3E3026] bg-[#EFECE6] dark:bg-[#241C16] text-[#181818] dark:text-[#F4EDE2] hover:border-[#C49A6C]'
              }`}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to brown dark mode'}
              title={theme === 'dark' ? 'Light Cream Mode' : 'Espresso Brown Dark Mode'}
            >
              {theme === 'dark' ? (
                <Sun className="w-3.5 h-3.5 text-[#C49A6C]" />
              ) : (
                <Moon className="w-3.5 h-3.5" />
              )}
            </button>

            <button
              type="button"
              onClick={() => navigateToSection('showroom')}
              className={`hidden sm:inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium tracking-wide transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isHeaderTransparent
                  ? 'bg-[#F7F5F0] text-[#181818] hover:bg-[#C49A6C]'
                  : 'bg-[#181818] dark:bg-[#C49A6C] text-[#F7F5F0] dark:text-[#1B1410] hover:bg-[#C49A6C] hover:text-[#181818] dark:hover:bg-[#F4EDE2]'
              }`}
            >
              {copy.nav.bookMeasurement}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className={`lg:hidden p-2 border transition-colors cursor-pointer ${
                isHeaderTransparent
                  ? 'border-white/25 bg-black/25 text-[#F7F5F0]'
                  : 'border-[#E2DDD5] dark:border-[#3E3026] text-[#181818] dark:text-[#F4EDE2]'
              }`}
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div
            className={`lg:hidden border-t px-6 py-4 space-y-3 text-sm ${
              isHeaderTransparent
                ? 'border-white/15 bg-[#1B1410]/96 text-[#F4EDE2]'
                : 'border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#1B1410] text-[#181818] dark:text-[#F4EDE2]'
            }`}
          >
            <button
              type="button"
              onClick={() => navigateToSection('collections')}
              className={`block w-full text-left py-2 border-b ${
                isHeaderTransparent ? 'border-white/15' : 'border-[#E2DDD5] dark:border-[#3E3026]'
              }`}
            >
              {copy.nav.collections}
            </button>
            <button
              type="button"
              onClick={() => navigateToSection('showroom-3d')}
              className={`block w-full text-left py-2 border-b ${
                isHeaderTransparent ? 'border-white/15' : 'border-[#E2DDD5] dark:border-[#3E3026]'
              }`}
            >
              {copy.nav.showroom3d}
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveView('works');
                setMobileMenuOpen(false);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`block w-full text-left py-2 font-medium border-b ${
                isHeaderTransparent ? 'border-white/15' : 'border-[#E2DDD5] dark:border-[#3E3026]'
              }`}
            >
              {copy.nav.works}
            </button>
            <button
              type="button"
              onClick={() => navigateToSection('materials')}
              className={`block w-full text-left py-2 border-b ${
                isHeaderTransparent ? 'border-white/15' : 'border-[#E2DDD5] dark:border-[#3E3026]'
              }`}
            >
              {copy.nav.materials}
            </button>
            <button
              type="button"
              onClick={() => navigateToSection('estimator')}
              className={`block w-full text-left py-2 border-b ${
                isHeaderTransparent ? 'border-white/15' : 'border-[#E2DDD5] dark:border-[#3E3026]'
              }`}
            >
              {copy.nav.estimator}
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveView('order');
                setMobileMenuOpen(false);
              }}
              className={`block w-full text-left py-2 font-semibold border-b ${
                isHeaderTransparent ? 'border-white/15' : 'border-[#E2DDD5] dark:border-[#3E3026]'
              }`}
            >
              {copy.nav.order}
            </button>
            <button
              type="button"
              onClick={() => navigateToSection('showroom')}
              className="mt-2 w-full bg-[#181818] dark:bg-[#C49A6C] py-3 text-xs font-medium text-[#F7F5F0] dark:text-[#1B1410]"
            >
              {copy.nav.bookMeasurement}
            </button>
          </div>
        )}
      </header>

      {dataError && (
        <div
          role="alert"
          className="mx-auto mt-4 flex w-full max-w-[1360px] items-start justify-between gap-4 border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900"
        >
          <span>{dataError}</span>
          <button type="button" onClick={() => setDataError(null)} aria-label="Dismiss error">
            ×
          </button>
        </div>
      )}

      {activeView === 'admin' ? (
        <main className="flex-1">
          <Suspense
            fallback={
              <div className="min-h-[70vh] py-20 text-center text-sm text-[#66625C] dark:text-[#C5B6A2]">
                Loading admin workspace…
              </div>
            }
          >
            {adminAccess === 'checking' && isSupabaseConfigured ? (
              <div className="py-20 text-center text-sm text-[#66625C] dark:text-[#C5B6A2]">
                Checking admin access…
              </div>
            ) : adminAccess === 'authorized' ? (
              <AdminPortalPage
                lang={lang}
                orders={orders}
                products={allProducts}
                productStatuses={productStatuses}
                customWorks={customWorks}
                reviews={adminReviews}
                onUpdateOrder={(orderCode, patch) =>
                  runAdminMutation(() => handleUpdateOrder(orderCode, patch))
                }
                onAddOrder={(order) => runAdminMutation(() => handlePlaceOrder(order))}
                onUpdateProductStatus={(productId, status) =>
                  runAdminMutation(() => handleUpdateProductStatus(productId, status))
                }
                onAddProduct={(product) => runAdminMutation(() => handleAddProduct(product))}
                onAddWork={handleAddWork}
                onDeleteWork={handleDeleteWorkFromAdmin}
                onModerateReview={(reviewId, status) =>
                  runAdminMutation(() => handleModerateReview(reviewId, status))
                }
                onSignOut={() => void handleAdminSignOut()}
                onInspectProduct3D={handleInspect3D}
                onOrderProduct={(p) =>
                  openOrderFor(p.category, p.layout || 'straight', p.material, p.recommendedAreaM2)
                }
                onBackToCatalog={() => setActiveView('catalog')}
              />
            ) : (
              <AdminSignIn
                configured={isSupabaseConfigured}
                submitting={isAdminSubmitting}
                error={adminAuthError}
                onSignIn={handleAdminSignIn}
                onBackToCatalog={() => setActiveView('catalog')}
              />
            )}
          </Suspense>
        </main>
      ) : activeView === 'order' ? (
        <main className="flex-1">
          <Suspense fallback={<div className="min-h-[82vh] bg-[#F7F5F0] dark:bg-[#1B1410]" />}>
            <OrderPage
              lang={lang}
              initialCategory={orderDraft.category}
              initialLayout={orderDraft.layout}
              initialMaterial={orderDraft.material}
              initialAreaM2={orderDraft.areaM2}
              initialIncludeVat={orderDraft.includeVat}
              initialNotes={orderDraft.notes}
              orders={orders}
              onSubmitOrder={handlePlaceOrder}
              onBackToCatalog={() => setActiveView('catalog')}
            />
          </Suspense>
        </main>
      ) : activeView === 'works' ? (
        <main className="flex-1">
          <Suspense fallback={<div className="min-h-[82vh] bg-[#F7F5F0] dark:bg-[#1B1410]" />}>
            <WorksGalleryPage
              lang={lang}
              customWorks={customWorks}
              onOrderSimilar={(cat, layout, mat, area) => openOrderFor(cat, layout, mat, area)}
              onBackToCatalog={() => setActiveView('catalog')}
            />
          </Suspense>
        </main>
      ) : (
        <main className="flex-1">
          {/* B. Full-Bleed Architectural Hero Section (Transparent Header Overlays Top) */}
          <section className="relative border-b border-[#E2DDD5] dark:border-[#3E3026] bg-[#181512]">
            <div className="relative min-h-[84vh] lg:min-h-[92vh] flex items-end lg:items-center overflow-hidden">
              {HERO_BACKGROUNDS.map((bg, idx) => (
                <img
                  key={bg.id}
                  src={bg.src}
                  alt={bg.alt}
                  referrerPolicy="no-referrer"
                  loading={idx === 0 ? 'eager' : 'lazy'}
                  fetchPriority={idx === 0 ? 'high' : 'auto'}
                  decoding="async"
                  className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-1000 ease-in-out ${
                    heroSlide === idx ? 'opacity-100' : 'opacity-0 pointer-events-none'
                  }`}
                />
              ))}
              {/* Atmospheric Scrims for Crisp Contrast across Hero Copy & Transparent Top Navbar */}
              <div className="pointer-events-none absolute inset-x-0 top-0 h-44 bg-gradient-to-b from-[#14110E]/75 via-[#14110E]/35 to-transparent" />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#14110E]/85 via-[#14110E]/55 to-[#14110E]/20" />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#14110E]/80 via-transparent to-transparent" />

              <div className="relative z-10 mx-auto w-full max-w-[1360px] px-6 sm:px-10 lg:px-12 pt-28 pb-14 lg:pt-36 lg:pb-20">
                <div className="max-w-2xl">
                  <div className="text-xs font-mono uppercase tracking-[0.2em] text-[#E5B887]">
                    {copy.hero.eyebrow}
                  </div>
                  <h1 className="mt-4 font-serif text-4xl sm:text-6xl xl:text-7xl font-medium tracking-tight leading-[1.03] text-[#F7F5F0]">
                    {copy.hero.headline}
                  </h1>
                  <p className="hidden sm:block mt-5 max-w-xl text-base sm:text-lg text-[#EFECE6]/90 leading-relaxed">
                    {copy.hero.subheadline}
                  </p>

                  {/* Primary Dual CTAs */}
                  <div className="mt-6 sm:mt-8 flex flex-wrap items-center gap-3.5">
                    <button
                      type="button"
                      onClick={() => navigateToSection('collections')}
                      className="inline-flex items-center gap-2 bg-[#F7F5F0] px-6 py-3.5 text-xs font-medium tracking-wide text-[#181818] hover:bg-[#C49A6C] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <span>{copy.hero.ctaExplore}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateToSection('estimator')}
                      className="inline-flex items-center gap-2 border border-[#F7F5F0]/75 bg-black/20 px-6 py-3.5 text-xs font-medium tracking-wide text-[#F7F5F0] hover:bg-[#F7F5F0] hover:text-[#181818] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <span>{copy.hero.ctaEstimate}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateToSection('showroom-3d')}
                      className="inline-flex items-center gap-2 px-3 py-3.5 text-xs font-medium text-[#EFECE6] hover:text-[#E5B887] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Box className="w-4 h-4 text-[#E5B887]" />
                      <span className="underline underline-offset-4">{copy.hero.cta3d}</span>
                    </button>
                  </div>
                </div>

                <div className="hidden sm:flex mt-10 sm:mt-14 pt-4 sm:pt-5 border-t border-white/20 flex-wrap items-center justify-between gap-4 text-xs text-[#EFECE6]/85">
                  <div className="flex items-center gap-3">
                    <span>{copy.hero.caption}</span>
                    <span className="text-[#C49A6C]">·</span>
                    <span className="font-mono text-[#E5B887]">
                      {lang === 'en'
                        ? HERO_BACKGROUNDS[heroSlide].labelEn
                        : HERO_BACKGROUNDS[heroSlide].labelAm}
                    </span>
                  </div>
                  <span className="font-mono text-[#F7F5F0]">
                    {lang === 'en' ? 'From 22,000 Birr / m²' : 'ከ 22,000 ብር / ካ.ሜ'}
                  </span>
                </div>
              </div>
            </div>

            {/* Full-width Craftsmanship Philosophy Strip directly below Hero Split (Desktop/Tablet) */}
            <div className="hidden sm:block border-t border-[#E2DDD5] dark:border-[#3E3026] bg-[#EFECE6]/60 dark:bg-[#241C16] transition-colors">
              <div className="mx-auto max-w-[1360px] grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#E2DDD5] dark:divide-[#3E3026]">
                {copy.philosophy.pillars.map((pillar) => (
                  <div key={pillar.index} className="px-6 sm:px-8 py-4 sm:py-6">
                    <div className="flex items-baseline gap-2">
                      <span className="font-mono text-xs text-[#C49A6C]">{pillar.index}</span>
                      <h2 className="font-serif text-lg sm:text-xl font-medium text-[#181818] dark:text-[#F4EDE2]">
                        {pillar.title}
                      </h2>
                    </div>
                    <p className="mt-1.5 text-xs text-[#66625C] dark:text-[#C5B6A2] leading-relaxed">
                      {pillar.subtitle}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* What Can You Find at MASHO Furniture? (4 Architectural Categories) */}
          <section className="py-14 lg:py-18 border-b border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#1B1410] transition-colors">
            <div className="mx-auto max-w-[1360px] px-6">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
                <div>
                  <div className="text-xs font-mono uppercase tracking-[0.18em] text-[#C49A6C]">
                    {copy.offerings.eyebrow}
                  </div>
                  <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-medium tracking-tight text-[#181818] dark:text-[#F4EDE2]">
                    {copy.offerings.title}
                  </h2>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {(['kitchen', 'closet', 'tv-unit', 'open-bar'] as ProductCategory[]).map((cat) => {
                  const info = CATEGORY_INFO[cat];
                  return (
                    <article
                      key={cat}
                      className="flex flex-col border border-[#E2DDD5] dark:border-[#3E3026] bg-[#EFECE6]/45 dark:bg-[#241C16]/75 hover:border-[#181818] dark:hover:border-[#C49A6C] transition-colors"
                    >
                      <div className="aspect-[16/10] overflow-hidden bg-[#D6D0C5] dark:bg-[#140E0B]">
                        <img
                          src={info.heroImage}
                          alt={info.nameEn}
                          referrerPolicy="no-referrer"
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="flex flex-1 flex-col justify-between p-5">
                        <div>
                          <div className="font-mono text-xs text-[#C49A6C]">{info.index}</div>
                          <h3 className="mt-1 font-serif text-xl font-medium text-[#181818] dark:text-[#F4EDE2]">
                            {lang === 'en' ? info.nameEn : info.nameAm}
                          </h3>
                          <p className="hidden sm:block mt-2 text-xs text-[#66625C] dark:text-[#C5B6A2] leading-relaxed">
                            {lang === 'en' ? info.taglineEn : info.taglineAm}
                          </p>
                        </div>

                        <div className="mt-5 pt-3 border-t border-[#E2DDD5] dark:border-[#3E3026] flex items-center justify-between gap-2 text-xs font-medium">
                          <button
                            type="button"
                            onClick={() => {
                              setCategoryFilter(cat);
                              setMaterialFilter('all');
                              if (cat === 'kitchen') setLayoutFilter('all');
                              navigateToSection('collections');
                            }}
                            className="text-[#181818] dark:text-[#F4EDE2] hover:text-[#C49A6C] underline underline-offset-4 cursor-pointer"
                          >
                            {lang === 'en' ? 'Before & After' : 'በፊት እና በኋላ'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setShowroomCategory(cat);
                              navigateToSection('showroom-3d');
                            }}
                            className="inline-flex items-center gap-1 text-[#66625C] dark:text-[#C5B6A2] hover:text-[#181818] dark:hover:text-[#F4EDE2] cursor-pointer"
                          >
                            <Box className="w-3.5 h-3.5 text-[#C49A6C]" />
                            {lang === 'en' ? '2D / 3D' : '2D / 3D'}
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </section>

          {/* C. Interactive Collections Showcase (All 4 Categories inside Single Multi-Image Before/After Card) */}
          <section id="collections" className="py-14 lg:py-24 border-b border-[#E2DDD5] dark:border-[#3E3026]">
            <div className="mx-auto max-w-[1360px] px-6">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[#E2DDD5] dark:border-[#3E3026]">
                <div className="max-w-2xl">
                  <div className="text-xs font-mono uppercase tracking-[0.18em] text-[#C49A6C]">
                    {copy.collections.eyebrow}
                  </div>
                  <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-medium tracking-tight text-[#181818] dark:text-[#F4EDE2]">
                    {copy.collections.title}
                  </h2>
                  <p className="hidden sm:block mt-3 text-sm sm:text-base text-[#66625C] dark:text-[#C5B6A2] leading-relaxed">
                    {copy.collections.subtitle}
                  </p>
                </div>
                <div className="hidden sm:block text-xs text-[#66625C] dark:text-[#C5B6A2] max-w-xs">
                  {copy.collections.visualizationCaption}
                </div>
              </div>

              {/* Primary Category Filter Tabs */}
              <div className="mt-8 flex flex-col gap-3">
                <div
                  className="inline-flex flex-wrap items-center gap-1 bg-[#EFECE6] dark:bg-[#241C16] p-1 border border-[#E2DDD5] dark:border-[#3E3026] self-start"
                  role="tablist"
                  aria-label="Filter by product category"
                >
                  {(
                    [
                      { id: 'all', label: copy.collections.allCategories },
                      {
                        id: 'kitchen',
                        label: lang === 'en' ? CATEGORY_INFO.kitchen.nameEn : CATEGORY_INFO.kitchen.nameAm,
                      },
                      {
                        id: 'closet',
                        label: lang === 'en' ? CATEGORY_INFO.closet.nameEn : CATEGORY_INFO.closet.nameAm,
                      },
                      {
                        id: 'tv-unit',
                        label: lang === 'en' ? CATEGORY_INFO['tv-unit'].nameEn : CATEGORY_INFO['tv-unit'].nameAm,
                      },
                      {
                        id: 'open-bar',
                        label: lang === 'en' ? CATEGORY_INFO['open-bar'].nameEn : CATEGORY_INFO['open-bar'].nameAm,
                      },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setCategoryFilter(tab.id);
                        if (tab.id !== 'kitchen' && tab.id !== 'all') {
                          setMaterialFilter('all');
                        }
                      }}
                      className={`px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        categoryFilter === tab.id
                          ? 'bg-[#181818] text-[#F7F5F0] dark:bg-[#C49A6C] dark:text-[#1B1410]'
                          : 'text-[#66625C] dark:text-[#C5B6A2] hover:text-[#181818] dark:hover:text-[#F4EDE2]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* Kitchen Sub-Filters (Shown when viewing All or Kitchens) */}
                {(categoryFilter === 'all' || categoryFilter === 'kitchen') && (
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div
                      className="inline-flex flex-wrap items-center gap-1 bg-[#EFECE6] dark:bg-[#241C16] p-1 border border-[#E2DDD5] dark:border-[#3E3026]"
                      role="tablist"
                      aria-label="Filter by kitchen layout"
                    >
                      {(
                        [
                          { id: 'all', label: copy.collections.allLayouts },
                          { id: 'straight', label: copy.collections.straight },
                          { id: 'l-shaped', label: copy.collections.lShaped },
                          { id: 'u-shaped', label: copy.collections.uShaped },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => {
                            setCategoryFilter('kitchen');
                            setLayoutFilter(tab.id);
                          }}
                          className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            layoutFilter === tab.id
                              ? 'bg-[#181818] text-[#F7F5F0] dark:bg-[#C49A6C] dark:text-[#1B1410]'
                              : 'text-[#66625C] dark:text-[#C5B6A2] hover:text-[#181818] dark:hover:text-[#F4EDE2]'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    <div
                      className="inline-flex flex-wrap items-center gap-1 bg-[#EFECE6] dark:bg-[#241C16] p-1 border border-[#E2DDD5] dark:border-[#3E3026]"
                      role="tablist"
                      aria-label="Filter by surface material"
                    >
                      <button
                        type="button"
                        onClick={() => setMaterialFilter('all')}
                        className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          materialFilter === 'all'
                            ? 'bg-[#F7F5F0] text-[#181818] dark:bg-[#C49A6C] dark:text-[#1B1410] shadow-xs'
                            : 'text-[#66625C] dark:text-[#C5B6A2] hover:text-[#181818] dark:hover:text-[#F4EDE2]'
                        }`}
                      >
                        {copy.collections.allMaterials}
                      </button>
                      <button
                        type="button"
                        onClick={() => setMaterialFilter('mixed')}
                        className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          materialFilter === 'mixed'
                            ? 'bg-[#F7F5F0] text-[#181818] dark:bg-[#C49A6C] dark:text-[#1B1410] shadow-xs'
                            : 'text-[#66625C] dark:text-[#C5B6A2] hover:text-[#181818] dark:hover:text-[#F4EDE2]'
                        }`}
                      >
                        Mixed (25,000 ETB/m²)
                      </button>
                      <button
                        type="button"
                        onClick={() => setMaterialFilter('uv-gloss')}
                        className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          materialFilter === 'uv-gloss'
                            ? 'bg-[#F7F5F0] text-[#181818] dark:bg-[#C49A6C] dark:text-[#1B1410] shadow-xs'
                            : 'text-[#66625C] dark:text-[#C5B6A2] hover:text-[#181818] dark:hover:text-[#F4EDE2]'
                        }`}
                      >
                        UV Gloss (22,000 ETB/m²)
                      </button>
                      <button
                        type="button"
                        onClick={() => setMaterialFilter('matt-uv')}
                        className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          materialFilter === 'matt-uv'
                            ? 'bg-[#F7F5F0] text-[#181818] dark:bg-[#C49A6C] dark:text-[#1B1410] shadow-xs'
                            : 'text-[#66625C] dark:text-[#C5B6A2] hover:text-[#181818] dark:hover:text-[#F4EDE2]'
                        }`}
                      >
                        Matt UV (25,500 ETB/m²)
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Unified Multi-Image Before / After Showcase Card */}
              <div className="mt-8">
                <DeferredMount
                  rootMargin="350px 0px"
                  fallback={<div className="min-h-[360px] sm:min-h-[500px]" aria-hidden="true" />}
                >
                  <UnifiedBeforeAfterShowcase
                    products={filteredProducts}
                    lang={lang}
                    reviews={reviews}
                    onInspect3D={handleInspect3D}
                    onOrderProduct={(p) =>
                      openOrderFor(p.category, p.layout || 'straight', p.material, p.recommendedAreaM2)
                    }
                    onOpenRating={(p) => setRatingTarget(p)}
                  />
                </DeferredMount>
              </div>
            </div>
          </section>

          {/* Three.js 2D & 3D Interactive Showroom (All 4 Categories) */}
          <section id="showroom-3d" className="py-14 lg:py-24 border-b border-[#E2DDD5] dark:border-[#3E3026] bg-[#EFECE6]/45 dark:bg-[#16100C] transition-colors">
            <div className="mx-auto max-w-[1360px] px-6">
              <div className="max-w-2xl mb-6 sm:mb-8">
                <div className="text-xs font-mono uppercase tracking-[0.18em] text-[#C49A6C]">
                  {copy.showroom3d.eyebrow}
                </div>
                <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-medium tracking-tight text-[#181818] dark:text-[#F4EDE2]">
                  {copy.showroom3d.title}
                </h2>
                <p className="hidden sm:block mt-3 text-sm sm:text-base text-[#66625C] dark:text-[#C5B6A2] leading-relaxed">
                  {copy.showroom3d.subtitle}
                </p>
              </div>

              <DeferredMount
                fallback={
                  <div className="flex h-[500px] items-center justify-center border border-[#E2DDD5] bg-[#EFECE6] text-xs text-[#66625C] dark:border-[#3E3026] dark:bg-[#221914] dark:text-[#C5B6A2] sm:h-[640px] lg:h-[700px]">
                    Loading interactive showroom…
                  </div>
                }
              >
                <Showroom3D
                  category={showroomCategory}
                  layout={showroomLayout}
                  material={showroomMaterial}
                  lang={lang}
                  theme={theme}
                  onCategoryChange={setShowroomCategory}
                  onLayoutChange={setShowroomLayout}
                  onMaterialChange={setShowroomMaterial}
                  onOrderFrom3D={(cat, l, m) => openOrderFor(cat, l, m)}
                />
              </DeferredMount>
            </div>
          </section>

          {/* Signature Feature: Addis Daylight-to-Night 3000K Mood & Surface Harmony Studio */}
          <DeferredMount
            fallback={<div className="min-h-[640px] border-b border-[#E2DDD5] bg-[#F7F5F0] dark:border-[#3E3026] dark:bg-[#1B1410]" />}
          >
            <DaylightHarmonyStudio
              lang={lang}
              onOrderPairing={(cat, mat, pairing) => {
                setCalcCategory(cat);
                setCalcMaterial(mat);
                setCalcPairing(pairing);
                navigateToSection('estimator');
              }}
              onOpenWorks={() => {
                setActiveView('works');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          </DeferredMount>

          {/* D. Transparent Materials & Pricing Comparison */}
          <section id="materials" className="py-14 lg:py-24 border-b border-[#E2DDD5] dark:border-[#3E3026]">
            <div className="mx-auto max-w-[1360px] px-6">
              <div className="max-w-2xl">
                <div className="text-xs font-mono uppercase tracking-[0.18em] text-[#C49A6C]">
                  {copy.pricing.eyebrow}
                </div>
                <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-medium tracking-tight text-[#181818] dark:text-[#F4EDE2]">
                  {copy.pricing.title}
                </h2>
                <p className="hidden sm:block mt-3 text-sm sm:text-base text-[#66625C] dark:text-[#C5B6A2] leading-relaxed">
                  {copy.pricing.subtitle}
                </p>
              </div>

              {/* 3-Column Material Cards */}
              <div className="mt-8 sm:mt-10 grid grid-cols-1 lg:grid-cols-3 gap-6">
                {(['uv-gloss', 'mixed', 'matt-uv'] as MaterialId[]).map((matKey) => {
                  const mat = MATERIALS[matKey];
                  const isPopular = matKey === 'mixed';
                  return (
                    <div
                      key={mat.id}
                      className={`flex flex-col border transition-colors ${
                        isPopular
                          ? 'border-[#181818] dark:border-[#C49A6C] bg-[#EFECE6]/70 dark:bg-[#2A201A]'
                          : 'border-[#E2DDD5] dark:border-[#3E3026] bg-[#EFECE6]/35 dark:bg-[#241C16]/75'
                      }`}
                    >
                      <div className="relative aspect-[4/3] overflow-hidden bg-[#2B241D]">
                        <img
                          src={mat.image}
                          alt={mat.nameEn}
                          referrerPolicy="no-referrer"
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover"
                        />
                      </div>

                      <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                        <div>
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="text-[#66625C] dark:text-[#C5B6A2] uppercase tracking-wider font-mono">
                              {lang === 'en' ? mat.subtitleEn : mat.subtitleAm}
                            </span>
                            {isPopular && (
                              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#C49A6C]">
                                {lang === 'en' ? mat.finishBadgeEn : mat.finishBadgeAm}
                              </span>
                            )}
                          </div>

                          <h3 className="mt-2 font-serif text-2xl font-medium text-[#181818] dark:text-[#F4EDE2]">
                            {mat.nameEn}{' '}
                            <span className="hidden sm:block text-sm font-sans font-normal text-[#66625C] dark:text-[#C5B6A2]">
                              {mat.nameAm}
                            </span>
                          </h3>

                          <ul className="hidden sm:block mt-4 space-y-2 border-t border-[#E2DDD5] dark:border-[#3E3026] pt-4 text-xs text-[#181818] dark:text-[#F4EDE2]">
                            {(lang === 'en' ? mat.highlightsEn : mat.highlightsAm).map((h, i) => (
                              <li key={i} className="flex items-start gap-2">
                                <Check className="w-3.5 h-3.5 text-[#C49A6C] shrink-0 mt-0.5" />
                                <span>{h}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="mt-5 sm:mt-6 pt-4 sm:pt-5 border-t border-[#E2DDD5] dark:border-[#3E3026]">
                          <div className="font-mono text-2xl font-semibold tabular-nums text-[#181818] dark:text-[#F4EDE2]">
                            {formatEtb(mat.priceExclVat)}{' '}
                            <span className="text-xs font-sans font-normal text-[#66625C] dark:text-[#C5B6A2]">
                              Birr / m² (Excl. VAT)
                            </span>
                          </div>
                          <div className="mt-1 font-mono text-xs tabular-nums text-[#66625C] dark:text-[#C5B6A2]">
                            {formatEtb(mat.priceInclVat)} Birr / m² (Incl. 15% VAT)
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setCalcMaterial(mat.id);
                              navigateToSection('estimator');
                            }}
                            className="mt-4 w-full border border-[#181818] dark:border-[#C49A6C] py-2.5 text-xs font-medium text-[#181818] dark:text-[#F4EDE2] hover:bg-[#181818] hover:text-[#F7F5F0] dark:hover:bg-[#C49A6C] dark:hover:text-[#1B1410] transition-colors cursor-pointer"
                          >
                            {lang === 'en' ? 'Estimate with this material' : 'በዚህ ማቴሪያል ዋጋ ያስሉ'}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Structured Architectural Comparison Table (Desktop & Tablet) */}
              <div className="hidden md:block mt-10 overflow-x-auto border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#241C16]">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[#E2DDD5] dark:border-[#3E3026] bg-[#EFECE6]/70 dark:bg-[#1E1712] text-xs uppercase tracking-wider text-[#66625C] dark:text-[#C5B6A2]">
                      <th className="py-3.5 px-5 font-medium">{copy.pricing.tableHeaders.material}</th>
                      <th className="py-3.5 px-5 font-medium">{copy.pricing.tableHeaders.finish}</th>
                      <th className="py-3.5 px-5 font-medium">{copy.pricing.tableHeaders.exclVat}</th>
                      <th className="py-3.5 px-5 font-medium">{copy.pricing.tableHeaders.inclVat}</th>
                      <th className="py-3.5 px-5 font-medium">{copy.pricing.tableHeaders.bestFor}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2DDD5] dark:divide-[#3E3026]">
                    {(['uv-gloss', 'mixed', 'matt-uv'] as MaterialId[]).map((k) => {
                      const m = MATERIALS[k];
                      return (
                        <tr key={k} className="hover:bg-[#EFECE6]/35 dark:hover:bg-[#2D221B] transition-colors">
                          <td className="py-4 px-5 font-medium text-[#181818] dark:text-[#F4EDE2]">
                            {m.nameEn}{' '}
                            <span className="text-xs text-[#66625C] dark:text-[#C5B6A2]">({m.nameAm})</span>
                          </td>
                          <td className="py-4 px-5 text-[#66625C] dark:text-[#C5B6A2]">
                            {lang === 'en' ? m.subtitleEn : m.subtitleAm}
                          </td>
                          <td className="py-4 px-5 font-mono tabular-nums font-medium text-[#181818] dark:text-[#F4EDE2]">
                            {formatEtb(m.priceExclVat)} ETB
                          </td>
                          <td className="py-4 px-5 font-mono tabular-nums text-[#66625C] dark:text-[#C5B6A2]">
                            {formatEtb(m.priceInclVat)} ETB
                          </td>
                          <td className="py-4 px-5 text-xs text-[#66625C] dark:text-[#C5B6A2]">
                            {k === 'uv-gloss'
                              ? 'Bright light-reflective contemporary kitchens'
                              : k === 'mixed'
                                ? 'Blockboard core + smoked glass uppers & oak LEDs'
                                : 'Velvet anti-fingerprint quiet luxury kitchens'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Prominent Scope Notice Box */}
              <div className="mt-6 flex items-start gap-3 border border-[#181818] dark:border-[#C49A6C]/60 bg-[#EFECE6] dark:bg-[#241C16] p-5">
                <Info className="w-5 h-5 text-[#C49A6C] shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-[#181818] dark:text-[#F4EDE2]">
                    {copy.pricing.scopeNoticeTitle}
                  </div>
                  <p className="mt-1 text-sm text-[#181818] dark:text-[#C5B6A2] leading-relaxed">
                    {copy.pricing.scopeNoticeBody}
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* E. Interactive Woodwork Budget Estimator (ETB) */}
          <section id="estimator" className="py-16 lg:py-24 border-b border-[#E2DDD5] dark:border-[#3E3026] bg-[#EFECE6]/45 dark:bg-[#16100C] transition-colors">
            <div className="mx-auto max-w-[1360px] px-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
                {/* Left Configurator Controls */}
                <div className="lg:col-span-7 space-y-8">
                  <div>
                    <div className="text-xs font-mono uppercase tracking-[0.18em] text-[#C49A6C]">
                      {copy.calculator.eyebrow}
                    </div>
                    <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-medium tracking-tight text-[#181818] dark:text-[#F4EDE2]">
                      {copy.calculator.title}
                    </h2>
                    <p className="hidden sm:block mt-3 text-sm sm:text-base text-[#66625C] dark:text-[#C5B6A2] leading-relaxed">
                      {copy.calculator.subtitle}
                    </p>
                  </div>

                  {calcPairing && (
                    <div className="border border-[#C49A6C]/50 bg-[#F7F5F0] dark:bg-[#241C16] p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="text-[10px] font-mono font-semibold uppercase tracking-[0.14em] text-[#C49A6C]">
                            {lang === 'en' ? 'Sample-board pairing selected' : 'የናሙና ቦርድ ምርጫ ተይዟል'}
                          </div>
                          <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-[11px] text-[#66625C] dark:text-[#C5B6A2]">
                            <span>Cabinetry: {calcPairing.cabinetryFinish}</span>
                            <span>Floor: {calcPairing.floorMaterial} · {calcPairing.floorColor}</span>
                            <span>Wall: {calcPairing.wallTone} · {calcPairing.wallColor}</span>
                            <span>Lighting: {calcPairing.lighting}</span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setCalcPairing(null)}
                          className="shrink-0 text-[10px] font-medium underline underline-offset-2 text-[#66625C] dark:text-[#C5B6A2] hover:text-[#181818] dark:hover:text-[#F4EDE2]"
                        >
                          {lang === 'en' ? 'Clear' : 'አጽዳ'}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Step 1: Furniture Category */}
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#181818] dark:text-[#F4EDE2] mb-3">
                      {copy.calculator.stepCategory}
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {(['kitchen', 'closet', 'tv-unit', 'open-bar'] as ProductCategory[]).map(
                        (cat) => {
                          const info = CATEGORY_INFO[cat];
                          return (
                            <button
                              key={cat}
                              type="button"
                              aria-pressed={calcCategory === cat}
                              onClick={() => setCalcCategory(cat)}
                              className={`p-3.5 text-left border transition-colors cursor-pointer ${
                                calcCategory === cat
                                  ? 'border-[#181818] bg-[#181818] text-[#F7F5F0] dark:border-[#C49A6C] dark:bg-[#C49A6C] dark:text-[#1B1410]'
                                  : 'border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#241C16] text-[#181818] dark:text-[#F4EDE2] hover:border-[#C49A6C]'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span
                                  className={`text-[10px] font-mono ${
                                    calcCategory === cat
                                      ? 'text-[#C49A6C] dark:text-[#1B1410]'
                                      : 'text-[#C49A6C]'
                                  }`}
                                >
                                  {info.index}
                                </span>
                                <span
                                  aria-hidden="true"
                                  className={`grid h-5 w-5 shrink-0 place-items-center rounded-sm border text-[11px] ${
                                    calcCategory === cat
                                      ? 'border-[#C49A6C] bg-[#C49A6C] text-[#181818]'
                                      : 'border-[#B8B1A5] text-transparent'
                                  }`}
                                >
                                  ✓
                                </span>
                              </div>
                              <div className="mt-0.5 text-xs font-semibold leading-snug">
                                {lang === 'en' ? info.nameEn : info.nameAm}
                              </div>
                            </button>
                          );
                        }
                      )}
                    </div>
                  </div>

                  <AreaMeasurementGuide
                    category={calcCategory}
                    layout={calcLayout}
                    onLayoutChange={setCalcLayout}
                    shapeHeading={copy.calculator.stepShape}
                    lang={lang}
                    mainRunSectionsCm={calcDimensions.kitchen.mainRunSectionsCm}
                    mainRunCm={calcMainRunCm}
                    sideRun1Cm={calcDimensions.kitchen.sideRun1Cm}
                    sideRun2Cm={calcDimensions.kitchen.sideRun2Cm}
                    upperHeightCm={calcDimensions.kitchen.upperHeightCm}
                    backsplashHeightCm={calcDimensions.kitchen.backsplashHeightCm}
                    baseHeightCm={calcDimensions.kitchen.baseHeightCm}
                    widthCm={calcFurnitureDimensions.widthCm}
                    heightCm={calcFurnitureDimensions.heightCm}
                    tvSizeIn={calcDimensions['tv-unit'].tvSizeIn}
                    tvOpeningWidthCm={tvOpeningWidthCm}
                    tvOpeningHeightCm={tvOpeningHeightCm}
                    areaM2={calcArea}
                    checkedMeasurements={calcMeasurementChecks}
                    onMeasurementToggle={toggleCalcMeasurement}
                  />

                  {/* Step 2: Material */}
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#181818] dark:text-[#F4EDE2] mb-3">
                      {copy.calculator.stepMaterial}
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {(['uv-gloss', 'mixed', 'matt-uv'] as MaterialId[]).map((mKey) => {
                        const spec = MATERIALS[mKey];
                        return (
                          <button
                            key={mKey}
                            type="button"
                            aria-pressed={calcMaterial === mKey}
                            onClick={() => setCalcMaterial(mKey)}
                            className={`p-3.5 text-left border transition-colors cursor-pointer ${
                              calcMaterial === mKey
                                ? 'border-[#181818] bg-[#181818] text-[#F7F5F0] dark:border-[#C49A6C] dark:bg-[#C49A6C] dark:text-[#1B1410]'
                                : 'border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#241C16] text-[#181818] dark:text-[#F4EDE2] hover:border-[#C49A6C]'
                            }`}
                          >
                            <div className="text-xs font-semibold">
                              {lang === 'en' ? spec.nameEn : spec.nameAm}
                            </div>
                            <div
                              className={`mt-1 font-mono text-xs tabular-nums ${
                                calcMaterial === mKey
                                  ? 'text-[#C49A6C] dark:text-[#1B1410]/85'
                                  : 'text-[#66625C] dark:text-[#C5B6A2]'
                              }`}
                            >
                              {formatEtb(spec.priceExclVat)} ETB/m²
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Step 3: Dimensions & VAT */}
                  <div className="border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#241C16] p-5">
                    <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#181818] dark:text-[#F4EDE2]">
                      {copy.calculator.stepArea}
                    </div>
                    {calcCategory === 'kitchen' ? (
                      <div className="space-y-4">
                        <div>
                          <div className="mb-2 flex items-center justify-between gap-3">
                            <div>
                              <div className="text-xs font-semibold text-[#181818] dark:text-[#F4EDE2]">
                                {lang === 'en' ? 'Main cabinet run — sections' : 'ዋና የካቢኔት መስመር — ክፍሎች'}
                              </div>
                              <p className="mt-1 text-[11px] text-[#66625C] dark:text-[#C5B6A2]">
                                {lang === 'en'
                                  ? 'Enter each section width from left to right, like the diagram.'
                                  : 'እንደ ሥዕሉ ከግራ ወደ ቀኝ የእያንዳንዱን ክፍል ስፋት ያስገቡ።'}
                              </p>
                            </div>
                            <div className="shrink-0 text-right font-mono text-xs font-semibold tabular-nums text-[#181818] dark:text-[#F4EDE2]">
                              {lang === 'en' ? 'TOTAL' : 'ጠቅላላ'}: {calcMainRunCm} cm
                            </div>
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                            {calcDimensions.kitchen.mainRunSectionsCm.map((section, index) => (
                              <div
                                key={`main-section-${index}`}
                                className="block text-xs font-medium text-[#181818] dark:text-[#F4EDE2]"
                              >
                                <span className="flex items-center justify-between gap-1">
                                  {lang === 'en' ? `Section ${index + 1} (cm)` : `ክፍል ${index + 1} (ሴ.ሜ)`}
                                  {calcDimensions.kitchen.mainRunSectionsCm.length > 1 && (
                                    <button
                                      type="button"
                                      aria-label={lang === 'en' ? `Remove section ${index + 1}` : `ክፍል ${index + 1} አስወግድ`}
                                      onClick={() => removeKitchenSection(index)}
                                      className="text-[#8F6A45] hover:text-[#181818] dark:hover:text-[#F4EDE2]"
                                    >
                                      ×
                                    </button>
                                  )}
                                </span>
                                <label className="block">
                                  <span className="sr-only">
                                    {lang === 'en' ? `Section ${index + 1} width in cm` : `የክፍል ${index + 1} ስፋት በሴ.ሜ`}
                                  </span>
                                  <input
                                    type="number"
                                    min={1}
                                    max={1200}
                                    step={1}
                                    value={section}
                                    onChange={(event) =>
                                      updateKitchenSection(
                                        index,
                                        Math.min(1200, Math.max(1, Number(event.currentTarget.value) || 1))
                                      )
                                    }
                                    className="mt-1.5 w-full border border-[#E2DDD5] dark:border-[#3E3026] bg-white dark:bg-[#1B1410] px-3 py-2.5 font-mono text-sm tabular-nums outline-none focus:border-[#C49A6C]"
                                  />
                                </label>
                              </div>
                            ))}
                          </div>
                          <button
                            type="button"
                            onClick={addKitchenSection}
                            className="mt-2 border border-[#C49A6C] px-3 py-2 text-[11px] font-semibold text-[#8F6A45] hover:bg-[#EFECE6] dark:hover:bg-[#30241B]"
                          >
                            + {lang === 'en' ? 'Add section' : 'ክፍል ጨምር'}
                          </button>
                        </div>

                        {calcLayout !== 'straight' && (
                          <div>
                            <div className="mb-2 text-xs font-semibold text-[#181818] dark:text-[#F4EDE2]">
                              {lang === 'en' ? 'Return runs' : 'የጎን መስመሮች'}
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              {[
                                { key: 'sideRun1Cm' as const, label: lang === 'en' ? 'Side run 1' : 'የጎን መስመር 1' },
                                ...(calcLayout === 'u-shaped'
                                  ? [{ key: 'sideRun2Cm' as const, label: lang === 'en' ? 'Side run 2' : 'የጎን መስመር 2' }]
                                  : []),
                              ].map((run) => (
                                <label
                                  key={run.key}
                                  className="block text-xs font-medium text-[#181818] dark:text-[#F4EDE2]"
                                >
                                  {run.label} <span className="text-[#66625C]">(cm)</span>
                                  <input
                                    type="number"
                                    min={1}
                                    max={1200}
                                    step={1}
                                    value={calcDimensions.kitchen[run.key]}
                                    onChange={(event) =>
                                      updateKitchenDimension(
                                        run.key,
                                        Math.min(1200, Math.max(1, Number(event.currentTarget.value) || 1))
                                      )
                                    }
                                    className="mt-1.5 w-full border border-[#E2DDD5] dark:border-[#3E3026] bg-white dark:bg-[#1B1410] px-3 py-2.5 font-mono text-sm tabular-nums outline-none focus:border-[#C49A6C]"
                                  />
                                </label>
                              ))}
                            </div>
                          </div>
                        )}

                        <div>
                          <div className="mb-2 text-xs font-semibold text-[#181818] dark:text-[#F4EDE2]">
                            {lang === 'en' ? 'Vertical measurements' : 'ቁመታዊ ልኬቶች'}
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            {[
                              {
                                key: 'upperHeightCm' as const,
                                label: lang === 'en' ? 'Upper cabinet' : 'የላይኛው ካቢኔት',
                                value: calcDimensions.kitchen.upperHeightCm,
                              },
                              {
                                key: 'backsplashHeightCm' as const,
                                label: lang === 'en' ? 'Backsplash / work area' : 'የጀርባ ግድግዳ / የሥራ ቦታ',
                                value: calcDimensions.kitchen.backsplashHeightCm,
                              },
                              {
                                key: 'baseHeightCm' as const,
                                label: lang === 'en' ? 'Base cabinet' : 'የታችኛው ካቢኔት',
                                value: calcDimensions.kitchen.baseHeightCm,
                              },
                            ].map((dimension) => (
                              <label
                                key={dimension.key}
                                className="block text-xs font-medium text-[#181818] dark:text-[#F4EDE2]"
                              >
                                {dimension.label} <span className="text-[#66625C]">(cm)</span>
                                <input
                                  type="number"
                                  min={1}
                                  max={1200}
                                  step={1}
                                  value={dimension.value}
                                  onChange={(event) =>
                                    updateKitchenDimension(
                                      dimension.key,
                                      Math.min(1200, Math.max(1, Number(event.currentTarget.value) || 1))
                                    )
                                  }
                                  className="mt-1.5 w-full border border-[#E2DDD5] dark:border-[#3E3026] bg-white dark:bg-[#1B1410] px-3 py-2.5 font-mono text-sm tabular-nums outline-none focus:border-[#C49A6C]"
                                />
                              </label>
                            ))}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {[
                          {
                            key: 'widthCm',
                            label: lang === 'en' ? 'Furniture width' : 'የቤት እቃው ስፋት',
                            value: calcFurnitureDimensions.widthCm,
                            onChange: (value: number) => updateFurnitureDimension('widthCm', value),
                          },
                          {
                            key: 'heightCm',
                            label: lang === 'en' ? 'Furniture height' : 'የቤት እቃው ቁመት',
                            value: calcFurnitureDimensions.heightCm,
                            onChange: (value: number) => updateFurnitureDimension('heightCm', value),
                          },
                        ].map((dimension) => (
                          <label
                            key={dimension.key}
                            className="block text-xs font-medium text-[#181818] dark:text-[#F4EDE2]"
                          >
                            {dimension.label} <span className="text-[#66625C]">(cm)</span>
                            <input
                              type="number"
                              min={1}
                              max={1200}
                              step={1}
                              value={dimension.value}
                              onChange={(event) =>
                                dimension.onChange(
                                  Math.min(1200, Math.max(1, Number(event.currentTarget.value) || 1))
                                )
                              }
                              className="mt-1.5 w-full border border-[#E2DDD5] dark:border-[#3E3026] bg-white dark:bg-[#1B1410] px-3 py-2.5 font-mono text-sm tabular-nums outline-none focus:border-[#C49A6C]"
                            />
                          </label>
                        ))}
                      </div>
                    )}
                    {calcCategory === 'tv-unit' && (
                      <div className="mt-4 border border-[#C49A6C]/60 bg-[#EFECE6]/70 dark:bg-[#30241B] p-4">
                        <div className="flex items-center gap-3">
                          <div className="grid h-14 w-20 shrink-0 place-items-center border border-[#66625C] bg-[#292522] px-2 text-center font-mono text-[9px] uppercase tracking-wider text-[#F4EDE2]">
                            {calcDimensions['tv-unit'].tvSizeIn}&quot; TV
                          </div>
                          <label className="block flex-1 text-xs font-semibold uppercase tracking-wider text-[#181818] dark:text-[#F4EDE2]">
                            <div className="text-xs font-semibold uppercase tracking-wider text-[#181818] dark:text-[#F4EDE2]">
                              {lang === 'en' ? 'TV screen size (diagonal)' : 'የቲቪ ስክሪን መጠን (ሰያፍ)'}
                            </div>
                            <span className="sr-only">
                              {lang === 'en' ? 'TV screen size in inches' : 'የቲቪ ስክሪን መጠን በኢንች'}
                            </span>
                            <div className="mt-1.5 flex items-center gap-2">
                              <input
                                type="number"
                                min={20}
                                max={120}
                                step={1}
                                value={calcDimensions['tv-unit'].tvSizeIn}
                                onChange={(event) => {
                                  const tvSizeIn = Math.min(
                                    120,
                                    Math.max(20, Number(event.currentTarget.value) || 20)
                                  );
                                  setCalcDimensions((current) => ({
                                    ...current,
                                    'tv-unit': {
                                      ...current['tv-unit'],
                                      tvSizeIn,
                                    },
                                  }));
                                }}
                                className="w-full border border-[#E2DDD5] dark:border-[#3E3026] bg-white dark:bg-[#1B1410] px-3 py-2.5 font-mono text-sm tabular-nums outline-none focus:border-[#C49A6C]"
                              />
                              <span className="font-mono text-xs">in</span>
                            </div>
                          </label>
                        </div>
                        <div className="mt-2 text-[11px] leading-relaxed text-[#66625C] dark:text-[#C5B6A2]">
                          {lang === 'en'
                            ? `Estimated 16:9 screen area (${tvOpeningWidthCm.toFixed(0)} × ${tvOpeningHeightCm.toFixed(0)} cm) is excluded. Confirm the exact TV model before fabrication.`
                            : `የ16:9 ስክሪን ግምታዊ ስፋት (${tvOpeningWidthCm.toFixed(0)} × ${tvOpeningHeightCm.toFixed(0)} ሴ.ሜ) አይቆጠርም። ከማምረት በፊት ትክክለኛውን የቲቪ ሞዴል ያረጋግጡ።`}
                        </div>
                      </div>
                    )}
                    <p className="mt-3 text-[11px] leading-relaxed text-[#66625C] dark:text-[#C5B6A2]">
                      {calcCategory === 'kitchen'
                        ? lang === 'en'
                          ? 'Enter each cabinet-front width in cm, plus upper, backsplash/work-area, and base heights. For L/U, enter each return separately; do not include appliance gaps. The backsplash is measured but not priced.'
                          : 'የእያንዳንዱን የካቢኔት ፊት ስፋት በሴ.ሜ እና የላይኛው፣ የሥራ ቦታ፣ የታችኛውን ቁመት ያስገቡ። ለ L/U እያንዳንዱን የጎን መስመር ለየብቻ ያስገቡ፤ የመሣሪያ ክፍተቶችን አያካትቱ። የጀርባ ግድግዳው ይለካል ነገር ግን በዋጋ አይቆጠርም።'
                        : calcCategory === 'tv-unit'
                          ? lang === 'en'
                            ? 'Measure the outside width and height of the TV unit. Enter only the TV screen diagonal in inches; the opening deduction uses a standard 16:9 screen estimate.'
                            : 'የቲቪ ዩኒቱን ውጫዊ ስፋትና ቁመት ይለኩ። የቲቪ ስክሪኑን ሰያፍ ርዝመት በኢንች ብቻ ያስገቡ፤ የክፍተቱ ቅናሽ በመደበኛ 16:9 ግምት ይሰላል።'
                        : lang === 'en'
                          ? 'Measure the outside width and height of the visible front. Internal shelves and sides are not included in this quick estimate.'
                          : 'የሚታየውን የፊት ገጽታ ውጫዊ ስፋትና ቁመት ይለኩ።'}
                    </p>

                    <div className="mt-4 flex items-center justify-between border-t border-[#E2DDD5] dark:border-[#3E3026] pt-4">
                      <div>
                        <div className="text-xs font-semibold text-[#181818] dark:text-[#F4EDE2]">
                          {copy.calculator.stepVat}
                        </div>
                        <div className="text-[11px] text-[#66625C] dark:text-[#C5B6A2]">
                          {calcVat ? copy.calculator.vatNoteOn : copy.calculator.vatNoteOff}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setCalcVat((v) => !v)}
                        className={`px-3.5 py-2 text-xs font-mono font-medium transition-colors cursor-pointer ${
                          calcVat
                            ? 'bg-[#181818] text-[#F7F5F0] dark:bg-[#C49A6C] dark:text-[#1B1410]'
                            : 'bg-[#EFECE6] text-[#66625C] dark:bg-[#1B1410] dark:text-[#C5B6A2]'
                        }`}
                      >
                        {calcVat ? 'ON' : 'OFF'}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Right Live ETB Summary Card */}
                <div className="lg:col-span-5 border border-[#181818] dark:border-[#C49A6C]/50 bg-[#181818] dark:bg-[#2A201A] text-[#F7F5F0] dark:text-[#F4EDE2] p-7 sm:p-9">
                  <div className="text-xs font-mono uppercase tracking-[0.18em] text-[#C49A6C]">
                    {copy.calculator.totalLabel}
                  </div>
                  <div className="mt-3 font-mono text-4xl sm:text-5xl font-semibold tabular-nums text-[#F7F5F0]">
                    {formatEtb(calcTotal)}{' '}
                    <span className="text-lg font-sans font-normal text-[#C49A6C]">ETB</span>
                  </div>
                  <p className="mt-2 text-xs text-[#D6D0C5] dark:text-[#C5B6A2]">
                    {calcVat ? copy.calculator.vatNoteOn : copy.calculator.vatNoteOff} ·{' '}
                    {copy.collections.woodworkOnly}
                  </p>

                  <div className="hidden sm:block mt-6 border-y border-white/15 py-4 space-y-2.5 text-xs">
                    <div className="flex justify-between">
                      <span className="text-[#A8A298] dark:text-[#C5B6A2]">Category</span>
                      <span className="font-medium">
                        {lang === 'en' ? calcCatInfo.nameEn : calcCatInfo.nameAm}
                        {calcCategory === 'kitchen' ? ` (${calcLayout.toUpperCase()})` : ''}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#A8A298] dark:text-[#C5B6A2]">Material Tier</span>
                      <span className="font-medium">{calcMatSpec.nameEn}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#A8A298] dark:text-[#C5B6A2]">Unit Rate (Excl. VAT)</span>
                      <span className="font-mono tabular-nums">
                        {formatEtb(calcMatSpec.priceExclVat)} ETB / m²
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#A8A298] dark:text-[#C5B6A2]">Base Woodwork ({calcArea} m²)</span>
                      <span className="font-mono tabular-nums">{formatEtb(calcBase)} ETB</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#A8A298] dark:text-[#C5B6A2]">15% VAT</span>
                      <span className="font-mono tabular-nums">{formatEtb(calcVatAmt)} ETB</span>
                    </div>
                  </div>

                  <div className="mt-6 space-y-3">
                    <button
                      type="button"
                      onClick={() =>
                        openOrderFor(
                          calcCategory,
                          calcLayout,
                          calcMaterial,
                          calcArea,
                          calcVat,
                          buildEstimatorOrderNotes()
                        )
                      }
                      className="w-full inline-flex items-center justify-center gap-2 bg-[#C49A6C] px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-[#181818] hover:bg-[#F7F5F0] transition-colors cursor-pointer"
                    >
                      <ShoppingBag className="w-4 h-4" />
                      {copy.calculator.proceedOrder}
                    </button>

                    <a
                      href={telegramEstimateUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full inline-flex items-center justify-center gap-2 border border-white/25 px-5 py-3 text-xs font-medium text-[#F7F5F0] hover:bg-white/10 transition-colors"
                    >
                      <Send className="w-4 h-4 text-[#C49A6C]" />
                      {copy.calculator.sendTelegram}
                    </a>

                    <a
                      href="tel:+251911162287"
                      className="w-full inline-flex items-center justify-center gap-2 border border-white/15 px-5 py-3 text-xs font-medium text-[#D6D0C5] hover:text-white hover:border-white/40 transition-colors"
                    >
                      <Phone className="w-4 h-4 text-[#C49A6C]" />
                      {copy.calculator.callShowroom} (0911 162 287)
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* F. Craftsmanship Philosophy & Editorial Story Gallery */}
          <section className="py-16 lg:py-24 border-b border-[#E2DDD5] dark:border-[#3E3026]">
            <div className="mx-auto max-w-[1360px] px-6">
              <div className="max-w-2xl mb-10">
                <div className="text-xs font-mono uppercase tracking-[0.18em] text-[#C49A6C]">
                  {copy.philosophy.eyebrow}
                </div>
                <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-medium tracking-tight text-[#181818] dark:text-[#F4EDE2]">
                  {copy.philosophy.title}
                </h2>
                <p className="hidden sm:block mt-3 text-sm sm:text-base text-[#66625C] dark:text-[#C5B6A2] leading-relaxed">
                  {copy.philosophy.subtitle}
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                {/* Large lifestyle photo */}
                <div className="lg:col-span-6 border border-[#E2DDD5] dark:border-[#3E3026] bg-[#EFECE6]/60 dark:bg-[#241C16]/75 overflow-hidden flex flex-col">
                  <div className="aspect-[4/3] overflow-hidden">
                    <img
                      src="/assets/catalog/lifestyle_family.jpg"
                      alt="Ethiopian family gathering around a custom MASHO kitchen island"
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="p-6">
                    <div className="text-xs font-mono text-[#C49A6C]">01. ADDIS ABABA LIVING</div>
                    <h3 className="mt-1 font-serif text-2xl font-medium text-[#181818] dark:text-[#F4EDE2]">
                      {lang === 'en'
                        ? 'A kitchen to gather, create and enjoy.'
                        : 'ለመሰባሰብ፣ ለመፍጠር እና ለመደሰት የሚሆን ኪችን።'}
                    </h3>
                  </div>
                </div>

                {/* Right stacked architectural detail + showroom finishes (hidden on mobile to keep visuals airy) */}
                <div className="hidden md:grid lg:col-span-6 grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="border border-[#E2DDD5] dark:border-[#3E3026] bg-[#EFECE6]/60 dark:bg-[#241C16]/75 flex flex-col">
                    <div className="aspect-[3/4] overflow-hidden">
                      <img
                        src="/assets/catalog/detail_fluted_oak.jpg"
                        alt="Fluted oak paneling and warm LED glass tall cabinet"
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="p-5 flex-1">
                      <div className="text-xs font-mono text-[#C49A6C]">02. JOINERY DETAIL</div>
                      <div className="mt-1 font-serif text-xl font-medium text-[#181818] dark:text-[#F4EDE2]">
                        {copy.philosophy.pillars[1].title}
                      </div>
                    </div>
                  </div>

                  <div className="border border-[#E2DDD5] dark:border-[#3E3026] bg-[#EFECE6]/60 dark:bg-[#241C16]/75 flex flex-col">
                    <div className="aspect-[3/4] overflow-hidden">
                      <img
                        src="/assets/catalog/showroom_finishes.jpg"
                        alt="MASHO Furniture showroom material sample library in Bole Medhanialem"
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="p-5 flex-1">
                      <div className="text-xs font-mono text-[#C49A6C]">03. BOLE SHOWROOM</div>
                      <div className="mt-1 font-serif text-xl font-medium text-[#181818] dark:text-[#F4EDE2]">
                        {copy.philosophy.pillars[2].title}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </main>
      )}

      {/* G. Showroom & Contact Footer */}
      <footer id="showroom" className="bg-[#181818] dark:bg-[#120D0A] text-[#F7F5F0] border-t border-transparent dark:border-[#3E3026]">
        <div className="mx-auto max-w-[1360px] px-6 py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            {/* Left Showroom Info */}
            <div className="lg:col-span-6 space-y-8">
              <MashoLogo variant="light" />
              <h2 className="font-serif text-3xl sm:text-4xl font-medium tracking-tight text-[#F7F5F0] max-w-lg">
                {copy.footer.headline}
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 pt-4 border-t border-white/15">
                <div>
                  <div className="text-xs font-mono uppercase tracking-wider text-[#C49A6C]">
                    {copy.footer.addressTitle}
                  </div>
                  <div className="mt-2 flex items-start gap-2 text-sm text-[#E2DDD5]">
                    <MapPin className="w-4 h-4 text-[#C49A6C] shrink-0 mt-1" />
                    <div>
                      <div>{copy.footer.addressLine1}</div>
                      <div className="text-[#A8A298]">{copy.footer.addressLine2}</div>
                      <div className="hidden sm:block mt-1 text-xs text-[#A8A298]">
                        ቦሌ መድኃኔዓለም፣ ፍሌቨር ፕላዛ፣ ፋና ፕላዛ ሕንፃ አጠገብ
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <div className="text-xs font-mono uppercase tracking-wider text-[#C49A6C]">
                    {copy.footer.channelsTitle}
                  </div>
                  <ul className="mt-2 space-y-2 text-sm">
                    <li>
                      <a
                        href="tel:+251911162287"
                        className="inline-flex items-center gap-2 text-[#F7F5F0] hover:text-[#C49A6C] font-mono transition-colors"
                      >
                        <Phone className="w-4 h-4 text-[#C49A6C]" />
                        0911 162 287
                      </a>
                    </li>
                    <li>
                      <a
                        href={TELEGRAM_BASE_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 text-[#E2DDD5] hover:text-[#C49A6C] transition-colors"
                      >
                        <Send className="w-4 h-4 text-[#C49A6C]" />
                        t.me/{TELEGRAM_USERNAME}
                      </a>
                    </li>
                    <li>
                      <a
                        href={TELEGRAM_CHANNEL_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 text-[#E2DDD5] hover:text-[#C49A6C] transition-colors"
                      >
                        <Send className="w-4 h-4 text-[#C49A6C]" />
                        t.me/{TELEGRAM_CHANNEL_USERNAME}
                      </a>
                    </li>
                    <li>
                      <a
                        href="https://www.tiktok.com/@masho.furniture"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 text-[#E2DDD5] hover:text-[#C49A6C] transition-colors"
                      >
                        <svg
                          viewBox="0 0 24 24"
                          fill="currentColor"
                          className="w-4 h-4 text-[#C49A6C] shrink-0"
                          aria-hidden="true"
                        >
                          <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
                        </svg>
                        <span>@masho.furniture</span>
                      </a>
                    </li>
                  </ul>
                </div>
              </div>

              <div className="hidden sm:block border border-white/15 bg-white/5 p-4 text-xs text-[#A8A298] leading-relaxed">
                <ShieldCheck className="inline w-4 h-4 text-[#C49A6C] mr-1.5 -mt-0.5" />
                {copy.pricing.scopeNoticeBody}
              </div>
            </div>

            {/* Right Interactive Measurement Appointment Form */}
            <div className="lg:col-span-6 border border-white/15 dark:border-[#3E3026] bg-[#221F1C] dark:bg-[#1E1712] p-6 sm:p-8">
              <div className="text-xs font-mono uppercase tracking-wider text-[#C49A6C]">
                {copy.footer.appointmentTitle}
              </div>
              <h3 className="mt-1 font-serif text-2xl text-[#F7F5F0]">
                {lang === 'en'
                  ? 'Schedule a showroom visit or home measurement'
                  : 'የሾውሩም ጉብኝት ወይም የቤት ልኬት ቀጠሮ ይያዙ'}
              </h3>

              {apptSubmitted ? (
                <div className="mt-6 border border-[#C49A6C]/50 bg-[#181818] p-6 space-y-4">
                  <div>
                    <div className="font-serif text-xl text-[#C49A6C]">
                      {lang === 'en' ? 'Appointment Request Sent' : 'የቀጠሮ ጥያቄዎ ተልኳል'}
                    </div>
                    <p className="mt-2 text-sm text-[#D6D0C5]">
                      {lang === 'en'
                        ? `Your measurement details are ready on Telegram (${TELEGRAM_HANDLE}). Our team will confirm your measurement slot shortly.`
                        : `ዝርዝርዎ ወደ ${TELEGRAM_HANDLE} በቴሌግራም ተልኳል። ቡድናችን በቅርቡ የልኬት ሰዓቱን ያረጋግጥልዎታል።`}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-4">
                    <a
                      href={apptTelegramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 bg-[#C49A6C] px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#181818] hover:bg-[#F7F5F0] transition-colors"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>
                        {lang === 'en'
                          ? `Open in Telegram (${TELEGRAM_HANDLE})`
                          : `በቴሌግራም ክፈት (${TELEGRAM_HANDLE})`}
                      </span>
                    </a>
                    <button
                      type="button"
                      onClick={() => setApptSubmitted(false)}
                      className="text-xs underline text-[#F7F5F0] cursor-pointer"
                    >
                      {lang === 'en' ? 'Submit another request' : 'ሌላ ቀጠሮ ያስገቡ'}
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleAppointmentSubmit} className="mt-6 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs text-[#A8A298] mb-1">
                        {lang === 'en' ? 'Full Name *' : 'ሙሉ ስም *'}
                      </label>
                      <input
                        type="text"
                        required
                        value={apptName}
                        onChange={(e) => setApptName(e.target.value)}
                        placeholder="e.g. Kidist Alemu"
                        className="w-full border border-white/20 bg-[#181818] px-3.5 py-2.5 text-sm text-[#F7F5F0] placeholder:text-[#66625C] focus:outline-none focus:border-[#C49A6C]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#A8A298] mb-1">
                        {lang === 'en' ? 'Phone Number *' : 'ስልክ ቁጥር *'}
                      </label>
                      <input
                        type="tel"
                        required
                        value={apptPhone}
                        onChange={(e) => setApptPhone(e.target.value)}
                        placeholder="0911 ..."
                        className="w-full border border-white/20 bg-[#181818] px-3.5 py-2.5 text-sm text-[#F7F5F0] placeholder:text-[#66625C] focus:outline-none focus:border-[#C49A6C]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs text-[#A8A298] mb-1">
                        {lang === 'en' ? 'Furniture Category' : 'የምርት ዓይነት'}
                      </label>
                      <select
                        value={apptCategory}
                        onChange={(e) => setApptCategory(e.target.value as ProductCategory)}
                        className="w-full border border-white/20 bg-[#181818] px-3.5 py-2.5 text-sm text-[#F7F5F0] focus:outline-none focus:border-[#C49A6C]"
                      >
                        <option value="kitchen">Modern Kitchen Cabinets (ዘመናዊ ኪችን)</option>
                        <option value="closet">Elegant Walk-in Closet (የልብስ ማስቀመጫ)</option>
                        <option value="tv-unit">Modern TV Unit (ዘመናዊ የቲቪ ዩኒት)</option>
                        <option value="open-bar">Stylish Open Bar (ዘመናዊ ክፍት ባር)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-[#A8A298] mb-1">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {lang === 'en' ? 'Preferred Date' : 'የተመረጠ ቀን'}
                        </span>
                      </label>
                      <input
                        type="date"
                        value={apptDate}
                        onChange={(e) => setApptDate(e.target.value)}
                        className="w-full border border-white/20 bg-[#181818] px-3.5 py-2.5 text-sm text-[#F7F5F0] focus:outline-none focus:border-[#C49A6C]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs text-[#A8A298] mb-1">
                      {lang === 'en'
                        ? 'Measurement Details or Message'
                        : 'የቦታ ወይም የመልዕክት ዝርዝር'}
                    </label>
                    <textarea
                      rows={2}
                      value={apptNote}
                      onChange={(e) => setApptNote(e.target.value)}
                      placeholder={
                        lang === 'en'
                          ? 'Write your address, room dimensions, or note to send straight to Telegram...'
                          : 'አድራሻዎን ወይም ማንኛውንም መልዕክት በቀጥታ ወደ ቴሌግራም ለመላክ እዚህ ይጻፉ...'
                      }
                      className="w-full border border-white/20 bg-[#181818] px-3.5 py-2 text-sm text-[#F7F5F0] placeholder:text-[#66625C] focus:outline-none focus:border-[#C49A6C] resize-none"
                    />
                  </div>

                  {appointmentError && (
                    <p role="alert" className="text-sm text-red-300">
                      {appointmentError}
                    </p>
                  )}

                  <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="submit"
                      disabled={isAppointmentSubmitting}
                      className="inline-flex items-center gap-2 bg-[#C49A6C] px-6 py-3 text-xs font-semibold uppercase tracking-wider text-[#181818] hover:bg-[#F7F5F0] transition-colors cursor-pointer disabled:opacity-60"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>
                        {isAppointmentSubmitting
                          ? lang === 'en'
                            ? 'Saving request...'
                            : 'በማስቀመጥ ላይ...'
                          : copy.nav.bookMeasurement}
                      </span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openOrderFor(apptCategory, 'l-shaped', 'mixed')}
                      className="text-xs text-[#D6D0C5] hover:text-white underline underline-offset-4 cursor-pointer"
                    >
                      {lang === 'en' ? 'Or open full Order Page' : 'ወይም ሙሉ የትዕዛዝ ገጽ ይክፈቱ'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>

          <div className="mt-14 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#A8A298]">
            <div>{copy.footer.copyright}</div>
            <div className="flex flex-wrap items-center gap-6">
              <span>MASHO FURNITURE · ADDIS ABABA</span>
              <span className="inline-flex items-center gap-1">
                <Star className="w-3.5 h-3.5 fill-[#C49A6C] text-[#C49A6C]" />
                4.9 / 5.0 Client Rating
              </span>
            </div>
          </div>
        </div>
      </footer>

      {/* Floating Bottom-Right Contact Textbox Icon & Concierge Widget */}
      <FloatingContactWidget
        lang={lang}
        onBookMeasurement={() => navigateToSection('showroom')}
      />

      {/* Product Star Rating & Review Modal */}
      <RatingModal
        product={ratingTarget}
        lang={lang}
        reviews={reviews}
        onClose={() => setRatingTarget(null)}
        onSubmitReview={handleAddReview}
      />
    </div>
  );
}
