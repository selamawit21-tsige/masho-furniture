import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Box,
  Check,
  CheckCircle2,
  CheckSquare,
  ChevronRight,
  ClipboardList,
  Copy,
  Download,
  Film,
  Hammer,
  Hash,
  Image as ImageIcon,
  Images,
  Layers,
  MapPin,
  Package,
  PenTool,
  Phone,
  Plus,
  Ruler,
  Scissors,
  Search,
  Send,
  Star,
  Square,
  Trash2,
  Truck,
  Upload,
  Video,
  Wrench,
  X,
} from 'lucide-react';
import {
  ADMIN_COPY,
  CATEGORY_INFO,
  CatalogProduct,
  CustomOrderRecord,
  DEFAULT_ORDER_CHECKLIST,
  INITIAL_COMPLETED_WORKS,
  KitchenLayout,
  Language,
  MATERIALS,
  MaterialId,
  ORDER_STATUS_META,
  OrderChecklistState,
  OrderStatus,
  ProductCategory,
  ProductReview,
  ProductStockStatus,
  TRACKING_STAGES,
  WORKSHOP_TEAMS,
  formatEtb,
  getTrackingStageIndex,
  normalizeOrderRecord,
} from '../data/catalogData';
import { CompletedWorkItem } from '../utils/worksStorage';
import { buildTelegramUrl } from '../utils/telegram';

type AdminTab = 'receive' | 'status' | 'track' | 'products' | 'works' | 'reviews' | 'cutlist';

interface AdminPortalPageProps {
  lang: Language;
  orders: CustomOrderRecord[];
  products: CatalogProduct[];
  productStatuses: Record<string, ProductStockStatus>;
  customWorks: CompletedWorkItem[];
  reviews: Array<ProductReview & { status: 'pending' | 'approved' | 'rejected' }>;
  onUpdateOrder: (orderCode: string, patch: Partial<CustomOrderRecord>) => void;
  onAddOrder: (order: CustomOrderRecord) => void;
  onUpdateProductStatus: (productId: string, status: ProductStockStatus) => void;
  onAddProduct: (product: CatalogProduct) => void;
  onAddWork: (
    item: Omit<CompletedWorkItem, 'coverImage' | 'galleryImages' | 'videoSrc'>,
    files: {
      coverFile?: File;
      galleryFiles?: File[];
      videoFile?: File;
    }
  ) => Promise<void>;
  onDeleteWork: (id: string) => Promise<void>;
  onModerateReview: (reviewId: string, status: 'approved' | 'rejected') => void;
  onSignOut: () => void;
  onInspectProduct3D: (product: CatalogProduct) => void;
  onOrderProduct: (product: CatalogProduct) => void;
  onBackToCatalog: () => void;
}

const ORDER_STATUS_SEQUENCE: OrderStatus[] = [
  'new',
  'measurement',
  'fabrication',
  'ready',
  'installed',
];

const ADDIS_SUBCITIES = [
  'Bole (ቦሌ)',
  'Yeka / CMC (የካ / ሲኤምሲ)',
  'Kirkos / Kazanchis (ቂርቆስ / ካዛንቺስ)',
  'Nifas Silk-Lafto / Old Airport (ንፋስ ስልክ / ኦልድ ኤርፖርት)',
  'Lemi Kura / Summit / Ayat (ለሚ ኩራ / ሰሚት / አያት)',
  'Sarbet / Lideta (ሳርቤት / ልደታ)',
];

const CHECKLIST_ITEMS: Array<{
  key: keyof OrderChecklistState;
  labelEn: string;
  labelAm: string;
}> = [
  {
    key: 'laserMeasured',
    labelEn: 'On-site laser measurement & wall plumb confirmed',
    labelAm: 'ትክክለኛ የቦታ ሌዘር ልኬት ተረጋግጧል',
  },
  {
    key: 'appliancesVerified',
    labelEn: 'Appliances, sink & hood cutouts verified',
    labelAm: 'የምድጃ፣ ሲንክ እና ጭስ ማውጫ ልኬት ተረጋግጧል',
  },
  {
    key: 'depositReceived',
    labelEn: '50% fabrication deposit received',
    labelAm: '50% የቅድመ ክፍያ ገቢ ሆኗል',
  },
  {
    key: 'qcPassed',
    labelEn: 'Workshop CNC, edge-banding & 3000K LED QC passed',
    labelAm: 'የዎርክሾፕ ጥራት እና 3000K ኤልኢዲ ፍተሻ አልፏል',
  },
  {
    key: 'installedSigned',
    labelEn: 'Site installation completed & client sign-off logged',
    labelAm: 'ተከላ ተጠናቆ ደንበኛው ፈርሟል',
  },
];

function getStatusTextClass(status: OrderStatus): string {
  switch (status) {
    case 'new':
      return 'text-[#B45309] dark:text-[#F59E0B]';
    case 'measurement':
      return 'text-[#9A6B38] dark:text-[#E5B887]';
    case 'fabrication':
      return 'text-[#181818] dark:text-[#F4EDE2]';
    case 'ready':
      return 'text-[#15803D] dark:text-[#4ADE80]';
    case 'installed':
      return 'text-[#166534] dark:text-[#22C55E]';
  }
}

function getStockLabel(status: ProductStockStatus, lang: Language): {
  label: string;
  colorClass: string;
} {
  if (status === 'active') {
    return {
      label: lang === 'en' ? 'Active' : 'ክፍት',
      colorClass: 'text-[#15803D] dark:text-[#4ADE80]',
    };
  }
  if (status === 'made-to-order') {
    return {
      label: lang === 'en' ? 'Made-to-Order' : 'በትዕዛዝ የሚሰራ',
      colorClass: 'text-[#B45309] dark:text-[#E5B887]',
    };
  }
  return {
    label: lang === 'en' ? 'Archived' : 'የተዘጋ',
    colorClass: 'text-[#66625C] dark:text-[#9D8E7A]',
  };
}

export const AdminPortalPage: React.FC<AdminPortalPageProps> = ({
  lang,
  orders,
  products,
  productStatuses,
  customWorks,
  reviews,
  onUpdateOrder,
  onAddOrder,
  onUpdateProductStatus,
  onAddProduct,
  onAddWork,
  onDeleteWork,
  onModerateReview,
  onSignOut,
  onInspectProduct3D,
  onOrderProduct,
  onBackToCatalog,
}) => {
  const copy = ADMIN_COPY[lang];
  const [activeTab, setActiveTab] = useState<AdminTab>('receive');

  // Normalized orders so any legacy records work seamlessly
  const normalizedOrders = useMemo(
    () => orders.map((o) => normalizeOrderRecord(o)),
    [orders]
  );

  // Tab 1: Receive Orders state
  const [orderSearch, setOrderSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [selectedOrderCode, setSelectedOrderCode] = useState<string>(
    normalizedOrders[0]?.orderCode ?? ''
  );
  const [showWalkInForm, setShowWalkInForm] = useState(false);

  // Walk-in Order Form state
  const [walkName, setWalkName] = useState('');
  const [walkPhone, setWalkPhone] = useState('');
  const [walkSubCity, setWalkSubCity] = useState(ADDIS_SUBCITIES[0]);
  const [walkDate, setWalkDate] = useState('');
  const [walkCategory, setWalkCategory] = useState<ProductCategory>('kitchen');
  const [walkLayout, setWalkLayout] = useState<KitchenLayout>('l-shaped');
  const [walkMaterial, setWalkMaterial] = useState<MaterialId>('mixed');
  const [walkArea, setWalkArea] = useState<number>(12);
  const [walkVat, setWalkVat] = useState<boolean>(true);
  const [walkNotes, setWalkNotes] = useState('');

  // Tab 1b: Order Code Status Lookup state
  const [lookupCodeInput, setLookupCodeInput] = useState<string>(
    normalizedOrders[0]?.orderCode ?? ''
  );
  const [activeLookupCode, setActiveLookupCode] = useState<string>(
    normalizedOrders[0]?.orderCode ?? ''
  );

  // Tab 2: Track Orders filter
  const [trackStageFilter, setTrackStageFilter] = useState<'all' | OrderStatus>('all');

  // Tab 3: Products list state
  const [prodSearch, setProdSearch] = useState('');
  const [prodCategoryFilter, setProdCategoryFilter] = useState<'all' | ProductCategory>('all');
  const [showAddProductForm, setShowAddProductForm] = useState(false);
  const [newProdTitleEn, setNewProdTitleEn] = useState('');
  const [newProdTitleAm, setNewProdTitleAm] = useState('');
  const [newProdCategory, setNewProdCategory] = useState<ProductCategory>('kitchen');
  const [newProdLayout, setNewProdLayout] = useState<KitchenLayout>('l-shaped');
  const [newProdMaterial, setNewProdMaterial] = useState<MaterialId>('mixed');
  const [newProdArea, setNewProdArea] = useState<number>(12);
  const [newProdDimensions, setNewProdDimensions] = useState('3.6m × 2.4m · Custom Laser Fit');
  const [newProdExtImg, setNewProdExtImg] = useState<string>('');
  const [newProdIntImg, setNewProdIntImg] = useState<string>('');

  // Tab 4: Our Works Media Uploader & Manager state
  const [workTitle, setWorkTitle] = useState('');
  const [workLocation, setWorkLocation] = useState('Bole, Addis Ababa');
  const [workCategory, setWorkCategory] = useState<ProductCategory>('kitchen');
  const [workMaterial, setWorkMaterial] = useState<MaterialId>('mixed');
  const [workArea, setWorkArea] = useState<number>(12);
  const [workSummary, setWorkSummary] = useState('');
  const [workSelectedFiles, setWorkSelectedFiles] = useState<File[]>([]);
  const [workUploadError, setWorkUploadError] = useState<string | null>(null);
  const [workUploadSuccess, setWorkUploadSuccess] = useState<string | null>(null);
  const [isSavingWork, setIsSavingWork] = useState(false);
  const [worksMediaFilter, setWorksMediaFilter] = useState<'all' | 'photo' | 'video'>('all');
  const workFileInputRef = useRef<HTMLInputElement>(null);

  const allWorks = useMemo(
    () => [...customWorks, ...INITIAL_COMPLETED_WORKS],
    [customWorks]
  );

  const filteredWorks = useMemo(
    () =>
      allWorks.filter(
        (item) => worksMediaFilter === 'all' || item.mediaType === worksMediaFilter
      ),
    [allWorks, worksMediaFilter]
  );

  // Tab 5: Unique Cut-List & ETB Margin Planner state
  const [cutSourceOrderCode, setCutSourceOrderCode] = useState<string>(
    normalizedOrders[0]?.orderCode ?? 'manual'
  );
  const [cutCategory, setCutCategory] = useState<ProductCategory>('kitchen');
  const [cutMaterial, setCutMaterial] = useState<MaterialId>('mixed');
  const [cutAreaM2, setCutAreaM2] = useState<number>(14);
  const [cutIncludeVat, setCutIncludeVat] = useState<boolean>(true);
  const [ticketCopied, setTicketCopied] = useState(false);

  // KPI metrics
  const kpis = useMemo(() => {
    const totalCount = normalizedOrders.length;
    const newCount = normalizedOrders.filter((o) => o.status === 'new').length;
    const activeProdCount = normalizedOrders.filter(
      (o) => o.status === 'measurement' || o.status === 'fabrication' || o.status === 'ready'
    ).length;
    const pipelineEtb = normalizedOrders.reduce(
      (sum, o) => sum + (o.estimatedTotalEtb || 0),
      0
    );
    const collectedEtb = normalizedOrders.reduce(
      (sum, o) => sum + (o.depositPaidEtb || 0),
      0
    );
    return { totalCount, newCount, activeProdCount, pipelineEtb, collectedEtb };
  }, [normalizedOrders]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return normalizedOrders.filter((o) => {
      const matchStatus = statusFilter === 'all' || o.status === statusFilter;
      const matchSearch =
        !q ||
        o.orderCode.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.phone.toLowerCase().includes(q) ||
        o.subCity.toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
  }, [normalizedOrders, orderSearch, statusFilter]);

  const selectedOrder =
    normalizedOrders.find((o) => o.orderCode === selectedOrderCode) ??
    filteredOrders[0] ??
    normalizedOrders[0] ??
    null;

  const lookedUpOrder = useMemo(() => {
    const code = activeLookupCode.trim().toUpperCase();
    if (!code) return null;
    return normalizedOrders.find((o) => o.orderCode.toUpperCase() === code) ?? null;
  }, [activeLookupCode, normalizedOrders]);

  const filteredProducts = useMemo(() => {
    const q = prodSearch.trim().toLowerCase();
    return products.filter((p) => {
      const matchCat = prodCategoryFilter === 'all' || p.category === prodCategoryFilter;
      const matchQ =
        !q ||
        p.titleEn.toLowerCase().includes(q) ||
        p.titleAm.toLowerCase().includes(q) ||
        p.materialLabelEn.toLowerCase().includes(q) ||
        p.catalogPage.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [products, prodSearch, prodCategoryFilter]);

  const activeCutOrder =
    cutSourceOrderCode !== 'manual'
      ? normalizedOrders.find((o) => o.orderCode === cutSourceOrderCode) ?? null
      : null;

  const effectiveCutCategory = activeCutOrder ? activeCutOrder.category : cutCategory;
  const effectiveCutMaterial = activeCutOrder ? activeCutOrder.material : cutMaterial;
  const effectiveCutArea = activeCutOrder ? activeCutOrder.areaM2 : cutAreaM2;
  const effectiveCutVat = activeCutOrder ? activeCutOrder.includeVat : cutIncludeVat;

  const cutMetrics = useMemo(() => {
    const mat = MATERIALS[effectiveCutMaterial];
    const sheetArea = 2.9768; // 1.22m × 2.44m standard Ethiopian workshop sheet
    const wasteFactor = 1.12; // 12% CNC saw kerf & offcut allowance
    const frontFactor = effectiveCutCategory === 'kitchen' ? 0.56 : 0.48;
    const carcassFactor = effectiveCutCategory === 'tv-unit' ? 0.65 : 0.92;

    const frontArea = effectiveCutArea * frontFactor * wasteFactor;
    const carcassArea = effectiveCutArea * carcassFactor * wasteFactor;

    const frontSheets = Math.max(1, Math.ceil(frontArea / sheetArea));
    const carcassSheets = Math.max(1, Math.ceil(carcassArea / sheetArea));
    const totalSheets = frontSheets + carcassSheets;

    const hingesCount =
      effectiveCutCategory === 'tv-unit'
        ? Math.max(4, Math.round(effectiveCutArea * 0.9))
        : Math.max(8, Math.round(effectiveCutArea * 1.6));
    const drawerRunners =
      effectiveCutCategory === 'closet'
        ? Math.max(4, Math.round(effectiveCutArea * 0.55))
        : Math.max(3, Math.round(effectiveCutArea * 0.45));
    const golaMeters = Math.max(4, Math.round(effectiveCutArea * 1.15));
    const edgeBandMeters = Math.max(18, Math.round(effectiveCutArea * 4.4));
    const ledMeters =
      effectiveCutCategory === 'open-bar' || effectiveCutCategory === 'tv-unit'
        ? Math.max(4, Math.round(effectiveCutArea * 0.85))
        : Math.max(3, Math.round(effectiveCutArea * 0.45));

    const grossExclVat = effectiveCutArea * mat.priceExclVat;
    const grossTotal = effectiveCutVat ? grossExclVat * 1.15 : grossExclVat;

    // Workshop cost model (Addis Ababa ETB estimates for board + hardware + crew labor)
    const sheetUnitCost =
      effectiveCutMaterial === 'uv-gloss'
        ? 6400
        : effectiveCutMaterial === 'mixed'
          ? 7300
          : 7600;
    const carcassUnitCost = 5200;
    const boardCostEtb = frontSheets * sheetUnitCost + carcassSheets * carcassUnitCost;
    const hardwareCostEtb =
      hingesCount * 380 +
      drawerRunners * 1650 +
      golaMeters * 950 +
      edgeBandMeters * 110 +
      ledMeters * 1100;
    const workshopLaborEtb = effectiveCutArea * 3600;
    const totalCostEtb = boardCostEtb + hardwareCostEtb + workshopLaborEtb;
    const netMarginEtb = grossExclVat - totalCostEtb;
    const marginPct = grossExclVat > 0 ? Math.round((netMarginEtb / grossExclVat) * 100) : 0;

    return {
      frontSheets,
      carcassSheets,
      totalSheets,
      hingesCount,
      drawerRunners,
      golaMeters,
      edgeBandMeters,
      ledMeters,
      grossExclVat,
      grossTotal,
      boardCostEtb,
      hardwareCostEtb,
      workshopLaborEtb,
      totalCostEtb,
      netMarginEtb,
      marginPct,
      utilizationPct: Math.min(94, Math.round(((frontArea + carcassArea) / (totalSheets * sheetArea)) * 100)),
    };
  }, [effectiveCutCategory, effectiveCutMaterial, effectiveCutArea, effectiveCutVat]);

  const handleWalkInSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!walkName.trim() || !walkPhone.trim()) return;
    const mat = MATERIALS[walkMaterial];
    const base = walkArea * mat.priceExclVat;
    const total = walkVat ? base * 1.15 : base;
    const code = `MASHO-${Math.floor(5000 + Math.random() * 4900)}`;

    const newRecord: CustomOrderRecord = {
      orderCode: code,
      createdAt: new Date().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      }),
      customerName: walkName.trim(),
      phone: walkPhone.trim(),
      subCity: walkSubCity,
      preferredDate: walkDate || 'Showroom Walk-in',
      category: walkCategory,
      layout: walkLayout,
      material: walkMaterial,
      areaM2: walkArea,
      includeVat: walkVat,
      estimatedTotalEtb: total,
      notes: walkNotes.trim() || 'Logged directly at Bole Medhanialem showroom desk.',
      status: 'new',
      assignedTeam: 'Site Laser & Install Team 1',
      depositPaidEtb: 0,
      checklist: { ...DEFAULT_ORDER_CHECKLIST },
      workshopNotes: '',
      source: 'admin-manual',
    };

    onAddOrder(newRecord);
    setSelectedOrderCode(code);
    setWalkName('');
    setWalkPhone('');
    setWalkDate('');
    setWalkNotes('');
    setShowWalkInForm(false);
  };

  const compressProductImageFile = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Image read error'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Invalid image'));
        img.onload = () => {
          const maxDim = 1100;
          const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(String(reader.result || ''));
            return;
          }
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', 0.82));
        };
        img.src = String(reader.result || '');
      };
      reader.readAsDataURL(file);
    });

  const handleProductImagePick = async (
    side: 'exterior' | 'interior',
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressProductImageFile(file);
      if (side === 'exterior') setNewProdExtImg(dataUrl);
      else setNewProdIntImg(dataUrl);
    } catch {
      // ignore invalid image
    }
  };

  const handleAddProductSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProdTitleEn.trim()) return;
    const catInfo = CATEGORY_INFO[newProdCategory];
    const matInfo = MATERIALS[newProdMaterial];
    const templateProduct =
      products.find((p) => p.category === newProdCategory) ?? products[0];

    const created: CatalogProduct = {
      id: `custom-${Date.now()}`,
      category: newProdCategory,
      catalogPage: `CUSTOM-${String(products.length + 1).padStart(2, '0')}`,
      layout: newProdCategory === 'kitchen' ? newProdLayout : undefined,
      material: newProdMaterial,
      titleEn: newProdTitleEn.trim(),
      titleAm: newProdTitleAm.trim() || newProdTitleEn.trim(),
      categoryLabelEn: catInfo.nameEn,
      categoryLabelAm: catInfo.nameAm,
      materialLabelEn: matInfo.nameEn,
      materialLabelAm: matInfo.nameAm,
      exteriorImage: newProdExtImg || templateProduct.exteriorImage,
      interiorImage: newProdIntImg || newProdExtImg || templateProduct.interiorImage,
      recommendedAreaM2: newProdArea,
      dimensionsSummaryEn: newProdDimensions.trim() || 'Custom Laser Fit · Addis Ababa',
      dimensionsSummaryAm: 'በትክክለኛ የቦታ ልኬት የሚሰራ',
      featuresEn: templateProduct.featuresEn,
      featuresAm: templateProduct.featuresAm,
      baseRating: 5.0,
      baseReviewCount: 1,
      status: 'active',
    };

    onAddProduct(created);
    setNewProdTitleEn('');
    setNewProdTitleAm('');
    setNewProdExtImg('');
    setNewProdIntImg('');
    setShowAddProductForm(false);
  };

  const handleWorkFilesSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setWorkUploadError(null);
    setWorkUploadSuccess(null);
    if (files.length === 0) return;
    setWorkSelectedFiles(files);
  };

  const handleWorkUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setWorkUploadError(null);
    setWorkUploadSuccess(null);

    if (workSelectedFiles.length === 0) {
      setWorkUploadError(
        lang === 'en'
          ? 'Please choose at least one photo or video file.'
          : 'እባክዎ ቢያንስ አንድ ፎቶ ወይም ቪዲዮ ይምረጡ።'
      );
      return;
    }

    setIsSavingWork(true);
    try {
      const videoFile = workSelectedFiles.find((f) => f.type.startsWith('video/'));
      const imageFiles = workSelectedFiles.filter((f) => f.type.startsWith('image/'));
      const mediaType: 'photo' | 'video' = videoFile ? 'video' : 'photo';

      await onAddWork(
        {
          id: `custom-${Date.now()}`,
          mediaType,
          category: workCategory,
          layout: workCategory === 'kitchen' ? 'l-shaped' : undefined,
          material: workMaterial,
          titleEn:
            workTitle.trim() ||
            `${CATEGORY_INFO[workCategory].nameEn} — ${workLocation || 'Addis Ababa'}`,
          titleAm:
            workTitle.trim() ||
            `${CATEGORY_INFO[workCategory].nameAm} — ${workLocation || 'አዲስ አበባ'}`,
          location: workLocation.trim() || 'Addis Ababa',
          year: '2026',
          areaM2: workArea,
          durationLabel: mediaType === 'video' ? 'Uploaded Video' : undefined,
          summaryEn:
            workSummary.trim() ||
            'Completed MASHO Furniture installation crafted to confirmed site measurements.',
          summaryAm:
            workSummary.trim() || 'በማሾ ፈርኒቸር በትክክለኛ ልኬት የተሰራ እና የተገጠመ ሥራ።',
        },
        {
          coverFile: imageFiles[0],
          galleryFiles: imageFiles,
          videoFile,
        }
      );

      setWorkTitle('');
      setWorkSummary('');
      setWorkSelectedFiles([]);
      if (workFileInputRef.current) workFileInputRef.current.value = '';
      setWorkUploadSuccess(
        lang === 'en'
          ? 'Published to Our Works gallery. Customers can now view it.'
          : 'ወደ የተሰሩ ሥራዎች ገጽ ገብቷል። ደንበኞች አሁን መመልከት ይችላሉ።'
      );
    } catch (error) {
      setWorkUploadError(
        error instanceof Error
          ? error.message
          : lang === 'en'
            ? 'Could not save file. Please try a smaller image or MP4/WebM video.'
            : 'ፋይሉን ማስቀመጥ አልተቻለም። እባክዎ ሌላ ፎቶ ወይም ቪዲዮ ይሞክሩ።'
      );
    } finally {
      setIsSavingWork(false);
    }
  };

  const handleExportOrdersCsv = () => {
    const headers = [
      'Order Code',
      'Date',
      'Customer',
      'Phone',
      'Sub-City',
      'Category',
      'Material',
      'Area m2',
      'Total ETB',
      'Deposit ETB',
      'Stage',
      'Team',
      'Source',
    ];
    const rows = normalizedOrders.map((o) => [
      o.orderCode,
      o.createdAt,
      `"${o.customerName.replace(/"/g, '""')}"`,
      `"${o.phone}"`,
      `"${o.subCity}"`,
      o.category,
      o.material,
      o.areaM2,
      Math.round(o.estimatedTotalEtb),
      Math.round(o.depositPaidEtb || 0),
      ORDER_STATUS_META[o.status || 'new'].labelEn,
      `"${o.assignedTeam || 'Unassigned'}"`,
      o.source || 'order-page',
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `masho_orders_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyJobTicket = () => {
    const matName = MATERIALS[effectiveCutMaterial].nameEn;
    const catName = CATEGORY_INFO[effectiveCutCategory].nameEn;
    const ticket = [
      `MASHO WORKSHOP CUT-LIST TICKET`,
      activeCutOrder ? `Order: ${activeCutOrder.orderCode} (${activeCutOrder.customerName})` : `Spec: Custom Estimate`,
      `Piece: ${catName} · ${matName} · ${effectiveCutArea} m²`,
      `----------------------------------`,
      `1.22×2.44m Face Sheets: ${cutMetrics.frontSheets} pcs`,
      `1.22×2.44m Carcass Sheets: ${cutMetrics.carcassSheets} pcs`,
      `Total Standard Boards: ${cutMetrics.totalSheets} sheets (12% kerf incl.)`,
      `Soft-Close Hinges: ${cutMetrics.hingesCount} pcs`,
      `Drawer Runners: ${cutMetrics.drawerRunners} pairs`,
      `Gola Aluminum Profile: ${cutMetrics.golaMeters} m`,
      `Edge-Banding (2mm PVC): ${cutMetrics.edgeBandMeters} m`,
      `Warm 3000K LED Strip: ${cutMetrics.ledMeters} m`,
      `----------------------------------`,
      `Est. Net Margin: ${formatEtb(cutMetrics.netMarginEtb)} ETB (${cutMetrics.marginPct}%)`,
    ].join('\n');

    navigator.clipboard?.writeText(ticket).catch(() => {});
    setTicketCopied(true);
    setTimeout(() => setTicketCopied(false), 2000);
  };

  const buildTelegramUpdateLink = (order: CustomOrderRecord) => {
    const statusLabel = ORDER_STATUS_META[order.status || 'new'].labelEn;
    return buildTelegramUrl(
      `Selam ${order.customerName},\n` +
        `MASHO Furniture Update for Order ${order.orderCode}:\n` +
        `• Current Stage: ${statusLabel}\n` +
        `• Assigned Team: ${order.assignedTeam || 'Bole Workshop'}\n` +
        `• Total Woodwork Estimate: ${formatEtb(order.estimatedTotalEtb)} ETB\n` +
        `Please reply here or call 0911 162 287 if you need any adjustment.`
    );
  };

  const getChecklistCount = (c?: OrderChecklistState) => {
    const state = c ?? DEFAULT_ORDER_CHECKLIST;
    return CHECKLIST_ITEMS.filter((item) => state[item.key]).length;
  };

  return (
    <section className="min-h-[85vh] bg-[#F7F5F0] dark:bg-[#1B1410] text-[#181818] dark:text-[#F4EDE2] transition-colors">
      {/* Top Breadcrumb Bar */}
      <div className="border-b border-[#E2DDD5] dark:border-[#3E3026] bg-[#EFECE6]/60 dark:bg-[#241C16]">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackToCatalog}
              className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-[#66625C] dark:text-[#C5B6A2] hover:text-[#181818] dark:hover:text-[#F4EDE2] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{copy.backCatalog}</span>
            </button>
            <span className="text-[#C49A6C]">/</span>
            <span className="text-xs font-mono uppercase tracking-[0.16em] text-[#C49A6C]">
              {copy.eyebrow}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#1B1410] px-3 py-2 text-xs font-medium text-[#181818] dark:text-[#F4EDE2] hover:border-[#181818] dark:hover:border-[#C49A6C] transition-colors cursor-pointer"
            >
              Sign out
            </button>
            <button
              type="button"
              onClick={handleExportOrdersCsv}
              className="inline-flex items-center gap-1.5 border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#1B1410] px-3 py-2 text-xs font-medium text-[#181818] dark:text-[#F4EDE2] hover:border-[#181818] dark:hover:border-[#C49A6C] transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#C49A6C]" />
              <span>{copy.exportCsv}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('receive');
                setShowWalkInForm((v) => !v);
              }}
              className="inline-flex items-center gap-1.5 bg-[#181818] dark:bg-[#C49A6C] px-3.5 py-2 text-xs font-medium text-[#F7F5F0] dark:text-[#1B1410] hover:bg-[#C49A6C] hover:text-[#181818] dark:hover:bg-[#F4EDE2] transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{copy.newWalkIn}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Sidebar + Workspace Grid */}
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-8 items-start">
          {/* Left Navigation Sidebar */}
          <aside className="border border-[#E2DDD5] dark:border-[#3E3026] bg-[#EFECE6]/50 dark:bg-[#241C16] p-4 lg:sticky lg:top-24">
            <div className="pb-4 border-b border-[#E2DDD5] dark:border-[#3E3026]">
              <h1 className="font-serif text-2xl font-medium tracking-tight text-[#181818] dark:text-[#F4EDE2]">
                {copy.title}
              </h1>
              <p className="hidden lg:block mt-1 text-xs text-[#66625C] dark:text-[#C5B6A2] leading-relaxed">
                {copy.subtitle}
              </p>
            </div>

            <nav className="mt-3 grid grid-cols-2 lg:grid-cols-1 gap-1.5" aria-label="Admin views">
              {(
                [
                  {
                    id: 'receive' as const,
                    label: copy.tabs.receive,
                    count: kpis.newCount > 0 ? `${kpis.newCount} new` : `${kpis.totalCount}`,
                    icon: ClipboardList,
                  },
                  {
                    id: 'status' as const,
                    label: copy.tabs.status,
                    count: '4-Stage',
                    icon: Hash,
                  },
                  {
                    id: 'track' as const,
                    label: copy.tabs.track,
                    count: `${kpis.activeProdCount}`,
                    icon: Truck,
                  },
                  {
                    id: 'products' as const,
                    label: copy.tabs.products,
                    count: `${products.length}`,
                    icon: Package,
                  },
                  {
                    id: 'works' as const,
                    label: copy.tabs.works,
                    count: `${allWorks.length}`,
                    icon: Images,
                  },
                  {
                    id: 'reviews' as const,
                    label: lang === 'en' ? 'Reviews' : 'ግምገማዎች',
                    count: `${reviews.filter((review) => review.status === 'pending').length} pending`,
                    icon: Star,
                  },
                  {
                    id: 'cutlist' as const,
                    label: copy.tabs.cutlist,
                    count: 'BOM',
                    icon: Scissors,
                  },
                ]
              ).map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center justify-between gap-2 px-3 py-2.5 text-xs font-medium transition-colors text-left cursor-pointer border ${
                      isActive
                        ? 'border-[#181818] dark:border-[#C49A6C] bg-[#181818] dark:bg-[#C49A6C] text-[#F7F5F0] dark:text-[#1B1410]'
                        : 'border-transparent text-[#66625C] dark:text-[#C5B6A2] hover:bg-[#F7F5F0] dark:hover:bg-[#1B1410] hover:text-[#181818] dark:hover:text-[#F4EDE2]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 min-w-0 truncate">
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{tab.label}</span>
                    </span>
                    <span
                      className={`font-mono text-[10px] tabular-nums shrink-0 ${
                        isActive ? 'opacity-90' : 'text-[#9A6B38] dark:text-[#C49A6C]'
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </nav>

            {/* Quick Showroom Info */}
            <div className="hidden lg:block mt-5 pt-4 border-t border-[#E2DDD5] dark:border-[#3E3026] text-[11px] text-[#66625C] dark:text-[#C5B6A2] space-y-1">
              <div className="font-mono uppercase tracking-wider text-[#C49A6C]">
                Bole Desk Active
              </div>
              <div>Collected: <span className="font-mono tabular-nums text-[#181818] dark:text-[#F4EDE2]">{formatEtb(kpis.collectedEtb)} ETB</span></div>
              <div>Showroom: 0911 162 287</div>
            </div>
          </aside>

          {/* Main Workspace Area */}
          <div className="space-y-6 min-w-0">
            {/* Shared 4-Metric Hairline Strip */}
            <div className="border border-[#E2DDD5] dark:border-[#3E3026] bg-[#EFECE6]/45 dark:bg-[#241C16]/85 grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 divide-x divide-[#E2DDD5] dark:divide-[#3E3026]">
              <div className="p-4">
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#66625C] dark:text-[#C5B6A2]">
                  {lang === 'en' ? 'Total Orders' : 'ጠቅላላ ትዕዛዞች'}
                </div>
                <div className="mt-1 font-mono text-2xl font-medium tabular-nums text-[#181818] dark:text-[#F4EDE2]">
                  {kpis.totalCount}
                </div>
              </div>
              <div className="p-4">
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#66625C] dark:text-[#C5B6A2]">
                  {lang === 'en' ? 'New Inquiries' : 'አዲስ ጥያቄዎች'}
                </div>
                <div className="mt-1 font-mono text-2xl font-medium tabular-nums text-[#B45309] dark:text-[#F59E0B]">
                  {kpis.newCount}
                </div>
              </div>
              <div className="p-4">
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#66625C] dark:text-[#C5B6A2]">
                  {lang === 'en' ? 'In Workshop' : 'በምርት ላይ'}
                </div>
                <div className="mt-1 font-mono text-2xl font-medium tabular-nums text-[#181818] dark:text-[#F4EDE2]">
                  {kpis.activeProdCount}
                </div>
              </div>
              <div className="p-4">
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#66625C] dark:text-[#C5B6A2]">
                  {lang === 'en' ? 'Pipeline Value' : 'ጠቅላላ ዋጋ'}
                </div>
                <div className="mt-1 font-mono text-xl sm:text-2xl font-medium tabular-nums text-[#181818] dark:text-[#F4EDE2]">
                  {formatEtb(kpis.pipelineEtb)} <span className="text-xs text-[#C49A6C]">ETB</span>
                </div>
              </div>
            </div>

            {/* ============================================================== */}
            {/* TAB 1: RECEIVE ORDERS & INTERACTIVE CHECKLIST                  */}
            {/* ============================================================== */}
            {activeTab === 'receive' && (
              <div className="space-y-6">
                {/* Walk-in Order Drawer */}
                {showWalkInForm && (
                  <form
                    onSubmit={handleWalkInSubmit}
                    className="border border-[#181818] dark:border-[#C49A6C] bg-[#EFECE6]/70 dark:bg-[#241C16] p-5 sm:p-6 space-y-4"
                  >
                    <div className="flex items-center justify-between gap-4 border-b border-[#E2DDD5] dark:border-[#3E3026] pb-3">
                      <div>
                        <div className="text-[11px] font-mono uppercase tracking-wider text-[#C49A6C]">
                          {lang === 'en' ? 'DIRECT INTAKE' : 'ቀጥታ መመዝገቢያ'}
                        </div>
                        <h2 className="font-serif text-xl font-medium">
                          {lang === 'en'
                            ? 'Log Showroom Walk-in or Phone Order'
                            : 'በስልክ ወይም በሾውሩም የመጣ ትዕዛዝ መዝግብ'}
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowWalkInForm(false)}
                        className="text-xs underline text-[#66625C] dark:text-[#C5B6A2] cursor-pointer"
                      >
                        {lang === 'en' ? 'Close' : 'ዝጋ'}
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                      <div>
                        <label className="block text-xs text-[#66625C] dark:text-[#C5B6A2] mb-1">
                          {lang === 'en' ? 'Client Name *' : 'የደንበኛ ስም *'}
                        </label>
                        <input
                          type="text"
                          required
                          value={walkName}
                          onChange={(e) => setWalkName(e.target.value)}
                          placeholder="e.g. Samuel Getachew"
                          className="w-full border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#1B1410] px-3 py-2 text-xs focus:outline-none focus:border-[#C49A6C]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-[#66625C] dark:text-[#C5B6A2] mb-1">
                          {lang === 'en' ? 'Phone *' : 'ስልክ ቁጥር *'}
                        </label>
                        <input
                          type="tel"
                          required
                          value={walkPhone}
                          onChange={(e) => setWalkPhone(e.target.value)}
                          placeholder="0911 ..."
                          className="w-full border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#1B1410] px-3 py-2 text-xs focus:outline-none focus:border-[#C49A6C]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-[#66625C] dark:text-[#C5B6A2] mb-1">
                          {lang === 'en' ? 'Sub-City' : 'ክፍለ ከተማ'}
                        </label>
                        <select
                          value={walkSubCity}
                          onChange={(e) => setWalkSubCity(e.target.value)}
                          className="w-full border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#1B1410] px-3 py-2 text-xs focus:outline-none focus:border-[#C49A6C]"
                        >
                          {ADDIS_SUBCITIES.map((sc) => (
                            <option key={sc} value={sc}>
                              {sc}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs text-[#66625C] dark:text-[#C5B6A2] mb-1">
                          {lang === 'en' ? 'Measurement Date' : 'የልኬት ቀን'}
                        </label>
                        <input
                          type="date"
                          value={walkDate}
                          onChange={(e) => setWalkDate(e.target.value)}
                          className="w-full border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#1B1410] px-3 py-2 text-xs focus:outline-none focus:border-[#C49A6C]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 items-end">
                      <div>
                        <label className="block text-xs text-[#66625C] dark:text-[#C5B6A2] mb-1">
                          {lang === 'en' ? 'Category' : 'ምድብ'}
                        </label>
                        <select
                          value={walkCategory}
                          onChange={(e) => setWalkCategory(e.target.value as ProductCategory)}
                          className="w-full border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#1B1410] px-3 py-2 text-xs focus:outline-none focus:border-[#C49A6C]"
                        >
                          <option value="kitchen">Modern Kitchen Cabinets</option>
                          <option value="closet">Walk-in Closet</option>
                          <option value="tv-unit">Modern TV Unit</option>
                          <option value="open-bar">Open Bar</option>
                        </select>
                      </div>
                      {walkCategory === 'kitchen' && (
                        <div>
                          <label className="block text-xs text-[#66625C] dark:text-[#C5B6A2] mb-1">
                            {lang === 'en' ? 'Kitchen Layout' : 'የኪችን ቅርጽ'}
                          </label>
                          <select
                            value={walkLayout}
                            onChange={(e) => setWalkLayout(e.target.value as KitchenLayout)}
                            className="w-full border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#1B1410] px-3 py-2 text-xs focus:outline-none focus:border-[#C49A6C]"
                          >
                            <option value="straight">Straight</option>
                            <option value="l-shaped">L-Shaped</option>
                            <option value="u-shaped">U-Shaped</option>
                          </select>
                        </div>
                      )}
                      <div>
                        <label className="block text-xs text-[#66625C] dark:text-[#C5B6A2] mb-1">
                          {lang === 'en' ? 'Material Tier' : 'ማቴሪያል'}
                        </label>
                        <select
                          value={walkMaterial}
                          onChange={(e) => setWalkMaterial(e.target.value as MaterialId)}
                          className="w-full border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#1B1410] px-3 py-2 text-xs focus:outline-none focus:border-[#C49A6C]"
                        >
                          <option value="uv-gloss">UV Gloss (22,000 ETB/m²)</option>
                          <option value="mixed">Mixed (25,000 ETB/m²)</option>
                          <option value="matt-uv">Matt UV (25,500 ETB/m²)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs text-[#66625C] dark:text-[#C5B6A2] mb-1">
                          {lang === 'en' ? 'Area (m²)' : 'ስፋት (ካ.ሜ)'}
                        </label>
                        <input
                          type="number"
                          min={4}
                          max={60}
                          value={walkArea}
                          onChange={(e) => setWalkArea(Math.max(4, Number(e.target.value) || 4))}
                          className="w-full border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#1B1410] px-3 py-2 text-xs font-mono tabular-nums focus:outline-none focus:border-[#C49A6C]"
                        />
                      </div>
                      <label className="flex items-center gap-2 text-xs pb-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={walkVat}
                          onChange={(e) => setWalkVat(e.target.checked)}
                          className="accent-[#181818] dark:accent-[#C49A6C]"
                        />
                        <span>{lang === 'en' ? 'Include 15% VAT' : '15% VAT ይካተት'}</span>
                      </label>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end justify-between">
                      <div className="flex-1">
                        <label className="block text-xs text-[#66625C] dark:text-[#C5B6A2] mb-1">
                          {lang === 'en' ? 'Client Notes' : 'ማስታወሻ'}
                        </label>
                        <input
                          type="text"
                          value={walkNotes}
                          onChange={(e) => setWalkNotes(e.target.value)}
                          placeholder="Floor number, finish tone, appliances..."
                          className="w-full border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#1B1410] px-3 py-2 text-xs focus:outline-none focus:border-[#C49A6C]"
                        />
                      </div>
                      <button
                        type="submit"
                        className="bg-[#181818] dark:bg-[#C49A6C] px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#F7F5F0] dark:text-[#1B1410] hover:bg-[#C49A6C] hover:text-[#181818] transition-colors cursor-pointer shrink-0"
                      >
                        {lang === 'en' ? 'Save to Order Inbox' : 'ትዕዛዙን አስቀምጥ'}
                      </button>
                    </div>
                  </form>
                )}

                {/* Search + Stage Filter Toolbar */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="relative flex-1 max-w-sm">
                    <Search className="w-3.5 h-3.5 text-[#66625C] dark:text-[#C5B6A2] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={orderSearch}
                      onChange={(e) => setOrderSearch(e.target.value)}
                      placeholder={
                        lang === 'en'
                          ? 'Search order code, client, phone, sub-city...'
                          : 'በኮድ፣ ስም ወይም ስልክ ይፈልጉ...'
                      }
                      className="w-full border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#241C16] pl-8 pr-3 py-2 text-xs focus:outline-none focus:border-[#C49A6C]"
                    />
                  </div>

                  <div className="inline-flex flex-wrap items-center gap-1 border border-[#E2DDD5] dark:border-[#3E3026] bg-[#EFECE6] dark:bg-[#241C16] p-1">
                    <button
                      type="button"
                      onClick={() => setStatusFilter('all')}
                      className={`px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                        statusFilter === 'all'
                          ? 'bg-[#181818] text-[#F7F5F0] dark:bg-[#C49A6C] dark:text-[#1B1410]'
                          : 'text-[#66625C] dark:text-[#C5B6A2]'
                      }`}
                    >
                      {lang === 'en' ? 'All' : 'ሁሉም'}
                    </button>
                    {ORDER_STATUS_SEQUENCE.map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setStatusFilter(st)}
                        className={`px-2.5 py-1 text-[11px] font-medium whitespace-nowrap cursor-pointer ${
                          statusFilter === st
                            ? 'bg-[#181818] text-[#F7F5F0] dark:bg-[#C49A6C] dark:text-[#1B1410]'
                            : 'text-[#66625C] dark:text-[#C5B6A2]'
                        }`}
                      >
                        {lang === 'en' ? ORDER_STATUS_META[st].labelEn : ORDER_STATUS_META[st].labelAm}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Split Orders Table + Order Receiver & Checklist Panel */}
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                  {/* Left: Dense Orders Table */}
                  <div className="xl:col-span-7 border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#241C16]/75 overflow-x-auto">
                    {filteredOrders.length === 0 ? (
                      <div className="p-10 text-center text-xs text-[#66625C] dark:text-[#C5B6A2]">
                        {lang === 'en'
                          ? 'No orders match your current filter. Clear the filter or log a new order.'
                          : 'ለዚህ ፍለጋ የሚሆን ትዕዛዝ የለም።'}
                      </div>
                    ) : (
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-[#E2DDD5] dark:border-[#3E3026] bg-[#EFECE6]/70 dark:bg-[#1B1410] text-[11px] font-mono uppercase tracking-wider text-[#66625C] dark:text-[#C5B6A2]">
                            <th className="py-2.5 px-3">Order</th>
                            <th className="py-2.5 px-3">Client</th>
                            <th className="py-2.5 px-3 hidden sm:table-cell">Specification</th>
                            <th className="py-2.5 px-3 text-right">Total ETB</th>
                            <th className="py-2.5 px-3 text-right">Checklist</th>
                            <th className="py-2.5 px-3">Stage</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E2DDD5] dark:divide-[#3E3026] text-xs">
                          {filteredOrders.map((order) => {
                            const isSelected = selectedOrder?.orderCode === order.orderCode;
                            const st = order.status ?? 'new';
                            const doneCount = getChecklistCount(order.checklist);
                            return (
                              <tr
                                key={order.orderCode}
                                onClick={() => setSelectedOrderCode(order.orderCode)}
                                className={`cursor-pointer transition-colors ${
                                  isSelected
                                    ? 'bg-[#EFECE6] dark:bg-[#2F241C]'
                                    : 'hover:bg-[#EFECE6]/50 dark:hover:bg-[#1B1410]/60'
                                }`}
                              >
                                <td className="py-2.5 px-3 font-mono font-medium whitespace-nowrap">
                                  <div>{order.orderCode}</div>
                                  <div className="text-[10px] text-[#66625C] dark:text-[#C5B6A2]">
                                    {order.createdAt}
                                  </div>
                                </td>
                                <td className="py-2.5 px-3">
                                  <div className="font-medium text-[#181818] dark:text-[#F4EDE2]">
                                    {order.customerName}
                                  </div>
                                  <div className="text-[11px] text-[#66625C] dark:text-[#C5B6A2] font-mono">
                                    {order.phone}
                                  </div>
                                </td>
                                <td className="py-2.5 px-3 hidden sm:table-cell">
                                  <div>{CATEGORY_INFO[order.category].nameEn}</div>
                                  <div className="text-[11px] text-[#66625C] dark:text-[#C5B6A2]">
                                    {MATERIALS[order.material].nameEn} · {order.areaM2} m²
                                  </div>
                                </td>
                                <td className="py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                                  {formatEtb(order.estimatedTotalEtb)}
                                </td>
                                <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                                  {doneCount}/5
                                </td>
                                <td className="py-2.5 px-3 whitespace-nowrap">
                                  <span className={`font-medium ${getStatusTextClass(st)}`}>
                                    {lang === 'en'
                                      ? ORDER_STATUS_META[st].labelEn
                                      : ORDER_STATUS_META[st].labelAm}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    )}
                  </div>

                  {/* Right: Order Receiver & Checklist Panel */}
                  <div className="xl:col-span-5 border border-[#E2DDD5] dark:border-[#3E3026] bg-[#EFECE6]/45 dark:bg-[#241C16] p-5 space-y-5">
                    {!selectedOrder ? (
                      <div className="py-12 text-center text-xs text-[#66625C] dark:text-[#C5B6A2]">
                        Select an order from the inbox to inspect specifications and checklist.
                      </div>
                    ) : (
                      <>
                        {/* Order Header */}
                        <div className="flex items-start justify-between gap-3 border-b border-[#E2DDD5] dark:border-[#3E3026] pb-4">
                          <div>
                            <div className="flex items-center gap-2 text-[11px] font-mono text-[#C49A6C]">
                              <span>{selectedOrder.orderCode}</span>
                              <span>·</span>
                              <span className="uppercase">
                                {selectedOrder.source === 'footer-appointment'
                                  ? 'Site Appointment'
                                  : selectedOrder.source === 'admin-manual'
                                    ? 'Showroom Desk'
                                    : 'Online Configurator'}
                              </span>
                            </div>
                            <h2 className="mt-1 font-serif text-2xl font-medium text-[#181818] dark:text-[#F4EDE2]">
                              {selectedOrder.customerName}
                            </h2>
                            <div className="mt-1 text-xs text-[#66625C] dark:text-[#C5B6A2]">
                              {selectedOrder.subCity} · Preferred: {selectedOrder.preferredDate}
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <a
                              href={`tel:${selectedOrder.phone.replace(/\s+/g, '')}`}
                              className="inline-flex items-center justify-center w-8 h-8 border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#1B1410] hover:border-[#C49A6C]"
                              title={`Call ${selectedOrder.phone}`}
                            >
                              <Phone className="w-3.5 h-3.5 text-[#C49A6C]" />
                            </a>
                            <a
                              href={buildTelegramUpdateLink(selectedOrder)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 bg-[#181818] dark:bg-[#C49A6C] px-3 py-2 text-[11px] font-medium text-[#F7F5F0] dark:text-[#1B1410] hover:bg-[#C49A6C] hover:text-[#181818] transition-colors"
                            >
                              <Send className="w-3 h-3" />
                              <span>Telegram</span>
                            </a>
                          </div>
                        </div>

                        {/* Specification & Financial Ledger */}
                        <div className="grid grid-cols-3 border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#1B1410] divide-x divide-[#E2DDD5] dark:divide-[#3E3026]">
                          <div className="p-3">
                            <div className="text-[10px] font-mono uppercase text-[#66625C] dark:text-[#C5B6A2]">
                              Total Est.
                            </div>
                            <div className="mt-0.5 font-mono text-sm font-medium tabular-nums">
                              {formatEtb(selectedOrder.estimatedTotalEtb)} ETB
                            </div>
                          </div>
                          <div className="p-3">
                            <div className="text-[10px] font-mono uppercase text-[#66625C] dark:text-[#C5B6A2]">
                              50% Deposit Req.
                            </div>
                            <div className="mt-0.5 font-mono text-sm font-medium tabular-nums text-[#C49A6C]">
                              {formatEtb(selectedOrder.estimatedTotalEtb * 0.5)} ETB
                            </div>
                          </div>
                          <div className="p-3">
                            <div className="text-[10px] font-mono uppercase text-[#66625C] dark:text-[#C5B6A2]">
                              Remaining
                            </div>
                            <div className="mt-0.5 font-mono text-sm font-medium tabular-nums">
                              {formatEtb(
                                Math.max(
                                  0,
                                  selectedOrder.estimatedTotalEtb - (selectedOrder.depositPaidEtb || 0)
                                )
                              )}{' '}
                              ETB
                            </div>
                          </div>
                        </div>

                        {/* Deposit Input + Team + Stage Controls */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className="block text-[11px] font-mono uppercase text-[#66625C] dark:text-[#C5B6A2] mb-1">
                              Stage
                            </label>
                            <select
                              value={selectedOrder.status ?? 'new'}
                              onChange={(e) =>
                                onUpdateOrder(selectedOrder.orderCode, {
                                  status: e.target.value as OrderStatus,
                                })
                              }
                              className="w-full border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#1B1410] px-2.5 py-2 text-xs focus:outline-none focus:border-[#C49A6C]"
                            >
                              {ORDER_STATUS_SEQUENCE.map((st) => (
                                <option key={st} value={st}>
                                  {ORDER_STATUS_META[st].step} {ORDER_STATUS_META[st].labelEn}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-[11px] font-mono uppercase text-[#66625C] dark:text-[#C5B6A2] mb-1">
                              Assigned Team
                            </label>
                            <select
                              value={selectedOrder.assignedTeam ?? 'Unassigned'}
                              onChange={(e) =>
                                onUpdateOrder(selectedOrder.orderCode, {
                                  assignedTeam: e.target.value,
                                })
                              }
                              className="w-full border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#1B1410] px-2.5 py-2 text-xs focus:outline-none focus:border-[#C49A6C]"
                            >
                              {WORKSHOP_TEAMS.map((team) => (
                                <option key={team} value={team}>
                                  {team}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-[11px] font-mono uppercase text-[#66625C] dark:text-[#C5B6A2] mb-1">
                              Paid ETB
                            </label>
                            <input
                              type="number"
                              min={0}
                              step={1000}
                              value={selectedOrder.depositPaidEtb ?? 0}
                              onChange={(e) => {
                                const paid = Math.max(0, Number(e.target.value) || 0);
                                onUpdateOrder(selectedOrder.orderCode, {
                                  depositPaidEtb: paid,
                                  checklist: {
                                    ...(selectedOrder.checklist ?? DEFAULT_ORDER_CHECKLIST),
                                    depositReceived: paid >= selectedOrder.estimatedTotalEtb * 0.45,
                                  },
                                });
                              }}
                              className="w-full border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#1B1410] px-2.5 py-2 text-xs font-mono tabular-nums focus:outline-none focus:border-[#C49A6C]"
                            />
                          </div>
                        </div>

                        {/* Interactive 5-Step MASHO Order Checklist */}
                        <div className="border-t border-[#E2DDD5] dark:border-[#3E3026] pt-4 space-y-2.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-mono uppercase tracking-wider text-[#C49A6C]">
                              {lang === 'en'
                                ? 'MASHO Order & Measurement Checklist'
                                : 'የማሾ ትዕዛዝ እና ልኬት ማረጋገጫ'}
                            </span>
                            <span className="font-mono tabular-nums text-[#66625C] dark:text-[#C5B6A2]">
                              {getChecklistCount(selectedOrder.checklist)} / 5
                            </span>
                          </div>

                          <div className="space-y-1.5">
                            {CHECKLIST_ITEMS.map((item) => {
                              const checked = Boolean(selectedOrder.checklist?.[item.key]);
                              return (
                                <button
                                  key={item.key}
                                  type="button"
                                  onClick={() =>
                                    onUpdateOrder(selectedOrder.orderCode, {
                                      checklist: {
                                        ...(selectedOrder.checklist ?? DEFAULT_ORDER_CHECKLIST),
                                        [item.key]: !checked,
                                      },
                                    })
                                  }
                                  className="w-full flex items-start gap-2.5 border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#1B1410] px-3 py-2 text-left text-xs hover:border-[#C49A6C] transition-colors cursor-pointer"
                                >
                                  {checked ? (
                                    <CheckSquare className="w-4 h-4 text-[#15803D] dark:text-[#4ADE80] shrink-0 mt-0.5" />
                                  ) : (
                                    <Square className="w-4 h-4 text-[#66625C] dark:text-[#C5B6A2] shrink-0 mt-0.5" />
                                  )}
                                  <span
                                    className={
                                      checked
                                        ? 'line-through text-[#66625C] dark:text-[#9D8E7A]'
                                        : 'text-[#181818] dark:text-[#F4EDE2]'
                                    }
                                  >
                                    {lang === 'en' ? item.labelEn : item.labelAm}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Client & Workshop Notes */}
                        <div className="space-y-2 border-t border-[#E2DDD5] dark:border-[#3E3026] pt-4">
                          {selectedOrder.notes && (
                            <div className="whitespace-pre-wrap break-words text-xs text-[#66625C] dark:text-[#C5B6A2] bg-[#F7F5F0] dark:bg-[#1B1410] border border-[#E2DDD5] dark:border-[#3E3026] p-3">
                              <span className="font-mono uppercase text-[10px] text-[#C49A6C] block mb-1">
                                Client Request Notes
                              </span>
                              {selectedOrder.notes}
                            </div>
                          )}
                          <div>
                            <label className="block text-[11px] font-mono uppercase text-[#66625C] dark:text-[#C5B6A2] mb-1">
                              Workshop / CNC Notes
                            </label>
                            <textarea
                              rows={2}
                              value={selectedOrder.workshopNotes ?? ''}
                              onChange={(e) =>
                                onUpdateOrder(selectedOrder.orderCode, {
                                  workshopNotes: e.target.value,
                                })
                              }
                              placeholder="Record laser dimensions, hardware choices, or delivery timing..."
                              className="w-full border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#1B1410] px-3 py-2 text-xs focus:outline-none focus:border-[#C49A6C]"
                            />
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              setLookupCodeInput(selectedOrder.orderCode);
                              setActiveLookupCode(selectedOrder.orderCode);
                              setActiveTab('status');
                            }}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#181818] dark:text-[#F4EDE2] underline underline-offset-4 hover:text-[#C49A6C] cursor-pointer"
                          >
                            <Hash className="w-3.5 h-3.5 text-[#C49A6C]" />
                            <span>
                              {lang === 'en'
                                ? 'Open 4-Stage Status Tracker'
                                : 'የ4-ደረጃ ሁኔታ መከታተያ ክፈት'}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setCutSourceOrderCode(selectedOrder.orderCode);
                              setActiveTab('cutlist');
                            }}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#181818] dark:text-[#E5B887] underline underline-offset-4 hover:text-[#C49A6C] cursor-pointer"
                          >
                            <Scissors className="w-3.5 h-3.5" />
                            <span>
                              {lang === 'en'
                                ? 'Open MDF Sheet Cut-List'
                                : 'የMDF ቦርድ ማስያ ክፈት'}
                            </span>
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* ============================================================== */}
            {/* TAB 1B: ORDER CODE STATUS LOOKUP (4-STAGE PROGRESS TRACKER)    */}
            {/* ============================================================== */}
            {activeTab === 'status' && (
              <div className="space-y-6">
                {/* Order Code Search Card */}
                <div className="border border-[#E2DDD5] dark:border-[#3E3026] bg-[#EFECE6]/55 dark:bg-[#241C16] p-5 sm:p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E2DDD5] dark:border-[#3E3026] pb-4">
                    <div>
                      <div className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#C49A6C]">
                        {lang === 'en'
                          ? 'ORDER CODE PROGRESS TRACKER'
                          : 'በትዕዛዝ ኮድ የሥራ ሂደት መፈለጊያ'}
                      </div>
                      <h2 className="mt-1 font-serif text-2xl font-medium">
                        {lang === 'en'
                          ? 'Check Order Status by Confirmation Code'
                          : 'የትዕዛዝዎን ሁኔታ በኮድ ይመልከቱ'}
                      </h2>
                    </div>
                    <div className="text-xs text-[#66625C] dark:text-[#C5B6A2] font-mono">
                      Design → Workshop → Shipping → Installation
                    </div>
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      setActiveLookupCode(lookupCodeInput.trim());
                    }}
                    className="flex flex-col sm:flex-row gap-3"
                  >
                    <div className="relative flex-1">
                      <Hash className="w-4 h-4 text-[#C49A6C] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={lookupCodeInput}
                        onChange={(e) => setLookupCodeInput(e.target.value)}
                        placeholder={
                          lang === 'en'
                            ? 'Enter Order Code (e.g. MASHO-4821, MASHO-4809)...'
                            : 'የትዕዛዝ ኮድ ያስገቡ (ለምሳሌ MASHO-4821)...'
                        }
                        className="w-full border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#1B1410] pl-10 pr-4 py-2.5 text-sm font-mono uppercase focus:outline-none focus:border-[#C49A6C]"
                      />
                    </div>
                    <button
                      type="submit"
                      className="inline-flex items-center justify-center gap-2 bg-[#181818] dark:bg-[#C49A6C] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#F7F5F0] dark:text-[#1B1410] hover:bg-[#C49A6C] hover:text-[#181818] transition-colors cursor-pointer shrink-0"
                    >
                      <Search className="w-3.5 h-3.5" />
                      <span>{lang === 'en' ? 'Track Order' : 'ሁኔታውን ፈልግ'}</span>
                    </button>
                  </form>

                  {/* Quick-select existing order codes */}
                  {normalizedOrders.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                      <span className="text-[#66625C] dark:text-[#C5B6A2] font-mono text-[11px] uppercase">
                        {lang === 'en' ? 'Recent Codes:' : 'የቅርብ ኮዶች:'}
                      </span>
                      {normalizedOrders.slice(0, 6).map((o) => {
                        const isSelected =
                          activeLookupCode.trim().toUpperCase() === o.orderCode.toUpperCase();
                        return (
                          <button
                            key={o.orderCode}
                            type="button"
                            onClick={() => {
                              setLookupCodeInput(o.orderCode);
                              setActiveLookupCode(o.orderCode);
                            }}
                            className={`px-2.5 py-1 border font-mono text-[11px] transition-colors cursor-pointer ${
                              isSelected
                                ? 'border-[#181818] dark:border-[#C49A6C] bg-[#181818] dark:bg-[#C49A6C] text-[#F7F5F0] dark:text-[#1B1410]'
                                : 'border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#1B1410] text-[#181818] dark:text-[#F4EDE2] hover:border-[#C49A6C]'
                            }`}
                          >
                            {o.orderCode}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Lookup Result */}
                {!activeLookupCode.trim() ? (
                  <div className="border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#241C16] p-10 text-center text-xs text-[#66625C] dark:text-[#C5B6A2]">
                    {lang === 'en'
                      ? 'Enter a MASHO order code above to view live Design, Workshop, Shipping, and Installation progress.'
                      : 'የዲዛይን፣ ዎርክሾፕ፣ ማጓጓዝ እና ተከላ ሂደትን ለማየት የትዕዛዝ ኮድ ከላይ ያስገቡ።'}
                  </div>
                ) : !lookedUpOrder ? (
                  <div className="border border-[#DC2626]/40 bg-[#FEF2F2]/60 dark:bg-[#2A1614] p-8 text-center space-y-3">
                    <div className="font-serif text-xl text-[#991B1B] dark:text-[#FCA5A5]">
                      {lang === 'en'
                        ? `Order "${activeLookupCode.toUpperCase()}" Not Found`
                        : `ትዕዛዝ "${activeLookupCode.toUpperCase()}" አልተገኘም`}
                    </div>
                    <p className="text-xs text-[#66625C] dark:text-[#C5B6A2] max-w-md mx-auto">
                      {lang === 'en'
                        ? 'Verify the confirmation code from your receipt (e.g. MASHO-4821) or select one of the recent codes above.'
                        : 'እባክዎ የትዕዛዝ ኮድዎን ትክክለኛነት ያረጋግጡ ወይም ከላይ ከተዘረዘሩት ኮዶች አንዱን ይምረጡ።'}
                    </p>
                  </div>
                ) : (
                  (() => {
                    const activeStageIdx = getTrackingStageIndex(lookedUpOrder.status);
                    const stageIcons = [PenTool, Hammer, Truck, Wrench];
                    const currentStageSpec = TRACKING_STAGES[activeStageIdx];
                    const progressPercent = ((activeStageIdx + 1) / TRACKING_STAGES.length) * 100;

                    return (
                      <div className="space-y-6">
                        {/* 4-Stage Visual Progress Tracker Panel */}
                        <div className="border border-[#181818] dark:border-[#C49A6C] bg-[#F7F5F0] dark:bg-[#241C16] p-5 sm:p-6 space-y-6">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E2DDD5] dark:border-[#3E3026] pb-4">
                            <div>
                              <div className="flex items-center gap-2 text-xs font-mono text-[#C49A6C]">
                                <span className="font-semibold">{lookedUpOrder.orderCode}</span>
                                <span>·</span>
                                <span>{lookedUpOrder.createdAt}</span>
                                <span>·</span>
                                <span className="text-[#15803D] dark:text-[#4ADE80] font-medium">
                                  {lang === 'en'
                                    ? `Current Stage: ${currentStageSpec.labelEn}`
                                    : `አሁን ያለበት ደረጃ: ${currentStageSpec.labelAm}`}
                                </span>
                              </div>
                              <h3 className="mt-1 font-serif text-2xl font-medium">
                                {lookedUpOrder.customerName} —{' '}
                                {CATEGORY_INFO[lookedUpOrder.category].nameEn}
                              </h3>
                            </div>

                            <div className="text-left sm:text-right font-mono">
                              <div className="text-[11px] uppercase text-[#66625C] dark:text-[#C5B6A2]">
                                {lang === 'en' ? 'Completion' : 'አፈጻጸም'}
                              </div>
                              <div className="text-2xl font-semibold tabular-nums text-[#C49A6C]">
                                {progressPercent}%
                              </div>
                            </div>
                          </div>

                          {/* Overall Horizontal Track Bar */}
                          <div className="space-y-2">
                            <div className="h-2 w-full bg-[#E2DDD5] dark:bg-[#1B1410] overflow-hidden">
                              <div
                                className="h-full bg-[#181818] dark:bg-[#C49A6C] transition-all duration-300"
                                style={{ width: `${progressPercent}%` }}
                              />
                            </div>
                          </div>

                          {/* 4 Milestone Step Cards: Design, Workshop, Shipping, Installation */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                            {TRACKING_STAGES.map((stage, idx) => {
                              const StageIcon = stageIcons[idx];
                              const isCompleted =
                                idx < activeStageIdx ||
                                (idx === 3 && activeStageIdx === 3);
                              const isCurrent = idx === activeStageIdx;

                              return (
                                <div
                                  key={stage.key}
                                  className={`border p-4 flex flex-col justify-between gap-3 transition-colors ${
                                    isCurrent
                                      ? 'border-[#181818] dark:border-[#C49A6C] bg-[#EFECE6] dark:bg-[#1B1410]'
                                      : isCompleted
                                        ? 'border-[#15803D]/45 dark:border-[#4ADE80]/35 bg-[#EFECE6]/40 dark:bg-[#1B1410]/70'
                                        : 'border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#241C16]/50 opacity-75'
                                  }`}
                                >
                                  <div>
                                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                                      <span className="text-[#C49A6C] font-semibold">
                                        {stage.step}.
                                      </span>
                                      <span
                                        className={`font-medium ${
                                          isCompleted
                                            ? 'text-[#15803D] dark:text-[#4ADE80]'
                                            : isCurrent
                                              ? 'text-[#B45309] dark:text-[#E5B887]'
                                              : 'text-[#66625C] dark:text-[#9D8E7A]'
                                        }`}
                                      >
                                        {isCompleted
                                          ? lang === 'en'
                                            ? 'Completed'
                                            : 'ተጠናቋል'
                                          : isCurrent
                                            ? lang === 'en'
                                              ? 'In Progress'
                                              : 'በሂደት ላይ'
                                            : lang === 'en'
                                              ? 'Pending'
                                              : 'ይጠበቃል'}
                                      </span>
                                    </div>

                                    <div className="mt-2.5 flex items-center gap-2">
                                      {isCompleted ? (
                                        <CheckCircle2 className="w-4 h-4 text-[#15803D] dark:text-[#4ADE80] shrink-0" />
                                      ) : (
                                        <StageIcon
                                          className={`w-4 h-4 shrink-0 ${
                                            isCurrent
                                              ? 'text-[#C49A6C]'
                                              : 'text-[#66625C] dark:text-[#9D8E7A]'
                                          }`}
                                        />
                                      )}
                                      <h4 className="font-serif text-lg font-medium">
                                        {lang === 'en' ? stage.labelEn : stage.labelAm}
                                      </h4>
                                    </div>

                                    <p className="mt-1.5 text-xs text-[#66625C] dark:text-[#C5B6A2] leading-relaxed">
                                      {lang === 'en' ? stage.descriptionEn : stage.descriptionAm}
                                    </p>
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      onUpdateOrder(lookedUpOrder.orderCode, {
                                        status: stage.mappedStatus,
                                      })
                                    }
                                    className={`w-full py-1.5 px-2.5 border text-[11px] font-medium transition-colors cursor-pointer ${
                                      isCurrent
                                        ? 'border-[#181818] dark:border-[#C49A6C] bg-[#181818] dark:bg-[#C49A6C] text-[#F7F5F0] dark:text-[#1B1410]'
                                        : 'border-[#E2DDD5] dark:border-[#3E3026] hover:border-[#C49A6C]'
                                    }`}
                                  >
                                    {isCurrent
                                      ? lang === 'en'
                                        ? 'Active Stage'
                                        : 'አሁን ያለበት'
                                      : lang === 'en'
                                        ? `Set to ${stage.labelEn}`
                                        : `ወደ ${stage.labelAm} ቀይር`}
                                  </button>
                                </div>
                              );
                            })}
                          </div>

                          {/* Specification & Delivery Details Row */}
                          <div className="grid grid-cols-1 md:grid-cols-3 border border-[#E2DDD5] dark:border-[#3E3026] bg-[#EFECE6]/45 dark:bg-[#1B1410] divide-y md:divide-y-0 md:divide-x divide-[#E2DDD5] dark:divide-[#3E3026] text-xs">
                            <div className="p-4 space-y-1">
                              <div className="text-[10px] font-mono uppercase text-[#C49A6C]">
                                Client & Location
                              </div>
                              <div className="font-medium">{lookedUpOrder.customerName}</div>
                              <div className="text-[#66625C] dark:text-[#C5B6A2]">
                                {lookedUpOrder.subCity} · {lookedUpOrder.phone}
                              </div>
                              <div className="text-[#66625C] dark:text-[#C5B6A2]">
                                Target Date: {lookedUpOrder.preferredDate}
                              </div>
                            </div>

                            <div className="p-4 space-y-1">
                              <div className="text-[10px] font-mono uppercase text-[#C49A6C]">
                                Woodwork Specification
                              </div>
                              <div className="font-medium">
                                {CATEGORY_INFO[lookedUpOrder.category].nameEn}{' '}
                                {lookedUpOrder.category === 'kitchen'
                                  ? `(${lookedUpOrder.layout.toUpperCase()})`
                                  : ''}
                              </div>
                              <div className="text-[#66625C] dark:text-[#C5B6A2]">
                                {MATERIALS[lookedUpOrder.material].nameEn} · {lookedUpOrder.areaM2} m²
                              </div>
                              <div className="text-[#66625C] dark:text-[#C5B6A2]">
                                Crew: {lookedUpOrder.assignedTeam}
                              </div>
                            </div>

                            <div className="p-4 space-y-2">
                              <div className="text-[10px] font-mono uppercase text-[#C49A6C]">
                                Financial & Checklist Summary
                              </div>
                              <div className="flex items-center justify-between">
                                <span className="text-[#66625C] dark:text-[#C5B6A2]">Est. Total:</span>
                                <span className="font-mono font-medium tabular-nums">
                                  {formatEtb(lookedUpOrder.estimatedTotalEtb)} ETB
                                </span>
                              </div>
                              <div className="flex items-center justify-between">
                                <span className="text-[#66625C] dark:text-[#C5B6A2]">Deposit Paid:</span>
                                <span className="font-mono font-medium tabular-nums text-[#15803D] dark:text-[#4ADE80]">
                                  {formatEtb(lookedUpOrder.depositPaidEtb || 0)} ETB
                                </span>
                              </div>
                              <div className="flex items-center justify-between pt-1 border-t border-[#E2DDD5] dark:border-[#3E3026]">
                                <span className="font-mono text-[11px]">
                                  QC Checklist: {getChecklistCount(lookedUpOrder.checklist)}/5
                                </span>
                                <a
                                  href={buildTelegramUpdateLink(lookedUpOrder)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-[11px] font-medium underline underline-offset-4 text-[#C49A6C]"
                                >
                                  <Send className="w-3 h-3" />
                                  <span>Share Status</span>
                                </a>
                              </div>
                            </div>
                          </div>

                          {(lookedUpOrder.workshopNotes || lookedUpOrder.notes) && (
                            <div className="border border-[#E2DDD5] dark:border-[#3E3026] bg-[#EFECE6]/40 dark:bg-[#1B1410] p-3.5 text-xs text-[#66625C] dark:text-[#C5B6A2]">
                              <span className="font-mono uppercase text-[10px] text-[#C49A6C] mr-2">
                                Latest Update:
                              </span>
                              {lookedUpOrder.workshopNotes || lookedUpOrder.notes}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })()
                )}
              </div>
            )}

            {/* ============================================================== */}
            {/* TAB 2: TRACK ORDERS PIPELINE                                   */}
            {/* ============================================================== */}
            {activeTab === 'track' && (
              <div className="space-y-6">
                {/* 5-Stage Pipeline Step Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-5 border border-[#E2DDD5] dark:border-[#3E3026] bg-[#EFECE6]/50 dark:bg-[#241C16] divide-y sm:divide-y-0 sm:divide-x divide-[#E2DDD5] dark:divide-[#3E3026]">
                  {ORDER_STATUS_SEQUENCE.map((st) => {
                    const count = normalizedOrders.filter((o) => (o.status ?? 'new') === st).length;
                    const active = trackStageFilter === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setTrackStageFilter(active ? 'all' : st)}
                        className={`p-4 text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#181818] text-[#F7F5F0] dark:bg-[#C49A6C] dark:text-[#1B1410]'
                            : 'hover:bg-[#F7F5F0] dark:hover:bg-[#1B1410]'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[11px] font-mono">
                          <span>{ORDER_STATUS_META[st].step}</span>
                          <span className="tabular-nums font-semibold">{count}</span>
                        </div>
                        <div className="mt-1.5 text-xs font-medium">
                          {lang === 'en' ? ORDER_STATUS_META[st].labelEn : ORDER_STATUS_META[st].labelAm}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Production Tracker List */}
                <div className="space-y-3">
                  {normalizedOrders
                    .filter((o) => trackStageFilter === 'all' || (o.status ?? 'new') === trackStageFilter)
                    .map((order) => {
                      const currentStatus = order.status ?? 'new';
                      const meta = ORDER_STATUS_META[currentStatus];
                      const nextIdx = ORDER_STATUS_SEQUENCE.indexOf(currentStatus) + 1;
                      const nextStatus =
                        nextIdx < ORDER_STATUS_SEQUENCE.length
                          ? ORDER_STATUS_SEQUENCE[nextIdx]
                          : null;
                      const doneChecklist = getChecklistCount(order.checklist);

                      return (
                        <div
                          key={order.orderCode}
                          className="border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#241C16]/85 p-5 space-y-4"
                        >
                          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                                <span className="text-[#C49A6C] font-semibold">
                                  {order.orderCode}
                                </span>
                                <span className="text-[#66625C] dark:text-[#C5B6A2]">·</span>
                                <span className={`font-medium ${getStatusTextClass(currentStatus)}`}>
                                  {meta.step} {lang === 'en' ? meta.labelEn : meta.labelAm}
                                </span>
                                <span className="text-[#66625C] dark:text-[#C5B6A2]">·</span>
                                <span className="text-[#66625C] dark:text-[#C5B6A2] tabular-nums">
                                  Checklist {doneChecklist}/5
                                </span>
                              </div>
                              <div className="font-serif text-xl font-medium">
                                {order.customerName}{' '}
                                <span className="text-xs font-sans font-normal text-[#66625C] dark:text-[#C5B6A2]">
                                  — {CATEGORY_INFO[order.category].nameEn} ({MATERIALS[order.material].nameEn}, {order.areaM2} m²)
                                </span>
                              </div>
                              <div className="text-xs text-[#66625C] dark:text-[#C5B6A2]">
                                {order.subCity} · Crew: <strong className="font-medium text-[#181818] dark:text-[#F4EDE2]">{order.assignedTeam}</strong>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                              <select
                                value={order.assignedTeam ?? 'Unassigned'}
                                onChange={(e) =>
                                  onUpdateOrder(order.orderCode, {
                                    assignedTeam: e.target.value,
                                  })
                                }
                                className="border border-[#E2DDD5] dark:border-[#3E3026] bg-[#EFECE6] dark:bg-[#1B1410] px-2.5 py-2 text-xs focus:outline-none focus:border-[#C49A6C]"
                              >
                                {WORKSHOP_TEAMS.map((team) => (
                                  <option key={team} value={team}>
                                    {team}
                                  </option>
                                ))}
                              </select>

                              <button
                                type="button"
                                onClick={() => {
                                  setLookupCodeInput(order.orderCode);
                                  setActiveLookupCode(order.orderCode);
                                  setActiveTab('status');
                                }}
                                className="inline-flex items-center gap-1.5 border border-[#E2DDD5] dark:border-[#3E3026] px-3 py-2 text-xs font-medium hover:border-[#181818] dark:hover:border-[#C49A6C] transition-colors cursor-pointer"
                              >
                                <Hash className="w-3.5 h-3.5 text-[#C49A6C]" />
                                <span>{lang === 'en' ? 'Code Tracker' : 'በኮድ እይ'}</span>
                              </button>

                              <a
                                href={buildTelegramUpdateLink(order)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 border border-[#E2DDD5] dark:border-[#3E3026] px-3 py-2 text-xs font-medium hover:border-[#181818] dark:hover:border-[#C49A6C] transition-colors"
                              >
                                <Send className="w-3.5 h-3.5 text-[#C49A6C]" />
                                <span>{lang === 'en' ? 'Notify Client' : 'ለደንበኛ ላክ'}</span>
                              </a>

                              {nextStatus && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onUpdateOrder(order.orderCode, { status: nextStatus })
                                  }
                                  className="inline-flex items-center gap-1.5 bg-[#181818] dark:bg-[#C49A6C] px-3.5 py-2 text-xs font-medium text-[#F7F5F0] dark:text-[#1B1410] hover:bg-[#C49A6C] hover:text-[#181818] transition-colors cursor-pointer"
                                >
                                  <span>
                                    {lang === 'en'
                                      ? `Move to ${ORDER_STATUS_META[nextStatus].labelEn}`
                                      : ORDER_STATUS_META[nextStatus].labelAm}
                                  </span>
                                  <ChevronRight className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>

                          {/* 4-Stage Milestone Bar (Design -> Workshop -> Shipping -> Installation) */}
                          <div className="grid grid-cols-4 gap-1.5 text-[10px] font-mono">
                            {TRACKING_STAGES.map((st, idx) => {
                              const currentMilestoneIdx = getTrackingStageIndex(currentStatus);
                              const activeOrDone = idx <= currentMilestoneIdx;
                              return (
                                <div key={st.key} className="space-y-1">
                                  <div
                                    className={`h-1.5 w-full transition-colors ${
                                      activeOrDone
                                        ? 'bg-[#181818] dark:bg-[#C49A6C]'
                                        : 'bg-[#E2DDD5] dark:bg-[#1B1410]'
                                    }`}
                                  />
                                  <div
                                    className={`truncate ${
                                      idx === currentMilestoneIdx
                                        ? 'text-[#181818] dark:text-[#F4EDE2] font-semibold'
                                        : 'text-[#66625C] dark:text-[#C5B6A2]'
                                    }`}
                                  >
                                    {st.step}. {lang === 'en' ? st.labelEn : st.labelAm}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}

            {/* ============================================================== */}
            {/* TAB 3: LIST PRODUCTS & RATES MANAGER                           */}
            {/* ============================================================== */}
            {activeTab === 'products' && (
              <div className="space-y-5">
                {/* Toolbar */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2 flex-1">
                    <div className="relative flex-1 min-w-[210px] max-w-sm">
                      <Search className="w-3.5 h-3.5 text-[#66625C] dark:text-[#C5B6A2] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={prodSearch}
                        onChange={(e) => setProdSearch(e.target.value)}
                        placeholder={
                          lang === 'en' ? 'Search catalog models...' : 'ምርቶችን ይፈልጉ...'
                        }
                        className="w-full border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#241C16] pl-8 pr-3 py-2 text-xs focus:outline-none focus:border-[#C49A6C]"
                      />
                    </div>

                    <div className="inline-flex flex-wrap items-center gap-1 border border-[#E2DDD5] dark:border-[#3E3026] bg-[#EFECE6] dark:bg-[#241C16] p-1">
                      {(
                        [
                          { id: 'all', label: 'All' },
                          { id: 'kitchen', label: 'Kitchens' },
                          { id: 'closet', label: 'Closets' },
                          { id: 'tv-unit', label: 'TV Units' },
                          { id: 'open-bar', label: 'Open Bars' },
                        ] as const
                      ).map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setProdCategoryFilter(cat.id)}
                          className={`px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                            prodCategoryFilter === cat.id
                              ? 'bg-[#181818] text-[#F7F5F0] dark:bg-[#C49A6C] dark:text-[#1B1410]'
                              : 'text-[#66625C] dark:text-[#C5B6A2]'
                          }`}
                        >
                          {cat.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowAddProductForm((v) => !v)}
                    className="inline-flex items-center gap-1.5 bg-[#181818] dark:bg-[#C49A6C] px-4 py-2 text-xs font-medium text-[#F7F5F0] dark:text-[#1B1410] hover:bg-[#C49A6C] hover:text-[#181818] transition-colors cursor-pointer shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{lang === 'en' ? 'Add Catalog Product' : 'አዲስ ምርት ጨምር'}</span>
                  </button>
                </div>

                {/* Add Catalog Product Drawer */}
                {showAddProductForm && (
                  <form
                    onSubmit={handleAddProductSubmit}
                    className="border border-[#181818] dark:border-[#C49A6C] bg-[#EFECE6]/70 dark:bg-[#241C16] p-5 space-y-4"
                  >
                    <div className="flex items-center justify-between border-b border-[#E2DDD5] dark:border-[#3E3026] pb-3">
                      <h2 className="font-serif text-xl font-medium">
                        {lang === 'en' ? 'Publish New Catalog Model' : 'አዲስ የካታሎግ ምርት መዝግብ'}
                      </h2>
                      <button
                        type="button"
                        onClick={() => setShowAddProductForm(false)}
                        className="text-xs underline text-[#66625C] dark:text-[#C5B6A2] cursor-pointer"
                      >
                        {lang === 'en' ? 'Cancel' : 'ሰርዝ'}
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                      <div>
                        <label className="block text-xs text-[#66625C] dark:text-[#C5B6A2] mb-1">
                          Product Title (EN) *
                        </label>
                        <input
                          type="text"
                          required
                          value={newProdTitleEn}
                          onChange={(e) => setNewProdTitleEn(e.target.value)}
                          placeholder="e.g. L-Shaped Fluted Oak Kitchen"
                          className="w-full border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#1B1410] px-3 py-2 text-xs focus:outline-none focus:border-[#C49A6C]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-[#66625C] dark:text-[#C5B6A2] mb-1">
                          Product Title (AM)
                        </label>
                        <input
                          type="text"
                          value={newProdTitleAm}
                          onChange={(e) => setNewProdTitleAm(e.target.value)}
                          placeholder="አማርኛ ርዕስ (አማራጭ)"
                          className="w-full border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#1B1410] px-3 py-2 text-xs focus:outline-none focus:border-[#C49A6C]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-[#66625C] dark:text-[#C5B6A2] mb-1">
                          Category
                        </label>
                        <select
                          value={newProdCategory}
                          onChange={(e) => setNewProdCategory(e.target.value as ProductCategory)}
                          className="w-full border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#1B1410] px-3 py-2 text-xs focus:outline-none focus:border-[#C49A6C]"
                        >
                          <option value="kitchen">Modern Kitchen Cabinets</option>
                          <option value="closet">Walk-in Closet</option>
                          <option value="tv-unit">Modern TV Unit</option>
                          <option value="open-bar">Open Bar</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs text-[#66625C] dark:text-[#C5B6A2] mb-1">
                          Material Finish
                        </label>
                        <select
                          value={newProdMaterial}
                          onChange={(e) => setNewProdMaterial(e.target.value as MaterialId)}
                          className="w-full border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#1B1410] px-3 py-2 text-xs focus:outline-none focus:border-[#C49A6C]"
                        >
                          <option value="uv-gloss">UV Gloss (22,000 / 25,300 ETB)</option>
                          <option value="mixed">Mixed Material (25,000 / 28,750 ETB)</option>
                          <option value="matt-uv">Matt UV (25,500 / 29,325 ETB)</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 items-end">
                      {newProdCategory === 'kitchen' && (
                        <div>
                          <label className="block text-xs text-[#66625C] dark:text-[#C5B6A2] mb-1">
                            Kitchen Layout
                          </label>
                          <select
                            value={newProdLayout}
                            onChange={(e) => setNewProdLayout(e.target.value as KitchenLayout)}
                            className="w-full border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#1B1410] px-3 py-2 text-xs focus:outline-none focus:border-[#C49A6C]"
                          >
                            <option value="straight">Straight</option>
                            <option value="l-shaped">L-Shaped</option>
                            <option value="u-shaped">U-Shaped</option>
                          </select>
                        </div>
                      )}
                      <div>
                        <label className="block text-xs text-[#66625C] dark:text-[#C5B6A2] mb-1">
                          Recommended Area (m²)
                        </label>
                        <input
                          type="number"
                          min={4}
                          max={40}
                          value={newProdArea}
                          onChange={(e) => setNewProdArea(Math.max(4, Number(e.target.value) || 4))}
                          className="w-full border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#1B1410] px-3 py-2 text-xs font-mono tabular-nums focus:outline-none focus:border-[#C49A6C]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-[#66625C] dark:text-[#C5B6A2] mb-1">
                          Dimensions Summary
                        </label>
                        <input
                          type="text"
                          value={newProdDimensions}
                          onChange={(e) => setNewProdDimensions(e.target.value)}
                          className="w-full border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#1B1410] px-3 py-2 text-xs focus:outline-none focus:border-[#C49A6C]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-[#66625C] dark:text-[#C5B6A2] mb-1">
                          Before / Closed Photo (Optional)
                        </label>
                        <div className="flex items-center gap-2">
                          <label className="flex-1 inline-flex items-center justify-center gap-2 border border-dashed border-[#66625C] dark:border-[#C49A6C]/70 bg-[#F7F5F0] dark:bg-[#1B1410] px-3 py-2 text-xs cursor-pointer hover:border-[#C49A6C]">
                            <Upload className="w-3.5 h-3.5 text-[#C49A6C]" />
                            <span className="truncate">
                              {newProdExtImg ? 'Exterior Selected' : 'Upload Exterior'}
                            </span>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleProductImagePick('exterior', e)}
                              className="sr-only"
                            />
                          </label>
                          {newProdExtImg && (
                            <img
                              src={newProdExtImg}
                              alt="Exterior preview"
                              className="w-9 h-9 object-cover border border-[#E2DDD5] dark:border-[#3E3026] shrink-0"
                            />
                          )}
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs text-[#66625C] dark:text-[#C5B6A2] mb-1">
                          After / Open Photo (Optional)
                        </label>
                        <div className="flex items-center gap-2">
                          <label className="flex-1 inline-flex items-center justify-center gap-2 border border-dashed border-[#66625C] dark:border-[#C49A6C]/70 bg-[#F7F5F0] dark:bg-[#1B1410] px-3 py-2 text-xs cursor-pointer hover:border-[#C49A6C]">
                            <Upload className="w-3.5 h-3.5 text-[#C49A6C]" />
                            <span className="truncate">
                              {newProdIntImg ? 'Interior Selected' : 'Upload Interior'}
                            </span>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleProductImagePick('interior', e)}
                              className="sr-only"
                            />
                          </label>
                          {newProdIntImg && (
                            <img
                              src={newProdIntImg}
                              alt="Interior preview"
                              className="w-9 h-9 object-cover border border-[#E2DDD5] dark:border-[#3E3026] shrink-0"
                            />
                          )}
                        </div>
                      </div>
                      <div className="sm:col-span-3 lg:col-span-1">
                        <button
                          type="submit"
                          className="w-full bg-[#181818] dark:bg-[#C49A6C] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#F7F5F0] dark:text-[#1B1410] hover:bg-[#C49A6C] hover:text-[#181818] transition-colors cursor-pointer"
                        >
                          Save Product to Catalog
                        </button>
                      </div>
                    </div>
                  </form>
                )}

                {/* Product Catalog Table */}
                <div className="border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#241C16]/75 overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#E2DDD5] dark:border-[#3E3026] bg-[#EFECE6]/70 dark:bg-[#1B1410] text-[11px] font-mono uppercase tracking-wider text-[#66625C] dark:text-[#C5B6A2]">
                        <th className="py-2.5 px-3">Product</th>
                        <th className="py-2.5 px-3">Finish</th>
                        <th className="py-2.5 px-3 text-right">Std Area</th>
                        <th className="py-2.5 px-3 text-right">Excl. VAT / m²</th>
                        <th className="py-2.5 px-3 text-right">Incl. 15% VAT / m²</th>
                        <th className="py-2.5 px-3">Availability</th>
                        <th className="py-2.5 px-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2DDD5] dark:divide-[#3E3026] text-xs">
                      {filteredProducts.map((product) => {
                        const mat = MATERIALS[product.material];
                        const stockStatus: ProductStockStatus =
                          productStatuses[product.id] ?? product.status ?? 'active';
                        const stockInfo = getStockLabel(stockStatus, lang);

                        return (
                          <tr
                            key={product.id}
                            className="hover:bg-[#EFECE6]/50 dark:hover:bg-[#1B1410]/60 transition-colors"
                          >
                            <td className="py-2.5 px-3">
                              <div className="flex items-center gap-3">
                                <img
                                  src={product.exteriorImage}
                                  alt={product.titleEn}
                                  className="w-12 h-9 object-cover bg-[#D6D0C5] shrink-0 border border-[#E2DDD5] dark:border-[#3E3026]"
                                />
                                <div>
                                  <div className="font-medium text-[#181818] dark:text-[#F4EDE2]">
                                    {lang === 'en' ? product.titleEn : product.titleAm}
                                  </div>
                                  <div className="text-[11px] text-[#66625C] dark:text-[#C5B6A2]">
                                    {product.catalogPage} ·{' '}
                                    {lang === 'en' ? product.categoryLabelEn : product.categoryLabelAm}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="py-2.5 px-3 whitespace-nowrap">
                              <span className="inline-flex items-center gap-1.5">
                                <span
                                  className="w-2.5 h-2.5 border border-black/15 shrink-0"
                                  style={{ backgroundColor: mat.swatchHex }}
                                />
                                <span>{lang === 'en' ? mat.nameEn : mat.nameAm}</span>
                              </span>
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                              {product.recommendedAreaM2} m²
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                              {formatEtb(mat.priceExclVat)}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums font-medium">
                              {formatEtb(mat.priceInclVat)}
                            </td>
                            <td className="py-2.5 px-3">
                              <select
                                value={stockStatus}
                                onChange={(e) =>
                                  onUpdateProductStatus(
                                    product.id,
                                    e.target.value as ProductStockStatus
                                  )
                                }
                                className={`border border-[#E2DDD5] dark:border-[#3E3026] bg-[#EFECE6]/70 dark:bg-[#1B1410] px-2 py-1 text-[11px] font-medium focus:outline-none focus:border-[#C49A6C] ${stockInfo.colorClass}`}
                              >
                                <option value="active">Active</option>
                                <option value="made-to-order">Made-to-Order</option>
                                <option value="archived">Archived</option>
                              </select>
                            </td>
                            <td className="py-2.5 px-3 text-right whitespace-nowrap space-x-3">
                              <button
                                type="button"
                                onClick={() => onInspectProduct3D(product)}
                                className="inline-flex items-center gap-1 text-[11px] text-[#66625C] dark:text-[#C5B6A2] hover:text-[#181818] dark:hover:text-[#F4EDE2] cursor-pointer"
                              >
                                <Box className="w-3 h-3 text-[#C49A6C]" />
                                <span>2D/3D</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onOrderProduct(product)}
                                className="text-[11px] font-medium underline underline-offset-4 hover:text-[#C49A6C] cursor-pointer"
                              >
                                {lang === 'en' ? 'Order' : 'ይዘዙ'}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ============================================================== */}
            {/* TAB 4: OUR WORKS MEDIA UPLOADER & PORTFOLIO MANAGER            */}
            {/* ============================================================== */}
            {activeTab === 'works' && (
              <div className="space-y-6">
                {/* Upload Project Photos or Video Form */}
                <form
                  onSubmit={handleWorkUploadSubmit}
                  className="border border-[#181818] dark:border-[#C49A6C]/60 bg-[#EFECE6]/70 dark:bg-[#241C16] p-6"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#E2DDD5] dark:border-[#3E3026]">
                    <div>
                      <div className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#C49A6C]">
                        OUR WORKS GALLERY PUBLISHER
                      </div>
                      <h2 className="font-serif text-2xl font-medium text-[#181818] dark:text-[#F4EDE2]">
                        {lang === 'en'
                          ? 'Upload Completed Project Photos or Video'
                          : 'የተጠናቀቀ ሥራ ፎቶ ወይም ቪዲዮ ያስገቡ'}
                      </h2>
                      <p className="mt-1 text-xs text-[#66625C] dark:text-[#C5B6A2]">
                        {lang === 'en'
                          ? 'Everything published here appears immediately on the public Our Works view-only page.'
                          : 'እዚህ የሚጭኑት ፎቶ እና ቪዲዮ በቀጥታ ለደንበኞች በተሰሩ ሥራዎች ገጽ ላይ ይታያል።'}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-6">
                    {/* File Picker */}
                    <div className="lg:col-span-5">
                      <label className="block text-xs font-semibold uppercase tracking-wider mb-2">
                        {lang === 'en' ? 'Project Media File(s) *' : 'ፎቶ ወይም ቪዲዮ ፋይል *'}
                      </label>
                      <div
                        onClick={() => workFileInputRef.current?.click()}
                        className="border border-dashed border-[#66625C] dark:border-[#C49A6C]/70 bg-[#F7F5F0] dark:bg-[#1B1410] p-6 text-center cursor-pointer hover:border-[#181818] dark:hover:border-[#C49A6C] transition-colors"
                      >
                        <Upload className="w-6 h-6 text-[#C49A6C] mx-auto" />
                        <div className="mt-2 text-xs font-medium text-[#181818] dark:text-[#F4EDE2]">
                          {lang === 'en'
                            ? 'Click to select photos or a walkthrough video'
                            : 'ፎቶዎችን ወይም ቪዲዮ ለመምረጥ ይጫኑ'}
                        </div>
                        <div className="mt-1 text-[11px] text-[#66625C] dark:text-[#C5B6A2]">
                          JPG, PNG, WEBP · MP4, MOV, WEBM
                        </div>
                        <input
                          ref={workFileInputRef}
                          type="file"
                          accept="image/*,video/*"
                          multiple
                          onChange={handleWorkFilesSelected}
                          className="sr-only"
                        />
                      </div>

                      {workSelectedFiles.length > 0 && (
                        <div className="mt-3 space-y-1.5 text-xs">
                          {workSelectedFiles.map((file, i) => (
                            <div
                              key={i}
                              className="flex items-center justify-between gap-2 border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#1B1410] px-3 py-2"
                            >
                              <span className="inline-flex items-center gap-2 truncate">
                                {file.type.startsWith('video/') ? (
                                  <Video className="w-3.5 h-3.5 text-[#C49A6C] shrink-0" />
                                ) : (
                                  <ImageIcon className="w-3.5 h-3.5 text-[#C49A6C] shrink-0" />
                                )}
                                <span className="truncate">{file.name}</span>
                              </span>
                              <span className="font-mono text-[11px] text-[#66625C] dark:text-[#C5B6A2] shrink-0">
                                {(file.size / (1024 * 1024)).toFixed(1)} MB
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Metadata Form */}
                    <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
                          {lang === 'en' ? 'Project Title' : 'የፕሮጀክት ስም'}
                        </label>
                        <input
                          type="text"
                          value={workTitle}
                          onChange={(e) => setWorkTitle(e.target.value)}
                          placeholder={
                            lang === 'en'
                              ? 'e.g. Bole Atlas Kitchen & Pantry'
                              : 'ለምሳሌ፡ ቦሌ አትላስ ዘመናዊ ኪችን'
                          }
                          className="w-full border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#1B1410] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#C49A6C]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
                          {lang === 'en' ? 'Addis Ababa Location' : 'አካባቢ'}
                        </label>
                        <input
                          type="text"
                          value={workLocation}
                          onChange={(e) => setWorkLocation(e.target.value)}
                          placeholder="Bole Rwanda, Addis Ababa"
                          className="w-full border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#1B1410] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#C49A6C]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
                          {lang === 'en' ? 'Category' : 'የምርት ዓይነት'}
                        </label>
                        <select
                          value={workCategory}
                          onChange={(e) => setWorkCategory(e.target.value as ProductCategory)}
                          className="w-full border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#1B1410] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#C49A6C]"
                        >
                          <option value="kitchen">Modern Kitchen Cabinets</option>
                          <option value="closet">Walk-in Closet</option>
                          <option value="tv-unit">Modern TV Unit</option>
                          <option value="open-bar">Stylish Open Bar</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
                          {lang === 'en' ? 'Material Finish' : 'ማቴሪያል'}
                        </label>
                        <select
                          value={workMaterial}
                          onChange={(e) => setWorkMaterial(e.target.value as MaterialId)}
                          className="w-full border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#1B1410] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#C49A6C]"
                        >
                          <option value="mixed">Mixed Material (25,000 ETB/m²)</option>
                          <option value="uv-gloss">UV MDF Gloss (22,000 ETB/m²)</option>
                          <option value="matt-uv">Matt UV MDF (25,500 ETB/m²)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
                          {lang === 'en' ? 'Woodwork Area (m²)' : 'ስፋት (ካ.ሜ)'}
                        </label>
                        <input
                          type="number"
                          min={2}
                          max={60}
                          value={workArea}
                          onChange={(e) => setWorkArea(Math.max(2, Number(e.target.value) || 2))}
                          className="w-full border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#1B1410] px-3.5 py-2.5 text-sm font-mono focus:outline-none focus:border-[#C49A6C]"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
                          {lang === 'en' ? 'Project Note' : 'አጭር ማብራሪያ'}
                        </label>
                        <input
                          type="text"
                          value={workSummary}
                          onChange={(e) => setWorkSummary(e.target.value)}
                          placeholder={
                            lang === 'en'
                              ? 'Handleless doors with warm Honey Oak LED display niche...'
                              : 'እጀታ አልባ በሮች ከሞቅ የኦክ ኤልኢዲ መብራት ጋር...'
                          }
                          className="w-full border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#1B1410] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#C49A6C]"
                        />
                      </div>

                      {workUploadError && (
                        <div className="sm:col-span-2 text-xs text-red-600 dark:text-red-400">
                          {workUploadError}
                        </div>
                      )}
                      {workUploadSuccess && (
                        <div className="sm:col-span-2 inline-flex items-center gap-2 text-xs text-[#15803D] dark:text-[#4ADE80]">
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          <span>{workUploadSuccess}</span>
                        </div>
                      )}

                      <div className="sm:col-span-2 flex justify-end pt-1">
                        <button
                          type="submit"
                          disabled={isSavingWork}
                          className="inline-flex items-center gap-2 bg-[#181818] dark:bg-[#C49A6C] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#F7F5F0] dark:text-[#1B1410] hover:bg-[#C49A6C] hover:text-[#181818] transition-colors disabled:opacity-60 cursor-pointer"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>
                            {isSavingWork
                              ? lang === 'en'
                                ? 'Publishing...'
                                : 'በማስቀመጥ ላይ...'
                              : lang === 'en'
                                ? 'Publish to Our Works'
                                : 'ወደ የተሰሩ ሥራዎች አስገባ'}
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>
                </form>

                {/* Published Works List & Delete Controls */}
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="text-xs font-mono uppercase tracking-wider text-[#66625C] dark:text-[#C5B6A2]">
                      {lang === 'en'
                        ? `Published Portfolio (${filteredWorks.length} projects)`
                        : `የተጫኑ ሥራዎች (${filteredWorks.length})`}
                    </div>

                    <div className="inline-flex items-center gap-1 border border-[#E2DDD5] dark:border-[#3E3026] bg-[#EFECE6] dark:bg-[#241C16] p-1">
                      {(
                        [
                          { id: 'all', label: lang === 'en' ? 'All' : 'ሁሉም' },
                          { id: 'photo', label: lang === 'en' ? 'Photos' : 'ፎቶዎች' },
                          { id: 'video', label: lang === 'en' ? 'Videos' : 'ቪዲዮዎች' },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setWorksMediaFilter(tab.id)}
                          className={`px-3 py-1 text-[11px] font-medium cursor-pointer ${
                            worksMediaFilter === tab.id
                              ? 'bg-[#181818] text-[#F7F5F0] dark:bg-[#C49A6C] dark:text-[#1B1410]'
                              : 'text-[#66625C] dark:text-[#C5B6A2]'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {filteredWorks.map((item) => {
                      const photoCount = item.galleryImages?.length || 1;
                      return (
                        <div
                          key={item.id}
                          className="border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#241C16] flex flex-col"
                        >
                          <div className="relative aspect-[16/10] bg-[#140E0B] overflow-hidden">
                            {item.videoSrc ? (
                              <video
                                src={item.videoSrc}
                                muted
                                loop
                                playsInline
                                autoPlay
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <img
                                src={item.coverImage}
                                alt={lang === 'en' ? item.titleEn : item.titleAm}
                                referrerPolicy="no-referrer"
                                className="h-full w-full object-cover"
                              />
                            )}
                            <div className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1.5 bg-[#181818]/88 px-2.5 py-1 text-[10px] font-mono text-[#F7F5F0]">
                              {item.mediaType === 'video' ? (
                                <>
                                  <Film className="w-3 h-3 text-[#C49A6C]" />
                                  <span>{item.durationLabel || 'Video'}</span>
                                </>
                              ) : (
                                <>
                                  <Images className="w-3 h-3 text-[#C49A6C]" />
                                  <span>
                                    {photoCount} {photoCount === 1 ? 'Photo' : 'Photos'}
                                  </span>
                                </>
                              )}
                            </div>

                            {item.isUserUploaded && (
                              <button
                                type="button"
                                onClick={() => onDeleteWork(item.id)}
                                className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 bg-red-700/90 px-2.5 py-1 text-[10px] font-medium text-white hover:bg-red-800 transition-colors cursor-pointer"
                                aria-label="Remove uploaded project"
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>{lang === 'en' ? 'Remove' : 'አጥፋ'}</span>
                              </button>
                            )}
                          </div>

                          <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-1.5 text-[11px] font-mono text-[#C49A6C]">
                                <MapPin className="w-3 h-3 shrink-0" />
                                <span className="truncate">{item.location}</span>
                                <span>·</span>
                                <span>{item.areaM2} m²</span>
                              </div>
                              <div className="mt-1 font-serif text-base font-medium text-[#181818] dark:text-[#F4EDE2]">
                                {lang === 'en' ? item.titleEn : item.titleAm}
                              </div>
                            </div>
                            <div className="text-[11px] font-mono text-[#66625C] dark:text-[#C5B6A2] flex items-center justify-between pt-2 border-t border-[#E2DDD5] dark:border-[#3E3026]">
                              <span>{MATERIALS[item.material].nameEn}</span>
                              <span>
                                {item.isUserUploaded
                                  ? lang === 'en'
                                    ? 'Admin Upload'
                                    : 'የአስተዳዳሪ ጭነት'
                                  : lang === 'en'
                                    ? 'Curated Studio'
                                    : 'ዋና ስብስብ'}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'reviews' && (
              <div className="space-y-5">
                <div>
                  <h2 className="font-serif text-2xl font-medium">
                    {lang === 'en' ? 'Review moderation' : 'የግምገማ ማረጋገጫ'}
                  </h2>
                  <p className="mt-1 text-sm text-[#66625C] dark:text-[#C5B6A2]">
                    {lang === 'en'
                      ? 'Customer reviews appear publicly only after approval.'
                      : 'የደንበኛ ግምገማዎች ከፀደቁ በኋላ ብቻ ይታያሉ።'}
                  </p>
                </div>
                {reviews.filter((review) => review.status === 'pending').length === 0 ? (
                  <div className="border border-[#E2DDD5] dark:border-[#3E3026] p-8 text-center text-sm text-[#66625C] dark:text-[#C5B6A2]">
                    {lang === 'en' ? 'No reviews need moderation.' : 'ማረጋገጥ የሚፈልግ ግምገማ የለም።'}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {reviews
                      .filter((review) => review.status === 'pending')
                      .map((review) => {
                        const product = products.find((item) => item.id === review.productId);
                        return (
                          <article
                            key={review.id}
                            className="border border-[#E2DDD5] dark:border-[#3E3026] bg-[#EFECE6]/60 dark:bg-[#241C16] p-5"
                          >
                            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                              <div>
                                <div className="font-medium">
                                  {product?.titleEn ?? review.productId}
                                </div>
                                <div className="mt-1 text-xs text-[#66625C] dark:text-[#C5B6A2]">
                                  {review.author} · {review.location} · {review.date}
                                </div>
                                <div
                                  className="mt-2 flex"
                                  aria-label={`${review.rating} out of 5 stars`}
                                >
                                  {Array.from({ length: 5 }, (_, index) => (
                                    <Star
                                      key={index}
                                      className={`h-3.5 w-3.5 ${
                                        index < review.rating
                                          ? 'fill-[#C49A6C] text-[#C49A6C]'
                                          : 'text-[#D6D0C5] dark:text-[#4E3E31]'
                                      }`}
                                    />
                                  ))}
                                </div>
                                {review.comment && (
                                  <p className="mt-2 text-sm text-[#66625C] dark:text-[#C5B6A2]">
                                    {review.comment}
                                  </p>
                                )}
                              </div>
                              <div className="flex shrink-0 gap-2">
                                <button
                                  type="button"
                                  onClick={() => onModerateReview(review.id, 'approved')}
                                  className="bg-[#181818] px-3 py-2 text-xs font-medium text-white dark:bg-[#C49A6C] dark:text-[#1B1410]"
                                >
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onModerateReview(review.id, 'rejected')}
                                  className="border border-red-300 px-3 py-2 text-xs font-medium text-red-700 dark:text-red-300"
                                >
                                  Reject
                                </button>
                              </div>
                            </div>
                          </article>
                        );
                      })}
                  </div>
                )}
              </div>
            )}

            {/* ============================================================== */}
            {/* TAB 6: UNIQUE STANDOUT FEATURE — SHEET CUT-LIST & ETB MARGIN   */}
            {/* ============================================================== */}
            {activeTab === 'cutlist' && (
              <div className="space-y-6">
                {/* Planner Controls Header */}
                <div className="border border-[#E2DDD5] dark:border-[#3E3026] bg-[#EFECE6]/55 dark:bg-[#241C16] p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E2DDD5] dark:border-[#3E3026] pb-3">
                    <div>
                      <div className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#C49A6C]">
                        WORKSHOP PRODUCTION OPTIMIZER
                      </div>
                      <h2 className="font-serif text-2xl font-medium">
                        {lang === 'en'
                          ? '1.22m × 2.44m MDF Sheet Cut-List, Hardware BOM & ETB Margin'
                          : 'የ1.22×2.44ሜ MDF ቦርድ መቁረጫ፣ መለዋወጫ እና የትርፍ ስሌት'}
                      </h2>
                    </div>

                    <button
                      type="button"
                      onClick={handleCopyJobTicket}
                      className="inline-flex items-center gap-2 bg-[#181818] dark:bg-[#C49A6C] px-4 py-2.5 text-xs font-medium text-[#F7F5F0] dark:text-[#1B1410] hover:bg-[#C49A6C] hover:text-[#181818] transition-colors cursor-pointer shrink-0"
                    >
                      {ticketCopied ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>{lang === 'en' ? 'Job Ticket Copied' : 'ተቀድቷል'}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>{lang === 'en' ? 'Copy Workshop Job Ticket' : 'የዎርክሾፕ ትኬት ቅዳ'}</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                    <div>
                      <label className="block text-[11px] font-mono uppercase text-[#66625C] dark:text-[#C5B6A2] mb-1">
                        Source Order
                      </label>
                      <select
                        value={cutSourceOrderCode}
                        onChange={(e) => setCutSourceOrderCode(e.target.value)}
                        className="w-full border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#1B1410] px-3 py-2 text-xs focus:outline-none focus:border-[#C49A6C]"
                      >
                        <option value="manual">Manual Custom Specification</option>
                        {normalizedOrders.map((o) => (
                          <option key={o.orderCode} value={o.orderCode}>
                            {o.orderCode} — {o.customerName} ({o.areaM2} m²)
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-mono uppercase text-[#66625C] dark:text-[#C5B6A2] mb-1">
                        Category
                      </label>
                      <select
                        disabled={Boolean(activeCutOrder)}
                        value={effectiveCutCategory}
                        onChange={(e) => setCutCategory(e.target.value as ProductCategory)}
                        className="w-full border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#1B1410] px-3 py-2 text-xs disabled:opacity-70"
                      >
                        <option value="kitchen">Modern Kitchen Cabinets</option>
                        <option value="closet">Walk-in Closet</option>
                        <option value="tv-unit">Modern TV Unit</option>
                        <option value="open-bar">Open Bar</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-mono uppercase text-[#66625C] dark:text-[#C5B6A2] mb-1">
                        Surface Material
                      </label>
                      <select
                        disabled={Boolean(activeCutOrder)}
                        value={effectiveCutMaterial}
                        onChange={(e) => setCutMaterial(e.target.value as MaterialId)}
                        className="w-full border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#1B1410] px-3 py-2 text-xs disabled:opacity-70"
                      >
                        <option value="uv-gloss">UV Gloss (22,000 ETB/m²)</option>
                        <option value="mixed">Mixed Material (25,000 ETB/m²)</option>
                        <option value="matt-uv">Matt UV (25,500 ETB/m²)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-mono uppercase text-[#66625C] dark:text-[#C5B6A2] mb-1">
                        Area: <span className="text-[#181818] dark:text-[#F4EDE2]">{effectiveCutArea} m²</span>
                      </label>
                      <div className="flex items-center gap-3 pt-1">
                        <input
                          type="range"
                          disabled={Boolean(activeCutOrder)}
                          min={4}
                          max={40}
                          value={effectiveCutArea}
                          onChange={(e) => setCutAreaM2(Number(e.target.value))}
                          className="flex-1 accent-[#181818] dark:accent-[#C49A6C] disabled:opacity-60"
                        />
                        {!activeCutOrder && (
                          <button
                            type="button"
                            onClick={() => setCutIncludeVat((v) => !v)}
                            className="text-[11px] font-mono border border-[#E2DDD5] dark:border-[#3E3026] px-2 py-1 cursor-pointer"
                          >
                            {cutIncludeVat ? 'VAT 15%' : 'Excl. VAT'}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Cut-List SVG Nesting Visualizer + Hardware & Margin Breakdown */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  {/* Left: Interactive 1220x2440mm Sheet Nesting Blueprint */}
                  <div className="lg:col-span-7 border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#241C16] p-5 space-y-4">
                    <div className="flex items-center justify-between text-xs">
                      <div className="inline-flex items-center gap-2 font-mono uppercase tracking-wider text-[#C49A6C]">
                        <Ruler className="w-3.5 h-3.5" />
                        <span>1220mm × 2440mm CNC Nesting Pattern</span>
                      </div>
                      <span className="font-mono tabular-nums text-[#66625C] dark:text-[#C5B6A2]">
                        Yield: {cutMetrics.utilizationPct}% · 12% Kerf
                      </span>
                    </div>

                    <div className="border border-[#E2DDD5] dark:border-[#3E3026] bg-[#EFECE6]/55 dark:bg-[#16100C] p-3">
                      <svg
                        viewBox="0 0 610 310"
                        className="w-full h-auto"
                        role="img"
                        aria-label="1220mm by 2440mm MDF board cutting diagram"
                      >
                        {/* Outer 2440 x 1220 sheet frame */}
                        <rect
                          x="10"
                          y="10"
                          width="590"
                          height="290"
                          fill="#F7F5F0"
                          stroke="#C49A6C"
                          strokeWidth="1.5"
                        />
                        {/* Base side gables */}
                        <rect x="14" y="14" width="142" height="136" fill="#E6DFD3" stroke="#181818" strokeWidth="1" />
                        <text x="85" y="78" textAnchor="middle" fontSize="11" fill="#181818" fontFamily="monospace">
                          GABLE 720×560
                        </text>
                        <text x="85" y="94" textAnchor="middle" fontSize="9" fill="#66625C" fontFamily="monospace">
                          (×2 Base Sides)
                        </text>

                        <rect x="160" y="14" width="142" height="136" fill="#E6DFD3" stroke="#181818" strokeWidth="1" />
                        <text x="231" y="78" textAnchor="middle" fontSize="11" fill="#181818" fontFamily="monospace">
                          GABLE 720×560
                        </text>
                        <text x="231" y="94" textAnchor="middle" fontSize="9" fill="#66625C" fontFamily="monospace">
                          (×2 Upper Sides)
                        </text>

                        {/* Door Fronts (UV / Mixed / Matt UV color swatch) */}
                        <rect
                          x="306"
                          y="14"
                          width="136"
                          height="182"
                          fill={MATERIALS[effectiveCutMaterial].swatchHex}
                          stroke="#181818"
                          strokeWidth="1"
                        />
                        <text x="374" y="102" textAnchor="middle" fontSize="11" fill="#181818" fontFamily="monospace">
                          DOOR PANEL
                        </text>
                        <text x="374" y="118" textAnchor="middle" fontSize="9" fill="#4A453E" fontFamily="monospace">
                          716×447mm
                        </text>

                        <rect
                          x="446"
                          y="14"
                          width="136"
                          height="182"
                          fill={MATERIALS[effectiveCutMaterial].swatchHex}
                          stroke="#181818"
                          strokeWidth="1"
                        />
                        <text x="514" y="102" textAnchor="middle" fontSize="11" fill="#181818" fontFamily="monospace">
                          DOOR PANEL
                        </text>
                        <text x="514" y="118" textAnchor="middle" fontSize="9" fill="#4A453E" fontFamily="monospace">
                          716×447mm
                        </text>

                        {/* Shelves & Drawer Fronts */}
                        <rect x="14" y="154" width="288" height="70" fill="#D8C3A5" stroke="#181818" strokeWidth="1" />
                        <text x="158" y="193" textAnchor="middle" fontSize="11" fill="#181818" fontFamily="monospace">
                          SHELVES & BOTTOM DECK (864×540mm)
                        </text>

                        <rect x="14" y="228" width="142" height="68" fill="#C49A6C" stroke="#181818" strokeWidth="1" />
                        <text x="85" y="266" textAnchor="middle" fontSize="10" fill="#181818" fontFamily="monospace">
                          DRAWER FRONT A
                        </text>

                        <rect x="160" y="228" width="142" height="68" fill="#C49A6C" stroke="#181818" strokeWidth="1" />
                        <text x="231" y="266" textAnchor="middle" fontSize="10" fill="#181818" fontFamily="monospace">
                          DRAWER FRONT B
                        </text>

                        {/* Niche & Toe Kick */}
                        <rect x="306" y="200" width="276" height="52" fill="#EFECE6" stroke="#181818" strokeWidth="1" />
                        <text x="444" y="230" textAnchor="middle" fontSize="10" fill="#181818" fontFamily="monospace">
                          OAK NICHE BACKING / LED PLINTH
                        </text>

                        {/* Offcut / Saw Kerf Strip */}
                        <rect x="306" y="256" width="276" height="40" fill="#D6D0C5" stroke="#66625C" strokeDasharray="4 3" strokeWidth="1" />
                        <text x="444" y="280" textAnchor="middle" fontSize="9" fill="#66625C" fontFamily="monospace">
                          OFFCUT & SAW KERF ALLOWANCE (~12%)
                        </text>
                      </svg>
                    </div>

                    {/* Board Count Summary Row */}
                    <div className="grid grid-cols-3 border border-[#E2DDD5] dark:border-[#3E3026] divide-x divide-[#E2DDD5] dark:divide-[#3E3026]">
                      <div className="p-3">
                        <div className="text-[10px] font-mono uppercase text-[#66625C] dark:text-[#C5B6A2]">
                          Face / Door Boards
                        </div>
                        <div className="mt-1 font-mono text-xl font-medium tabular-nums">
                          {cutMetrics.frontSheets} <span className="text-xs font-normal">sheets</span>
                        </div>
                      </div>
                      <div className="p-3">
                        <div className="text-[10px] font-mono uppercase text-[#66625C] dark:text-[#C5B6A2]">
                          Carcass Boards
                        </div>
                        <div className="mt-1 font-mono text-xl font-medium tabular-nums">
                          {cutMetrics.carcassSheets} <span className="text-xs font-normal">sheets</span>
                        </div>
                      </div>
                      <div className="p-3">
                        <div className="text-[10px] font-mono uppercase text-[#66625C] dark:text-[#C5B6A2]">
                          Total Standard Sheets
                        </div>
                        <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-[#C49A6C]">
                          {cutMetrics.totalSheets} <span className="text-xs font-normal">pcs</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Right: Hardware BOM & Workshop ETB Margin Table */}
                  <div className="lg:col-span-5 space-y-5">
                    <div className="border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#241C16] p-5 space-y-3">
                      <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#C49A6C]">
                        <Layers className="w-3.5 h-3.5" />
                        <span>Hardware & Lighting BOM</span>
                      </div>

                      <div className="divide-y divide-[#E2DDD5] dark:divide-[#3E3026] text-xs">
                        <div className="py-2 flex items-center justify-between">
                          <span className="text-[#66625C] dark:text-[#C5B6A2]">
                            Soft-Close Concealed Hinges
                          </span>
                          <span className="font-mono font-medium tabular-nums">
                            {cutMetrics.hingesCount} pcs
                          </span>
                        </div>
                        <div className="py-2 flex items-center justify-between">
                          <span className="text-[#66625C] dark:text-[#C5B6A2]">
                            Telescopic Drawer Runners
                          </span>
                          <span className="font-mono font-medium tabular-nums">
                            {cutMetrics.drawerRunners} pairs
                          </span>
                        </div>
                        <div className="py-2 flex items-center justify-between">
                          <span className="text-[#66625C] dark:text-[#C5B6A2]">
                            Handleless Gola Aluminum Profile
                          </span>
                          <span className="font-mono font-medium tabular-nums">
                            {cutMetrics.golaMeters} m
                          </span>
                        </div>
                        <div className="py-2 flex items-center justify-between">
                          <span className="text-[#66625C] dark:text-[#C5B6A2]">
                            2mm PVC Edge-Banding
                          </span>
                          <span className="font-mono font-medium tabular-nums">
                            {cutMetrics.edgeBandMeters} m
                          </span>
                        </div>
                        <div className="py-2 flex items-center justify-between">
                          <span className="text-[#66625C] dark:text-[#C5B6A2]">
                            3000K Recessed LED Strip
                          </span>
                          <span className="font-mono font-medium tabular-nums">
                            {cutMetrics.ledMeters} m
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="border border-[#181818] dark:border-[#C49A6C] bg-[#EFECE6]/60 dark:bg-[#1B1410] p-5 space-y-3">
                      <div className="text-xs font-mono uppercase tracking-wider text-[#C49A6C]">
                        Workshop Financial Margin (ETB)
                      </div>

                      <div className="divide-y divide-[#E2DDD5] dark:divide-[#3E3026] text-xs">
                        <div className="py-2 flex items-center justify-between">
                          <span className="text-[#66625C] dark:text-[#C5B6A2]">
                            Client Revenue (Excl. VAT)
                          </span>
                          <span className="font-mono font-medium tabular-nums">
                            {formatEtb(cutMetrics.grossExclVat)} ETB
                          </span>
                        </div>
                        <div className="py-2 flex items-center justify-between">
                          <span className="text-[#66625C] dark:text-[#C5B6A2]">
                            MDF & Blockboard Sheets
                          </span>
                          <span className="font-mono tabular-nums text-[#B45309] dark:text-[#E5B887]">
                            −{formatEtb(cutMetrics.boardCostEtb)} ETB
                          </span>
                        </div>
                        <div className="py-2 flex items-center justify-between">
                          <span className="text-[#66625C] dark:text-[#C5B6A2]">
                            Hardware, Edge & 3000K LED
                          </span>
                          <span className="font-mono tabular-nums text-[#B45309] dark:text-[#E5B887]">
                            −{formatEtb(cutMetrics.hardwareCostEtb)} ETB
                          </span>
                        </div>
                        <div className="py-2 flex items-center justify-between">
                          <span className="text-[#66625C] dark:text-[#C5B6A2]">
                            Workshop CNC & Joinery Labor
                          </span>
                          <span className="font-mono tabular-nums text-[#B45309] dark:text-[#E5B887]">
                            −{formatEtb(cutMetrics.workshopLaborEtb)} ETB
                          </span>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-[#181818]/20 dark:border-[#C49A6C]/30 flex items-baseline justify-between">
                        <div>
                          <div className="text-[11px] font-mono uppercase text-[#66625C] dark:text-[#C5B6A2]">
                            Estimated Net Margin
                          </div>
                          <div className="font-mono text-2xl font-semibold tabular-nums text-[#15803D] dark:text-[#4ADE80]">
                            {formatEtb(cutMetrics.netMarginEtb)} ETB
                          </div>
                        </div>
                        <div className="text-right font-mono">
                          <div className="text-xs text-[#66625C] dark:text-[#C5B6A2]">Margin Rate</div>
                          <div className="text-xl font-semibold tabular-nums text-[#181818] dark:text-[#F4EDE2]">
                            {cutMetrics.marginPct}%
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
