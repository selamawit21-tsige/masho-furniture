import closetExteriorImg from '../assets/images/closet_exterior_masho_1795693396468.jpg';
import closetAfterImg from '../assets/images/closet_after_opened_1795695559363.jpg';
import tvunitBeforeImg from '../assets/images/tvunit_before_bare_1795695559019.jpg';
import tvunitAfterImg from '../assets/images/tvunit_exterior_masho_1795693396066.jpg';
import openbarBeforeImg from '../assets/images/openbar_before_unlit_1795695559491.jpg';
import openbarAfterImg from '../assets/images/openbar_exterior_masho_1795693397158.jpg';
import type { CompletedWorkItem } from '../utils/worksStorage';

export type Language = 'en' | 'am';

export type ProductCategory = 'kitchen' | 'closet' | 'tv-unit' | 'open-bar';
export type KitchenLayout = 'straight' | 'l-shaped' | 'u-shaped';
export type MaterialId = 'mixed' | 'uv-gloss' | 'matt-uv';

export interface MaterialSpec {
  id: MaterialId;
  nameEn: string;
  nameAm: string;
  subtitleEn: string;
  subtitleAm: string;
  descriptionEn: string;
  descriptionAm: string;
  priceExclVat: number;
  priceInclVat: number;
  finishBadgeEn?: string;
  finishBadgeAm?: string;
  image: string;
  swatchHex: string;
  accentHex: string;
  highlightsEn: string[];
  highlightsAm: string[];
}

export type ProductStockStatus = 'active' | 'made-to-order' | 'archived';

export type OrderStatus = 'new' | 'measurement' | 'fabrication' | 'ready' | 'installed';

export interface OrderChecklistState {
  laserMeasured: boolean;
  appliancesVerified: boolean;
  depositReceived: boolean;
  qcPassed: boolean;
  installedSigned: boolean;
}

export const DEFAULT_ORDER_CHECKLIST: OrderChecklistState = {
  laserMeasured: false,
  appliancesVerified: false,
  depositReceived: false,
  qcPassed: false,
  installedSigned: false,
};

export interface CatalogProduct {
  id: string;
  category: ProductCategory;
  catalogPage: string;
  layout?: KitchenLayout;
  material: MaterialId;
  titleEn: string;
  titleAm: string;
  categoryLabelEn: string;
  categoryLabelAm: string;
  materialLabelEn: string;
  materialLabelAm: string;
  exteriorImage: string;
  interiorImage: string;
  recommendedAreaM2: number;
  dimensionsSummaryEn: string;
  dimensionsSummaryAm: string;
  featuresEn: string[];
  featuresAm: string[];
  baseRating: number;
  baseReviewCount: number;
  status?: ProductStockStatus;
}

export interface ProductReview {
  id: string;
  productId: string;
  author: string;
  location: string;
  rating: number;
  comment: string;
  date: string;
}

export interface CustomOrderRecord {
  orderCode: string;
  createdAt: string;
  customerName: string;
  phone: string;
  subCity: string;
  preferredDate: string;
  category: ProductCategory;
  layout: KitchenLayout;
  material: MaterialId;
  areaM2: number;
  includeVat: boolean;
  estimatedTotalEtb: number;
  notes: string;
  status?: OrderStatus;
  assignedTeam?: string;
  depositPaidEtb?: number;
  checklist?: OrderChecklistState;
  workshopNotes?: string;
  source?: 'order-page' | 'footer-appointment' | 'admin-manual';
}

export function normalizeOrderRecord(order: CustomOrderRecord): CustomOrderRecord {
  return {
    ...order,
    status: order.status ?? 'new',
    assignedTeam: order.assignedTeam ?? 'Unassigned',
    depositPaidEtb: order.depositPaidEtb ?? 0,
    checklist: {
      ...DEFAULT_ORDER_CHECKLIST,
      ...(order.checklist ?? {}),
    },
    workshopNotes: order.workshopNotes ?? '',
    source: order.source ?? 'order-page',
  };
}

export const CATEGORY_INFO: Record<
  ProductCategory,
  {
    id: ProductCategory;
    index: string;
    nameEn: string;
    nameAm: string;
    taglineEn: string;
    taglineAm: string;
    defaultAreaM2: number;
    heroImage: string;
  }
> = {
  kitchen: {
    id: 'kitchen',
    index: '01.',
    nameEn: 'Modern Kitchen Cabinets',
    nameAm: 'ዘመናዊ የኪችን ካቢኔቶች',
    taglineEn: 'Ergonomic Straight, L-Shaped, and U-Shaped kitchens built for daily durability.',
    taglineAm: 'ውበትን ከጥንካሬ ጋር ያጣመሩ ዘመናዊ ዲዛይኖች።',
    defaultAreaM2: 12,
    heroImage: '/assets/catalog/straight_mixed_ext.jpg',
  },
  closet: {
    id: 'closet',
    index: '02.',
    nameEn: 'Elegant Walk-in Closets',
    nameAm: 'ዘመናዊ የልብስ ማስቀመጫዎች',
    taglineEn: 'Tailored wardrobes with smoked glass bays, hanging rails, and organizer drawers.',
    taglineAm: 'ልብሶችዎን በሥርዓት እና በውበት የሚያስቀምጡባቸው ቁምሳጥኖች።',
    defaultAreaM2: 14,
    heroImage: closetExteriorImg,
  },
  'tv-unit': {
    id: 'tv-unit',
    index: '03.',
    nameEn: 'Modern TV Units',
    nameAm: 'ዘመናዊ የቲቪ ዩኒቶች',
    taglineEn: 'Fluted oak media walls, floating consoles, and illuminated glass living displays.',
    taglineAm: 'ለሳሎንዎ ልዩ ማዕከላዊ ውበት የሚሰጡ የቲቪ ዩኒቶች።',
    defaultAreaM2: 8,
    heroImage: tvunitAfterImg,
  },
  'open-bar': {
    id: 'open-bar',
    index: '04.',
    nameEn: 'Stylish Open Bars',
    nameAm: 'ዘመናዊ ክፍት ባሮች',
    taglineEn: 'Warm LED-lit oak bottle niches, stemware vitrines, and hosting bar counters.',
    taglineAm: 'እንግዶችዎን በኩራት ለማስተናገድ የተነደፉ ክፍት ባሮች።',
    defaultAreaM2: 7,
    heroImage: openbarAfterImg,
  },
};

export const MATERIALS: Record<MaterialId, MaterialSpec> = {
  'uv-gloss': {
    id: 'uv-gloss',
    nameEn: 'UV MDF',
    nameAm: 'ዩቪ ኤምዲኤፍ',
    subtitleEn: 'Gloss finish',
    subtitleAm: 'አንጸባራቂ ገጽታ',
    descriptionEn:
      'High-clarity lacquered UV MDF panels in warm alabaster cream that reflect natural Addis Ababa daylight and brighten kitchens, wardrobes, and living spaces.',
    descriptionAm:
      'የተፈጥሮ ብርሃንን የሚያንጸባርቁ እና ለዘመናዊ ኩሽናዎች እና ቁምሳጥኖች ንጹህ ብሩህ ገጽታ የሚሰጡ አንጸባራቂ ዩቪ ኤምዲኤፍ ፓነሎች።',
    priceExclVat: 22000,
    priceInclVat: 25300,
    image: '/assets/catalog/material_uv_gloss.jpg',
    swatchHex: '#EDE7DC',
    accentHex: '#C49A6C',
    highlightsEn: [
      'Mirror-smooth high-gloss UV coating',
      'Easy-wipe surface resistant to daily wear',
      'Integrated recessed oak LED display niche',
    ],
    highlightsAm: [
      'ለስላሳ እና አንጸባራቂ ዩቪ ሽፋን',
      'ለዕለታዊ ጽዳት ቀላል እና ዘላቂ ገጽታ',
      'የተቀናጀ የኦክ እንጨት የኤልኢዲ ማሳያ ክፍል',
    ],
  },
  mixed: {
    id: 'mixed',
    nameEn: 'Mixed Material',
    nameAm: 'ድብልቅ ማቴሪያል',
    subtitleEn: 'UV or matt MDF with blockboard',
    subtitleAm: 'ዩቪ ወይም ማት ኤምዲኤፍ ከብሎክቦርድ ጋር',
    descriptionEn:
      'Our architectural signature pairing UV or matt MDF fronts with solid blockboard structural framing, black-framed smoked glass vitrines, and warm oak LED niches.',
    descriptionAm:
      'ዩቪ ወይም ማት ኤምዲኤፍን ከብሎክቦርድ መዋቅር፣ ጥቁር ፍሬም ካለው የመስታወት ካቢኔት እና ከኦክ ኤልኢዲ መብራት ጋር ያጣመረ ልዩ ዲዛይን።',
    priceExclVat: 25000,
    priceInclVat: 28750,
    finishBadgeEn: 'Most Popular',
    finishBadgeAm: 'በብዛት ተመራጭ',
    image: '/assets/catalog/material_mixed.jpg',
    swatchHex: '#E5DFD3',
    accentHex: '#B88958',
    highlightsEn: [
      'Structural blockboard core for enduring rigidity',
      'Black-framed illuminated glass display cabinetry',
      'Warm Honey Oak recessed shelving & integrated LEDs',
    ],
    highlightsAm: [
      'ለጠንካራ መዋቅር የሚውል የብሎክቦርድ ኮር',
      'ጥቁር ፍሬም ያለው የመስታወት እና የብርሃን ካቢኔት',
      'ሞቅ ያለ የኦክ እንጨት መደርደሪያ እና ኤልኢዲ',
    ],
  },
  'matt-uv': {
    id: 'matt-uv',
    nameEn: 'Matt UV MDF',
    nameAm: 'ማት ዩቪ ኤምዲኤፍ',
    subtitleEn: 'Matt finish',
    subtitleAm: 'ማት ገጽታ',
    descriptionEn:
      'Velvety anti-fingerprint Matt UV MDF surfaces engineered for quiet architectural luxury, subtle light diffusion, and refined handleless minimalism.',
    descriptionAm:
      'የጣት አሻራ የማይቀርበት፣ ለስላሳ እና ዘመናዊ የሆነ ማት ዩቪ ኤምዲኤፍ ገጽታ ለተረጋጋ የቤት ውስጥ ውበት።',
    priceExclVat: 25500,
    priceInclVat: 29325,
    image: '/assets/catalog/material_matt_uv.jpg',
    swatchHex: '#DFD9CE',
    accentHex: '#9D7B56',
    highlightsEn: [
      'Anti-fingerprint velvet-touch UV matt finish',
      'Seamless handleless Gola profile channels',
      'Full-height architectural cabinetry framing',
    ],
    highlightsAm: [
      'የጣት አሻራ የማይተው ለስላሳ ማት ገጽታ',
      'እጀታ አልባ ዘመናዊ የካቢኔት መክፈቻ',
      'ሙሉ ቁመት ያለው ዘመናዊ መዋቅር',
    ],
  },
};

export const CATALOG_PRODUCTS: CatalogProduct[] = [
  // --- MODERN KITCHEN CABINETS (9 configurations from PDF) ---
  {
    id: 'straight-mixed',
    category: 'kitchen',
    catalogPage: '07',
    layout: 'straight',
    material: 'mixed',
    titleEn: 'Addis Linear Kitchen — Mixed Material',
    titleAm: 'ቀጥተኛ ኪችን — ድብልቅ ማቴሪያል',
    categoryLabelEn: 'Straight Kitchen',
    categoryLabelAm: 'ቀጥተኛ ኪችን',
    materialLabelEn: 'Mixed Material',
    materialLabelAm: 'ድብልቅ ማቴሪያል',
    exteriorImage: '/assets/catalog/straight_mixed_ext.jpg',
    interiorImage: '/assets/catalog/straight_mixed_int.jpg',
    recommendedAreaM2: 10,
    dimensionsSummaryEn: '3.6m – 4.8m linear wall span · 2.6m full-height',
    dimensionsSummaryAm: '3.6ሜ – 4.8ሜ ቀጥተኛ ስፋት · 2.6ሜ ሙሉ ቁመት',
    featuresEn: [
      'Black-framed illuminated glass upper display',
      'Tall double-oven tower & vertical oak LED niche',
      'Under-sink plumbing clearance & deep pot drawers',
    ],
    featuresAm: [
      'ጥቁር ፍሬም ያለው የመስታወት እና የብርሃን ካቢኔት',
      'ድርብ ምድጃ ማማ እና የኦክ እንጨት ኤልኢዲ መደርደሪያ',
      'ለሲንክ ቧንቧ የተዘጋጀ ክፍት ቦታ እና ጥልቅ መሳቢያዎች',
    ],
    baseRating: 4.9,
    baseReviewCount: 24,
  },
  {
    id: 'straight-uv-gloss',
    category: 'kitchen',
    catalogPage: '08',
    layout: 'straight',
    material: 'uv-gloss',
    titleEn: 'Addis Linear Kitchen — UV MDF Gloss',
    titleAm: 'ቀጥተኛ ኪችን — ዩቪ ኤምዲኤፍ',
    categoryLabelEn: 'Straight Kitchen',
    categoryLabelAm: 'ቀጥተኛ ኪችን',
    materialLabelEn: 'UV MDF Gloss',
    materialLabelAm: 'ዩቪ ኤምዲኤፍ',
    exteriorImage: '/assets/catalog/straight_uv_gloss_ext.jpg',
    interiorImage: '/assets/catalog/straight_uv_gloss_int.jpg',
    recommendedAreaM2: 9,
    dimensionsSummaryEn: '3.2m – 4.5m linear wall span · 2.6m full-height',
    dimensionsSummaryAm: '3.2ሜ – 4.5ሜ ቀጥተኛ ስፋት · 2.6ሜ ሙሉ ቁመት',
    featuresEn: [
      'High-gloss cream UV MDF reflective fronts',
      'Integrated pantry shelving & cutlery oak organizer',
      'Recessed warm LED under-cabinet task strip',
    ],
    featuresAm: [
      'ብርሃን የሚያንጸባርቅ ክሬም ዩቪ ኤምዲኤፍ በሮች',
      'የተቀናጀ የምግብ ማከማቻ እና የኦክ መሳቢያ',
      'ከካቢኔት በታች የተገጠመ ሞቅ ያለ ኤልኢዲ መብራት',
    ],
    baseRating: 4.7,
    baseReviewCount: 18,
  },
  {
    id: 'straight-matt-uv',
    category: 'kitchen',
    catalogPage: '09',
    layout: 'straight',
    material: 'matt-uv',
    titleEn: 'Addis Linear Kitchen — Matt UV MDF',
    titleAm: 'ቀጥተኛ ኪችን — ማት ዩቪ ኤምዲኤፍ',
    categoryLabelEn: 'Straight Kitchen',
    categoryLabelAm: 'ቀጥተኛ ኪችን',
    materialLabelEn: 'Matt UV MDF',
    materialLabelAm: 'ማት ዩቪ ኤምዲኤፍ',
    exteriorImage: '/assets/catalog/straight_matt_uv_ext.jpg',
    interiorImage: '/assets/catalog/straight_matt_uv_int.jpg',
    recommendedAreaM2: 10,
    dimensionsSummaryEn: '3.6m – 4.8m linear wall span · 2.6m full-height',
    dimensionsSummaryAm: '3.6ሜ – 4.8ሜ ቀጥተኛ ስፋት · 2.6ሜ ሙሉ ቁመት',
    featuresEn: [
      'Silky anti-fingerprint Matt UV MDF cabinetry',
      'Double-stack deep drawers & vertical spice niche',
      'Clean white internal carcass shelving layout',
    ],
    featuresAm: [
      'የጣት አሻራ የማይዝ ማት ዩቪ ኤምዲኤፍ ካቢኔቶች',
      'ድርብ ጥልቅ መሳቢያዎች እና የኦክ መደርደሪያ',
      'ንጹህ ነጭ የውስጥ መደርደሪያ አደረጃጀት',
    ],
    baseRating: 4.8,
    baseReviewCount: 15,
  },
  {
    id: 'l-shaped-mixed',
    category: 'kitchen',
    catalogPage: '10',
    layout: 'l-shaped',
    material: 'mixed',
    titleEn: 'Bole Corner Kitchen — Mixed Material',
    titleAm: 'ኤል-ቅርጽ ኪችን — ድብልቅ ማቴሪያል',
    categoryLabelEn: 'L-Shaped Kitchen',
    categoryLabelAm: 'ቅርጽ ኪችን (L)',
    materialLabelEn: 'Mixed Material',
    materialLabelAm: 'ድብልቅ ማቴሪያል',
    exteriorImage: '/assets/catalog/l_shaped_mixed_ext.jpg',
    interiorImage: '/assets/catalog/l_shaped_mixed_int.jpg',
    recommendedAreaM2: 14,
    dimensionsSummaryEn: '3.8m × 2.8m corner return · 2.6m full-height',
    dimensionsSummaryAm: '3.8ሜ × 2.8ሜ ማዕዘን · 2.6ሜ ሙሉ ቁመት',
    featuresEn: [
      '360° rotating lower corner carousel storage',
      'Glass-front black aluminum upper showcase',
      'Blockboard structural framing with warm oak LEDs',
    ],
    featuresAm: [
      '360° የሚሽከረከር የታችኛው ማዕዘን ማከማቻ',
      'ጥቁር የአሉሚኒየም መስታወት የላይ ካቢኔት',
      'ጠንካራ የብሎክቦርድ መዋቅር ከኦክ ኤልኢዲ ጋር',
    ],
    baseRating: 4.9,
    baseReviewCount: 31,
  },
  {
    id: 'l-shaped-uv-gloss',
    category: 'kitchen',
    catalogPage: '11',
    layout: 'l-shaped',
    material: 'uv-gloss',
    titleEn: 'Bole Corner Kitchen — UV MDF Gloss',
    titleAm: 'ኤል-ቅርጽ ኪችን — ዩቪ ኤምዲኤፍ',
    categoryLabelEn: 'L-Shaped Kitchen',
    categoryLabelAm: 'ቅርጽ ኪችን (L)',
    materialLabelEn: 'UV MDF Gloss',
    materialLabelAm: 'ዩቪ ኤምዲኤፍ',
    exteriorImage: '/assets/catalog/l_shaped_uv_gloss_ext.jpg',
    interiorImage: '/assets/catalog/l_shaped_uv_gloss_int.jpg',
    recommendedAreaM2: 13,
    dimensionsSummaryEn: '3.5m × 2.6m corner return · 2.6m full-height',
    dimensionsSummaryAm: '3.5ሜ × 2.6ሜ ማዕዘን · 2.6ሜ ሙሉ ቁመት',
    featuresEn: [
      'Lustrous cream gloss corner cabinetry',
      'Two-tier corner carousel & tall oven housing',
      'Open oak display rail spanning both walls',
    ],
    featuresAm: [
      'አንጸባራቂ ክሬም ዩቪ ኤምዲኤፍ የማዕዘን ካቢኔት',
      'ባለ ሁለት ደረጃ የማዕዘን ማዞሪያ እና የምድጃ ቦታ',
      'ሁለቱንም ግድግዳዎች የሚያገናኝ የኦክ መደርደሪያ',
    ],
    baseRating: 4.6,
    baseReviewCount: 14,
  },
  {
    id: 'l-shaped-matt-uv',
    category: 'kitchen',
    catalogPage: '12',
    layout: 'l-shaped',
    material: 'matt-uv',
    titleEn: 'Bole Corner Kitchen — Matt UV MDF',
    titleAm: 'ኤል-ቅርጽ ኪችን — ማት ዩቪ ኤምዲኤፍ',
    categoryLabelEn: 'L-Shaped Kitchen',
    categoryLabelAm: 'ቅርጽ ኪችን (L)',
    materialLabelEn: 'Matt UV MDF',
    materialLabelAm: 'ማት ዩቪ ኤምዲኤፍ',
    exteriorImage: '/assets/catalog/l_shaped_matt_uv_ext.jpg',
    interiorImage: '/assets/catalog/l_shaped_matt_uv_int.jpg',
    recommendedAreaM2: 14,
    dimensionsSummaryEn: '3.8m × 2.8m corner return · 2.6m full-height',
    dimensionsSummaryAm: '3.8ሜ × 2.8ሜ ማዕዘን · 2.6ሜ ሙሉ ቁመት',
    featuresEn: [
      'Seamless architectural matt doors across corner',
      'Rotating blind-corner carousel & deep drawers',
      'Integrated tall refrigerator & pantry surround',
    ],
    featuresAm: [
      'ወጥ የሆነ ማት ገጽታ ያለው የማዕዘን ዲዛይን',
      'የሚሽከረከር የማዕዘን መደርደሪያ እና ጥልቅ መሳቢያ',
      'ለፍሪጅ እና ለምግብ ማከማቻ የተቀናጀ ቦታ',
    ],
    baseRating: 4.8,
    baseReviewCount: 21,
  },
  {
    id: 'u-shaped-mixed',
    category: 'kitchen',
    catalogPage: '13',
    layout: 'u-shaped',
    material: 'mixed',
    titleEn: 'Entoto Atelier Kitchen — Mixed Material',
    titleAm: 'ዩ-ቅርጽ ኪችን — ድብልቅ ማቴሪያል',
    categoryLabelEn: 'U-Shaped Kitchen',
    categoryLabelAm: 'ቅርጽ ኪችን (U)',
    materialLabelEn: 'Mixed Material',
    materialLabelAm: 'ድብልቅ ማቴሪያል',
    exteriorImage: '/assets/catalog/u_shaped_mixed_ext.jpg',
    interiorImage: '/assets/catalog/u_shaped_mixed_int.jpg',
    recommendedAreaM2: 19,
    dimensionsSummaryEn: '3.4m × 4.2m × 3.4m wrap-around · 2.6m height',
    dimensionsSummaryAm: '3.4ሜ × 4.2ሜ × 3.4ሜ ዙሪያ · 2.6ሜ ቁመት',
    featuresEn: [
      'Three-wall culinary workflow with symmetrical storage',
      'Wide black-framed glass showcase with oak backing',
      'Dedicated sink, prep, cooking, and refrigeration zones',
    ],
    featuresAm: [
      'በሶስት ግድግዳዎች የተዘረጋ ሰፊ የስራ እና የማከማቻ ቦታ',
      'ሰፊ ጥቁር መስታወት ካቢኔት ከኦክ የጀርባ ሰሌዳ ጋር',
      'ለማጠብ፣ ለማዘጋጀት እና ለማብሰል የተለዩ ዞኖች',
    ],
    baseRating: 5.0,
    baseReviewCount: 19,
  },
  {
    id: 'u-shaped-uv-gloss',
    category: 'kitchen',
    catalogPage: '14',
    layout: 'u-shaped',
    material: 'uv-gloss',
    titleEn: 'Entoto Atelier Kitchen — UV MDF Gloss',
    titleAm: 'ዩ-ቅርጽ ኪችን — ዩቪ ኤምዲኤፍ',
    categoryLabelEn: 'U-Shaped Kitchen',
    categoryLabelAm: 'ቅርጽ ኪችን (U)',
    materialLabelEn: 'UV MDF Gloss',
    materialLabelAm: 'ዩቪ ኤምዲኤፍ',
    exteriorImage: '/assets/catalog/u_shaped_uv_gloss_ext.jpg',
    interiorImage: '/assets/catalog/u_shaped_uv_gloss_int.jpg',
    recommendedAreaM2: 18,
    dimensionsSummaryEn: '3.2m × 4.0m × 3.2m wrap-around · 2.6m height',
    dimensionsSummaryAm: '3.2ሜ × 4.0ሜ × 3.2ሜ ዙሪያ · 2.6ሜ ቁመት',
    featuresEn: [
      'Continuous glossy cream UV doors on three wings',
      'Wrap-around oak open-shelf gallery with LED wash',
      'Maximum base & upper shelving storage volume',
    ],
    featuresAm: [
      'በሶስቱም ክንፎች ላይ የሚያንጸባርቅ ዩቪ ኤምዲኤፍ',
      'በሶስቱም ጎን የሚዞር የኦክ ኤልኢዲ መደርደሪያ',
      'ከፍተኛ የታችኛው እና የላይኛው ማከማቻ አቅም',
    ],
    baseRating: 4.8,
    baseReviewCount: 12,
  },
  {
    id: 'u-shaped-matt-uv',
    category: 'kitchen',
    catalogPage: '15',
    layout: 'u-shaped',
    material: 'matt-uv',
    titleEn: 'Entoto Atelier Kitchen — Matt UV MDF',
    titleAm: 'ዩ-ቅርጽ ኪችን — ማት ዩቪ ኤምዲኤፍ',
    categoryLabelEn: 'U-Shaped Kitchen',
    categoryLabelAm: 'ቅርጽ ኪችን (U)',
    materialLabelEn: 'Matt UV MDF',
    materialLabelAm: 'ማት ዩቪ ኤምዲኤፍ',
    exteriorImage: '/assets/catalog/u_shaped_matt_uv_ext.jpg',
    interiorImage: '/assets/catalog/u_shaped_matt_uv_int.jpg',
    recommendedAreaM2: 19,
    dimensionsSummaryEn: '3.4m × 4.2m × 3.4m wrap-around · 2.6m height',
    dimensionsSummaryAm: '3.4ሜ × 4.2ሜ × 3.4ሜ ዙሪያ · 2.6ሜ ቁመት',
    featuresEn: [
      'Architectural velvet-matt cream finish throughout',
      'Dual-wing base drawer bays & sink plumbing bay',
      'Built-in oven tower & recessed LED oak display',
    ],
    featuresAm: [
      'ሙሉ በሙሉ ለስላሳ ማት ክሬም ገጽታ',
      'በሁለቱም ጎን ያሉ ጥልቅ መሳቢያዎች እና ንጹህ መደርደሪያ',
      'አብሮ የተሰራ የምድጃ ማማ እና የኦክ ኤልኢዲ መብራት',
    ],
    baseRating: 4.9,
    baseReviewCount: 16,
  },

  // --- ELEGANT WALK-IN CLOSETS ---
  {
    id: 'closet-suite-mixed',
    category: 'closet',
    catalogPage: '17',
    material: 'mixed',
    titleEn: 'Luxe Dressing Suite — Walk-in Closet',
    titleAm: 'ዘመናዊ የልብስ ማስቀመጫ — ድብልቅ ማቴሪያል',
    categoryLabelEn: 'Walk-in Closet',
    categoryLabelAm: 'የልብስ ማስቀመጫ',
    materialLabelEn: 'Mixed Material',
    materialLabelAm: 'ድብልቅ ማቴሪያል',
    exteriorImage: closetExteriorImg,
    interiorImage: closetAfterImg,
    recommendedAreaM2: 14,
    dimensionsSummaryEn: '3.6m – 5.2m modular wall · 2.6m ceiling fit',
    dimensionsSummaryAm: '3.6ሜ – 5.2ሜ ስፋት · 2.6ሜ ሙሉ ቁመት',
    featuresEn: [
      'Closed exterior doors open to full internal hanging & shelving bays',
      'Black-framed smoked glass vitrines with integrated LED rails',
      'Pull-out oak trouser, watch, and shoe storage compartments',
    ],
    featuresAm: [
      'ዝግ በሮች ሲከፈቱ የተደራጀ የልብስ ማንጠልጠያ እና መደርደሪያ ያሳያሉ',
      'ጥቁር ፍሬም የመስታወት በር ከኤልኢዲ መብራት ጋር',
      'ተንሸራታች የኦክ መሳቢያዎች እና የጫማ ማስቀመጫ ክፍሎች',
    ],
    baseRating: 4.9,
    baseReviewCount: 19,
  },

  // --- MODERN TV UNITS ---
  {
    id: 'tvunit-fluted-oak',
    category: 'tv-unit',
    catalogPage: '18',
    material: 'mixed',
    titleEn: 'Addis Living Wall — Modern TV Unit',
    titleAm: 'ዘመናዊ የቲቪ ዩኒት — የሳሎን ግድግዳ',
    categoryLabelEn: 'Modern TV Unit',
    categoryLabelAm: 'ዘመናዊ የቲቪ ዩኒት',
    materialLabelEn: 'Mixed Material',
    materialLabelAm: 'ድብልቅ ማቴሪያል',
    exteriorImage: tvunitBeforeImg,
    interiorImage: tvunitAfterImg,
    recommendedAreaM2: 8,
    dimensionsSummaryEn: '3.0m – 4.2m media wall · Floating console + vitrine',
    dimensionsSummaryAm: '3.0ሜ – 4.2ሜ ስፋት · ተንሳፋፊ ኮንሶል እና የመስታወት ካቢኔት',
    featuresEn: [
      'Bare plastered wall transformed with custom fluted Honey Oak paneling',
      'Handleless floating console with concealed media cable routing',
      'Illuminated black-framed glass vitrine with warm 3000K LED strips',
    ],
    featuresAm: [
      'ባዶው ግድግዳ በተቀረጸ የኦክ እንጨት ዲዛይን የተዋበ',
      'እጀታ አልባ ተንሳፋፊ ኮንሶል እና የተደበቀ የኬብል መስመር',
      'በ3000K ኤልኢዲ መብራት የደመቀ የመስታወት ማሳያ',
    ],
    baseRating: 4.9,
    baseReviewCount: 22,
  },

  // --- STYLISH OPEN BARS ---
  {
    id: 'openbar-atelier',
    category: 'open-bar',
    catalogPage: '19',
    material: 'mixed',
    titleEn: 'Bole Hosting Atelier — Stylish Open Bar',
    titleAm: 'ዘመናዊ ክፍት ባር — የመስተንግዶ ቦታ',
    categoryLabelEn: 'Stylish Open Bar',
    categoryLabelAm: 'ዘመናዊ ክፍት ባር',
    materialLabelEn: 'Mixed Material',
    materialLabelAm: 'ድብልቅ ማቴሪያል',
    exteriorImage: openbarBeforeImg,
    interiorImage: openbarAfterImg,
    recommendedAreaM2: 7,
    dimensionsSummaryEn: '2.4m – 3.4m hosting bar + lit oak back wall',
    dimensionsSummaryAm: '2.4ሜ – 3.4ሜ የባር ጠረጴዛ እና የኋላ ማሳያ',
    featuresEn: [
      'Plain unlit plaster recess transformed with warm LED-lit Honey Oak niches',
      'Black-framed fluted glass upper cabinets for wine & stemware',
      'Matte alabaster lower cabinetry built for effortless hosting',
    ],
    featuresAm: [
      'ያልተሰራው ክፍት ቦታ በኦክ እንጨት እና በ3000K ኤልኢዲ መብራት የደመቀ',
      'ጥቁር ፍሬም ያለው የመስታወት ብርጭቆ እና ጠርሙስ ማስቀመጫ',
      'ለመስተንግዶ የተመቻቸ ዘመናዊ የባር ካቢኔት',
    ],
    baseRating: 5.0,
    baseReviewCount: 17,
  },
];

// Keep backward compatibility alias
export const KITCHEN_PRODUCTS = CATALOG_PRODUCTS;

export const INITIAL_REVIEWS: ProductReview[] = [
  {
    id: 'rev-1',
    productId: 'l-shaped-mixed',
    author: 'Dawit Bekele',
    location: 'Bole Rwanda, Addis Ababa',
    rating: 5,
    comment:
      'The corner carousel and warm LED oak niche transformed our apartment kitchen. Exact on-site measurement made the fit seamless.',
    date: '2026-09-14',
  },
  {
    id: 'rev-2',
    productId: 'closet-suite-mixed',
    author: 'Bethelhem Alemu',
    location: 'Old Airport, Addis Ababa',
    rating: 5,
    comment:
      'MASHO built our master walk-in closet with smoked glass doors and LED hanging rails—everything stays organized effortlessly.',
    date: '2026-10-08',
  },
  {
    id: 'rev-3',
    productId: 'tvunit-fluted-oak',
    author: 'Yohannes Mekonnen',
    location: 'CMC, Addis Ababa',
    rating: 5,
    comment:
      'The fluted oak TV unit completely elevated our living room. All receiver cables are hidden inside the lower console.',
    date: '2026-10-22',
  },
  {
    id: 'rev-4',
    productId: 'openbar-atelier',
    author: 'Selamawit Tadesse',
    location: 'Kazanchis, Addis Ababa',
    rating: 5,
    comment:
      'Our open bar unit is the first thing guests admire. The warm oak LED lighting and pull-out bottle drawers feel truly bespoke.',
    date: '2026-11-05',
  },
];

export const UI_COPY = {
  en: {
    nav: {
      collections: 'Collections',
      showroom3d: '2D & 3D',
      works: 'Our Works',
      materials: 'Materials',
      estimator: 'Estimator',
      order: 'Order Custom',
      showroom: 'Showroom',
      bookMeasurement: 'Book Measurement',
    },
    hero: {
      eyebrow: 'ARCHITECTURAL COLLECTION · ADDIS ABABA',
      headline: 'FORM. FINISH. FUNCTION.',
      subheadline:
        'Custom Kitchen Cabinets, Walk-in Closets, TV Units, and Open Bars crafted to exact measurements in Addis Ababa.',
      ctaExplore: 'Explore Collections',
      ctaEstimate: 'Estimate Cost (ETB)',
      cta3d: '2D & 3D Studio',
      caption: 'Bole Medhanialem · Custom woodwork in Addis Ababa',
    },
    offerings: {
      eyebrow: 'MASHO FURNITURE COLLECTIONS',
      title: 'Four architectural disciplines.',
    },
    collections: {
      eyebrow: 'BEFORE & AFTER COMPARISON',
      title: 'Designed from the inside out.',
      subtitle: 'Drag the slider to compare the exact Before and After state of every piece.',
      allCategories: 'All Products',
      allLayouts: 'All Kitchen Shapes',
      straight: 'Straight Kitchens',
      lShaped: 'L-Shaped Kitchens',
      uShaped: 'U-Shaped Kitchens',
      allMaterials: 'All Finishes',
      exteriorLabel: 'Closed Exterior',
      interiorLabel: 'Open Interior',
      beforeSpaceLabel: 'Before Space',
      afterFinishedLabel: 'After Finished',
      sliderHint: 'Drag to compare',
      visualizationCaption: 'Design visualization. Final quotation follows confirmed measurements.',
      inspect3d: '2D & 3D View',
      orderThis: 'Order This Piece',
      rateProduct: 'Rate',
      exclVat: 'ETB / m² excl. VAT',
      inclVat: 'ETB / m² incl. 15% VAT',
      woodworkOnly: 'Woodwork only',
    },
    showroom3d: {
      eyebrow: 'INTERACTIVE 2D & 3D STUDIO',
      title: 'Inspect every piece in 2D, 3D & Real Photo.',
      subtitle:
        'Switch categories, change real cabinetry colors, open doors, or toggle the real studio photo.',
    },
    pricing: {
      eyebrow: 'MATERIALS & TRANSPARENT PRICING',
      title: 'Honest woodwork rates per m².',
      subtitle: 'Calculated transparently from confirmed on-site cabinet area in Addis Ababa.',
      scopeNoticeTitle: 'Woodwork Only Scope',
      scopeNoticeBody:
        'Woodwork only (የእንጨት ሥራ ብቻ). Countertops, sinks, taps, accessories, appliances, lighting, and installation are excluded.',
      tableHeaders: {
        material: 'Material Tier',
        finish: 'Surface Finish',
        exclVat: 'Excl. VAT / m²',
        inclVat: 'Incl. 15% VAT / m²',
        bestFor: 'Best For',
      },
    },
    calculator: {
      eyebrow: 'ETB BUDGET ESTIMATOR',
      title: 'Estimate your custom woodwork.',
      subtitle:
        'Enter the visible furniture dimensions to see which areas are counted, then compare material prices.',
      stepCategory: '1. Furniture Category',
      stepShape: '2. Kitchen Shape',
      stepMaterial: '3. Material Finish',
      stepArea: '4. Enter Dimensions (cm)',
      stepVat: 'Include 15% VAT',
      totalLabel: 'Estimated Woodwork Total',
      vatNoteOn: 'Includes 15% Ethiopian VAT',
      vatNoteOff: 'Excludes 15% VAT',
      proceedOrder: 'Configure & Place Order',
      sendTelegram: 'Send via Telegram',
      callShowroom: 'Call Showroom',
    },
    philosophy: {
      eyebrow: 'CRAFTSMANSHIP',
      title: 'Space for everyday moments.',
      subtitle: 'Thoughtful proportions and warm materials for every room.',
      pillars: [
        {
          index: '01.',
          title: 'Warm Tones',
          subtitle: 'Curated off-whites, Honey Oak niches, and 3000K LED accents.',
          detail: 'Warm architectural lighting across kitchens, closets, TV walls, and bars.',
        },
        {
          index: '02.',
          title: 'Considered Storage',
          subtitle: 'Precision shelving, corner carousels, and soft-close drawers.',
          detail: 'Engineered interiors for effortless daily organization.',
        },
        {
          index: '03.',
          title: 'Personal Finish',
          subtitle: 'Built to confirmed on-site laser measurements in Addis Ababa.',
          detail: 'Measured and verified at your residence before fabrication.',
        },
      ],
    },
    orderPage: {
      eyebrow: 'CUSTOM ORDER & SITE MEASUREMENT',
      title: 'Commission your MASHO piece.',
      subtitle: 'Configure your specification and book on-site laser measurement in Addis Ababa.',
    },
    footer: {
      headline: 'Find your finish. Visit our Addis Ababa showroom.',
      addressTitle: 'Addis Ababa Showroom',
      addressLine1: 'Bole Medhanialem, Flavor Plaza',
      addressLine2: 'Near Fana Plaza building, Addis Ababa',
      channelsTitle: 'Direct Contact',
      appointmentTitle: 'Book Site Measurement',
      copyright: '© MASHO Furniture. All rights reserved.',
    },
  },
  am: {
    nav: {
      collections: 'ስብስቦች',
      showroom3d: '2D እና 3D',
      works: 'የተሰሩ ሥራዎች',
      materials: 'ማቴሪያል',
      estimator: 'ዋጋ ማስያ',
      order: 'ትዕዛዝ ይስጡ',
      showroom: 'ሾውሩም',
      bookMeasurement: 'ልኬት ይያዙ',
    },
    hero: {
      eyebrow: 'የቤት ውስጥ ዲዛይን ስብስብ · አዲስ አበባ',
      headline: 'ቅርጽ. ገጽታ. ተግባር.',
      subheadline:
        'ዘመናዊ ኪችኖች፣ የልብስ ማስቀመጫዎች፣ የቲቪ ዩኒቶች እና ክፍት ባሮች — በአዲስ አበባ በትዕዛዝ የሚሰሩ።',
      ctaExplore: 'ስብስቦችን ይመልከቱ',
      ctaEstimate: 'ዋጋ ያስሉ (ETB)',
      cta3d: '2D እና 3D ሾውሩም',
      caption: 'ቦሌ መድኃኔዓለም · በአዲስ አበባ በትዕዛዝ የሚሰራ የእንጨት ሥራ',
    },
    offerings: {
      eyebrow: 'የማሾ ፈርኒቸር ምርቶች',
      title: 'አራት ዋና ዋና የእንጨት ሥራዎች።',
    },
    collections: {
      eyebrow: 'በፊት እና በኋላ ንጽጽር',
      title: 'ከውስጥ እስከ ውጭ በጥንቃቄ የታቀደ።',
      subtitle: 'የእያንዳንዱን ምርት ትክክለኛ የበፊት እና የኋላ ገጽታ ለማነጻጸር መንሸራተቻውን ይጠቀሙ።',
      allCategories: 'ሁሉም ምርቶች',
      allLayouts: 'ሁሉም የኪችን ቅርጾች',
      straight: 'ቀጥተኛ ኪችን',
      lShaped: 'ቅርጽ ኪችን (L)',
      uShaped: 'ቅርጽ ኪችን (U)',
      allMaterials: 'ሁሉም ገጽታዎች',
      exteriorLabel: 'የውጭ ገጽታ',
      interiorLabel: 'የውስጥ ማከማቻ',
      beforeSpaceLabel: 'ያልተሰራ ቦታ',
      afterFinishedLabel: 'የተጠናቀቀ ዲዛይን',
      sliderHint: 'ለማነጻጸር ያንሸራትቱ',
      visualizationCaption: 'የዲዛይን ዕይታ ነው። የመጨረሻ ዋጋ የሚወሰነው በተረጋገጠ ልኬት ነው።',
      inspect3d: '2D እና 3D ዕይታ',
      orderThis: 'ይህንን ይዘዙ',
      rateProduct: 'ደረጃ',
      exclVat: 'ብር / ካ.ሜ ያለ ተእታ',
      inclVat: 'ብር / ካ.ሜ ተእታ ጨምሮ',
      woodworkOnly: 'የእንጨት ሥራ ብቻ',
    },
    showroom3d: {
      eyebrow: 'በይነተገናኝ 2D እና 3D ሾውሩም',
      title: 'ምርቶችን በ2D፣ 3D እና እውነተኛ ፎቶ ይመልከቱ።',
      subtitle: 'ምድቦችን እና ቀለሞችን ይቀይሩ፣ በሮችን ይክፈቱ ወይም እውነተኛ ፎቶውን ይመልከቱ።',
    },
    pricing: {
      eyebrow: 'ግልጽ የማቴሪያል ዋጋ',
      title: 'በካሬ ሜትር ግልጽ የእንጨት ሥራ ዋጋ።',
      subtitle: 'በአዲስ አበባ በተረጋገጠ የቦታ ልኬት መሠረት በግልጽ ይሰላል።',
      scopeNoticeTitle: 'የእንጨት ሥራ ብቻ',
      scopeNoticeBody:
        'የእንጨት ሥራ ብቻ። ካውንተር ቶፕ፣ ሲንክ፣ ቧንቧ፣ መለዋወጫዎች፣ መሣሪያዎች፣ መብራት እና ተከላ አይካተቱም።',
      tableHeaders: {
        material: 'የማቴሪያል ዓይነት',
        finish: 'የገጽታ ዓይነት',
        exclVat: 'ያለ ተእታ / ካ.ሜ',
        inclVat: 'ተእታ 15% ጨምሮ',
        bestFor: 'ተስማሚነት',
      },
    },
    calculator: {
      eyebrow: 'የዋጋ ግምት ማስያ (ETB)',
      title: 'የእንጨት ሥራዎን ዋጋ ያስሉ።',
      subtitle: 'የሚታዩትን ልኬቶች ያስገቡ፤ የሚቆጠረውን ስፋትና የማቴሪያል ዋጋ ይመልከቱ።',
      stepCategory: '1. የምርት ዓይነት',
      stepShape: '2. የኪችን ቅርጽ',
      stepMaterial: '3. ማቴሪያል',
      stepArea: '4. ልኬቶችን ያስገቡ (ሴ.ሜ)',
      stepVat: '15% ተእታ (VAT) ይካተት',
      totalLabel: 'የሚገመተው ጠቅላላ ዋጋ',
      vatNoteOn: '15% ተእታን ያካትታል',
      vatNoteOff: 'ያለ 15% ተእታ',
      proceedOrder: 'ትዕዛዝ ለመስጠት ይቀጥሉ',
      sendTelegram: 'በቴሌግራም ይላኩ',
      callShowroom: 'ወደ ሾውሩም ይደውሉ',
    },
    philosophy: {
      eyebrow: 'ጥራት እና ንድፍ',
      title: 'ለዕለታዊ ጊዜያት የሚሆን ቦታ።',
      subtitle: 'ለእያንዳንዱ ክፍል የተመጣጠነ ውበት እና ዘላቂ የእንጨት ሥራ።',
      pillars: [
        {
          index: '01.',
          title: 'ሞቅ ያሉ ቀለሞች',
          subtitle: 'የተመረጡ ክሬም ቀለሞች፣ የኦክ እንጨት እና 3000K ኤልኢዲ።',
          detail: 'ሞቅ ያለ ኤልኢዲ መብራት ከኦክ መደርደሪያ ጋር።',
        },
        {
          index: '02.',
          title: 'የታሰበበት ማከማቻ',
          subtitle: 'ትክክለኛ መደርደሪያዎች፣ የማዕዘን ማዞሪያዎች እና ጥልቅ መሳቢያዎች።',
          detail: 'ለዕለታዊ አጠቃቀም የተመቻቸ የውስጥ አደረጃጀት።',
        },
        {
          index: '03.',
          title: 'ግላዊ ገጽታ',
          subtitle: 'በአዲስ አበባ በተወሰደ ትክክለኛ የቦታ ልኬት የሚሰራ።',
          detail: 'ባለሙያዎቻችን ቤትዎ ድረስ በመምጣት ትክክለኛውን ልኬት ይወስዳሉ።',
        },
      ],
    },
    orderPage: {
      eyebrow: 'የትዕዛዝ እና የልኬት ቀጠሮ',
      title: 'የማሾ ሥራዎን ይዘዙ።',
      subtitle: 'ምርጫዎን ያስተካክሉና የቦታ ልኬት ቀጠሮ ይያዙ።',
    },
    footer: {
      headline: 'ገጽታዎን ይምረጡ። ሾውሩማችንን ይጎብኙ።',
      addressTitle: 'አዲስ አበባ ሾውሩም',
      addressLine1: 'ቦሌ መድኃኔዓለም፣ ፍሌቨር ፕላዛ',
      addressLine2: 'ፋና ፕላዛ ሕንፃ አጠገብ፣ አዲስ አበባ',
      channelsTitle: 'ቀጥታ መገናኛ',
      appointmentTitle: 'የቦታ ልኬት ቀጠሮ',
      copyright: '© MASHO Furniture. መብቱ በህግ የተጠበቀ ነው።',
    },
  },
};

export const WORKS_COPY = {
  en: {
    eyebrow: 'COMPLETED INSTALLATIONS · ADDIS ABABA',
    title: 'Built in Addis Ababa. Photographed & filmed on site.',
    subtitle:
      'Browse real MASHO kitchens, walk-in closets, TV walls, and open bars photographed and filmed on site.',
    addMedia: 'Add Photo / Video',
    closeUpload: 'Hide Uploader',
    filterAll: 'All Works',
    filterPhotos: 'Photos',
    filterVideos: 'Videos',
    backCatalog: 'Back to Catalog',
    orderSimilar: 'Order Similar Piece',
    viewReel: 'Watch Walkthrough',
    viewPhotos: 'Inspect Photos',
    emptyState: 'No projects match this filter yet.',
  },
  am: {
    eyebrow: 'የተጠናቀቁ ሥራዎች · አዲስ አበባ',
    title: 'በአዲስ አበባ የተሰሩ ሥራዎች — በፎቶ እና በቪዲዮ።',
    subtitle:
      'በማሾ የተሰሩ ኪችኖችን፣ ቁምሳጥኖችን፣ የቲቪ ዩኒቶችን እና ክፍት ባሮችን በፎቶ እና በቪዲዮ ይመልከቱ።',
    addMedia: 'ፎቶ / ቪዲዮ ጨምር',
    closeUpload: 'መጫኛውን ዝጋ',
    filterAll: 'ሁሉም ሥራዎች',
    filterPhotos: 'ፎቶዎች',
    filterVideos: 'ቪዲዮዎች',
    backCatalog: 'ወደ ካታሎግ ይመለሱ',
    orderSimilar: 'ተመሳሳይ ይዘዙ',
    viewReel: 'ቪዲዮ ይመልከቱ',
    viewPhotos: 'ፎቶዎችን ይመልከቱ',
    emptyState: 'ለዚህ ምርጫ የሚሆን ሥራ አልተገኘም።',
  },
};

export const HARMONY_COPY = {
  en: {
    eyebrow: 'SIGNATURE ADDIS LIGHT & SURFACE STUDIO',
    title: 'Preview finishes from Addis morning sun to 3000K night glow.',
    subtitle:
      'Test how MASHO cabinetry tones respond to natural daylight, evening light, and your apartment’s floor and wall materials before ordering.',
    lightLabel: 'Room Lighting Condition',
    categoryLabel: 'Furniture Focus',
    finishLabel: 'MASHO Surface Finish',
    floorLabel: 'Your Floor Material',
    wallLabel: 'Your Wall Tone',
    boardTitle: 'Live Architectural Sample Board',
    orderPairing: 'Order This Pairing',
    seeWorks: 'See Finished Works',
  },
  am: {
    eyebrow: 'ልዩ የብርሃን እና የገጽታ መሞከሪያ ስቱዲዮ',
    title: 'ከጠዋት ፀሐይ እስከ 3000K የምሽት ኤልኢዲ ብርሃን ይሞክሩ።',
    subtitle:
      'የማሾ ካቢኔት ቀለሞች ከቤትዎ ወለል፣ ግድግዳ እና የቀን ወይም የምሽት ብርሃን ጋር እንዴት እንደሚዋሃዱ በቀጥታ ይመልከቱ።',
    lightLabel: 'የክፍሉ ብርሃን ሁኔታ',
    categoryLabel: 'የምርት ዓይነት',
    finishLabel: 'የማሾ ገጽታ',
    floorLabel: 'የቤትዎ ወለል',
    wallLabel: 'የግድግዳ ቀለም',
    boardTitle: 'የቀጥታ ዲዛይን ናሙና ሰሌዳ',
    orderPairing: 'በዚህ ምርጫ ይዘዙ',
    seeWorks: 'የተሰሩ ሥራዎችን ይመልከቱ',
  },
};

export const INITIAL_COMPLETED_WORKS: CompletedWorkItem[] = [
  {
    id: 'work-bole-rwanda-l',
    mediaType: 'video',
    category: 'kitchen',
    layout: 'l-shaped',
    material: 'mixed',
    titleEn: 'Bole Rwanda Residence — L-Shaped Cream & Smoked Glass',
    titleAm: 'ቦሌ ሩዋንዳ መኖሪያ — ኤል-ቅርጽ ኪችን እና መስታወት',
    location: 'Bole Rwanda, Addis Ababa',
    year: '2026',
    areaM2: 14,
    durationLabel: '00:18 Reel',
    summaryEn:
      'Complete walkthrough from closed matte cream fronts to open corner carousel and illuminated Honey Oak upper vitrines.',
    summaryAm:
      'ከውጭ ገጽታ እስከ ውስጥ የሚሽከረከር የማዕዘን መደርደሪያ እና የኦክ ኤልኢዲ ብርሃን ሙሉ ዕይታ።',
    coverImage: '/assets/catalog/l_shaped_mixed_ext.jpg',
    galleryImages: [
      '/assets/catalog/l_shaped_mixed_ext.jpg',
      '/assets/catalog/l_shaped_mixed_int.jpg',
      '/assets/catalog/detail_fluted_oak.jpg',
    ],
  },
  {
    id: 'work-old-airport-closet',
    mediaType: 'photo',
    category: 'closet',
    material: 'mixed',
    titleEn: 'Old Airport Penthouse — Smoked Glass Walk-In Suite',
    titleAm: 'ኦልድ ኤርፖርት ፔንትሃውስ — ዘመናዊ የልብስ ማስቀመጫ',
    location: 'Old Airport, Addis Ababa',
    year: '2026',
    areaM2: 15,
    summaryEn:
      'Full-height wardrobe suite with warm LED hanging rails, smoked black aluminum vitrine doors, and bespoke oak organizer drawers.',
    summaryAm:
      'ሙሉ ቁመት ያለው ቁምሳጥን ከሞቅ ኤልኢዲ መብራት፣ ጥቁር ፍሬም መስታወት እና የኦክ መሳቢያዎች ጋር።',
    coverImage: closetExteriorImg,
    galleryImages: [closetExteriorImg, closetAfterImg],
  },
  {
    id: 'work-cmc-tvwall',
    mediaType: 'video',
    category: 'tv-unit',
    material: 'mixed',
    titleEn: 'CMC Villa — Fluted Oak Architectural Media Wall',
    titleAm: 'ሲኤምሲ ቪላ — የተቀረጸ የኦክ እንጨት የቲቪ ዩኒት',
    location: 'CMC, Addis Ababa',
    year: '2026',
    areaM2: 9,
    durationLabel: '00:15 Reel',
    summaryEn:
      'Full living-wall transformation pairing fluted Honey Oak slats, floating alabaster console, and recessed 3000K glass showcase.',
    summaryAm:
      'ባዶ ግድግዳ ወደ ዘመናዊ የተቀረጸ የኦክ የቲቪ ዩኒት እና የተደበቀ የኬብል መስመር የተቀየረበት ሥራ።',
    coverImage: tvunitAfterImg,
    galleryImages: [tvunitBeforeImg, tvunitAfterImg, '/assets/catalog/detail_fluted_oak.jpg'],
  },
  {
    id: 'work-kazanchis-openbar',
    mediaType: 'photo',
    category: 'open-bar',
    material: 'mixed',
    titleEn: 'Kazanchis Diplomatic Residence — Illuminated Open Bar',
    titleAm: 'ካዛንቺስ መኖሪያ — በብርሃን የደመቀ ክፍት ባር',
    location: 'Kazanchis, Addis Ababa',
    year: '2026',
    areaM2: 7,
    summaryEn:
      'Recessed hospitality bar featuring stemware vitrines, backlit Honey Oak wine niches, and matte cream lower storage bays.',
    summaryAm:
      'ለእንግዶች መስተንግዶ የተሰራ ሞቅ ያለ ኤልኢዲ የኦክ መደርደሪያ እና ጥቁር የመስታወት ካቢኔት።',
    coverImage: openbarAfterImg,
    galleryImages: [openbarAfterImg, openbarBeforeImg],
  },
  {
    id: 'work-summit-u-shaped',
    mediaType: 'photo',
    category: 'kitchen',
    layout: 'u-shaped',
    material: 'matt-uv',
    titleEn: 'Summit Estate — U-Shaped Velvet Matt Culinary Wing',
    titleAm: 'ሰሚት ኢስቴት — ዩ-ቅርጽ ማት ዩቪ ኤምዲኤፍ ኪችን',
    location: 'Summit, Addis Ababa',
    year: '2026',
    areaM2: 19,
    summaryEn:
      'Three-wall handleless Matt UV MDF kitchen engineered for multi-generational family cooking and spacious pantry capacity.',
    summaryAm:
      'በሶስት ግድግዳ የተዘረጋ የጣት አሻራ የማይዝ ማት ዩቪ ኤምዲኤፍ ኪችን ከሰፊ ማከማቻ ጋር።',
    coverImage: '/assets/catalog/u_shaped_matt_uv_ext.jpg',
    galleryImages: [
      '/assets/catalog/u_shaped_matt_uv_ext.jpg',
      '/assets/catalog/u_shaped_matt_uv_int.jpg',
      '/assets/catalog/lifestyle_family.jpg',
    ],
  },
  {
    id: 'work-sarbet-straight',
    mediaType: 'video',
    category: 'kitchen',
    layout: 'straight',
    material: 'uv-gloss',
    titleEn: 'Sarbet Modern Apartment — High-Gloss Straight Kitchen',
    titleAm: 'ሳርቤት አፓርታማ — አንጸባራቂ ቀጥተኛ ኪችን',
    location: 'Sarbet, Addis Ababa',
    year: '2026',
    areaM2: 10,
    durationLabel: '00:14 Reel',
    summaryEn:
      'Light-reflective Cream UV MDF gloss fronts expanding an open-plan apartment with integrated oven tower and pull-out larder.',
    summaryAm:
      'ብርሃን የሚያንጸባርቅ ዩቪ ኤምዲኤፍ ገጽታ ከተቀናጀ የምድጃ ማማ እና ጥልቅ መሳቢያዎች ጋር።',
    coverImage: '/assets/catalog/straight_uv_gloss_ext.jpg',
    galleryImages: [
      '/assets/catalog/straight_uv_gloss_ext.jpg',
      '/assets/catalog/straight_uv_gloss_int.jpg',
    ],
  },
  {
    id: 'work-kazanchis-l-matt',
    mediaType: 'photo',
    category: 'kitchen',
    layout: 'l-shaped',
    material: 'matt-uv',
    titleEn: 'Bole Atlas Residence — L-Shaped Matt UV & Oak Niche',
    titleAm: 'ቦሌ አትላስ መኖሪያ — ኤል-ቅርጽ ማት ዩቪ ኪችን',
    location: 'Bole Atlas, Addis Ababa',
    year: '2026',
    areaM2: 14,
    summaryEn:
      'Velvet-matt alabaster corner cabinetry with concealed refrigerator tower and warm recessed Honey Oak spice shelves.',
    summaryAm:
      'ለስላሳ ማት ዩቪ ክሬም ካቢኔት ከተቀናጀ ፍሪጅ ማማ እና ሞቅ ያለ የኦክ መደርደሪያ ጋር።',
    coverImage: '/assets/catalog/l_shaped_matt_uv_ext.jpg',
    galleryImages: [
      '/assets/catalog/l_shaped_matt_uv_ext.jpg',
      '/assets/catalog/l_shaped_matt_uv_int.jpg',
    ],
  },
  {
    id: 'work-old-airport-bar',
    mediaType: 'video',
    category: 'open-bar',
    material: 'mixed',
    titleEn: 'Hayahulet Lounge — Bespoke Hosting Bar Walkthrough',
    titleAm: 'ሃያሁለት መኖሪያ — ዘመናዊ የመስተንግዶ ክፍት ባር',
    location: 'Hayahulet, Addis Ababa',
    year: '2026',
    areaM2: 8,
    durationLabel: '00:12 Reel',
    summaryEn:
      'Evening light reveal showing 3000K illuminated wine vitrines, blockboard bar framing, and deep glassware drawers.',
    summaryAm:
      'በ3000K የምሽት ብርሃን የደመቀ የወይን እና የብርጭቆ ማስቀመጫ ክፍት ባር ሙሉ ዕይታ።',
    coverImage: openbarAfterImg,
    galleryImages: [openbarBeforeImg, openbarAfterImg, '/assets/catalog/detail_fluted_oak.jpg'],
  },
];

export function formatEtb(amount: number): string {
  return new Intl.NumberFormat('en-US').format(Math.round(amount));
}

export const WORKSHOP_TEAMS = [
  'Unassigned',
  'Bole CNC Crew A',
  'Bole CNC Crew B',
  'Site Laser & Install Team 1',
  'Site Laser & Install Team 2',
];

export const ORDER_STATUS_META: Record<
  OrderStatus,
  {
    step: string;
    labelEn: string;
    labelAm: string;
    progressPct: number;
  }
> = {
  new: {
    step: '01.',
    labelEn: 'New Inquiry',
    labelAm: 'አዲስ ትዕዛዝ',
    progressPct: 15,
  },
  measurement: {
    step: '02.',
    labelEn: 'Site Measurement',
    labelAm: 'የቦታ ልኬት',
    progressPct: 35,
  },
  fabrication: {
    step: '03.',
    labelEn: 'CNC & Woodwork',
    labelAm: 'በምርት ላይ',
    progressPct: 65,
  },
  ready: {
    step: '04.',
    labelEn: 'Ready for Delivery',
    labelAm: 'ለማድረስ ዝግጁ',
    progressPct: 88,
  },
  installed: {
    step: '05.',
    labelEn: 'Installed',
    labelAm: 'ተተክሏል',
    progressPct: 100,
  },
};

export type TrackingStageKey = 'design' | 'workshop' | 'shipping' | 'installation';

export interface TrackingStageSpec {
  key: TrackingStageKey;
  step: string;
  labelEn: string;
  labelAm: string;
  descriptionEn: string;
  descriptionAm: string;
  mappedStatus: OrderStatus;
}

export const TRACKING_STAGES: TrackingStageSpec[] = [
  {
    key: 'design',
    step: '01',
    labelEn: 'Design',
    labelAm: 'ዲዛይን',
    descriptionEn: 'On-site laser measurement, layout engineering & material sign-off.',
    descriptionAm: 'ትክክለኛ የቦታ ልኬት፣ የ2D/3D ዲዛይን እና የማቴሪያል ማረጋገጫ።',
    mappedStatus: 'measurement',
  },
  {
    key: 'workshop',
    step: '02',
    labelEn: 'Workshop',
    labelAm: 'ዎርክሾፕ',
    descriptionEn: 'Precision CNC board cutting, edge-banding & 3000K lighting assembly.',
    descriptionAm: 'የCNC ቦርድ መቁረጥ፣ ኤጅ-ባንዲንግ እና የ3000K ኤልኢዲ መብራት መግጠም።',
    mappedStatus: 'fabrication',
  },
  {
    key: 'shipping',
    step: '03',
    labelEn: 'Shipping',
    labelAm: 'ማጓጓዝ',
    descriptionEn: 'Final quality inspection passed and scheduled for Addis Ababa dispatch.',
    descriptionAm: 'የጥራት ፍተሻ አልፎ ለመጫንና ለማጓጓዝ የተዘጋጀ።',
    mappedStatus: 'ready',
  },
  {
    key: 'installation',
    step: '04',
    labelEn: 'Installation',
    labelAm: 'ተከላ',
    descriptionEn: 'On-site cabinetry fitting, hardware alignment & final handover.',
    descriptionAm: 'በቤትዎ/ቦታው ሙሉ ተከላ፣ የመጨረሻ ማስተካከያ እና ርክክብ።',
    mappedStatus: 'installed',
  },
];

export function getTrackingStageIndex(status?: OrderStatus): number {
  switch (status) {
    case 'fabrication':
      return 1;
    case 'ready':
      return 2;
    case 'installed':
      return 3;
    case 'new':
    case 'measurement':
    default:
      return 0;
  }
}

export const ADMIN_COPY = {
  en: {
    eyebrow: 'MASHO OPERATIONS & SHOWROOM DESK',
    title: 'Admin Portal',
    subtitle: 'Receive incoming commissions, look up order progress by code, track fabrication milestones, manage catalog products, upload Our Works photos & videos, and plan MDF sheet cut-lists.',
    tabs: {
      receive: 'Receive Orders',
      status: 'Order Status Lookup',
      track: 'Track Orders',
      products: 'List Products',
      works: 'Our Works Media',
      cutlist: 'Cut-List & Margin',
    },
    backCatalog: 'Back to Storefront',
    exportCsv: 'Export Orders CSV',
    newWalkIn: 'Log Walk-in Order',
  },
  am: {
    eyebrow: 'የማሾ አስተዳደር እና ዎርክሾፕ ክፍል',
    title: 'የአስተዳዳሪ ፖርታል',
    subtitle: 'የሚመጡ ትዕዛዞችን ይቀበሉ፣ በትዕዛዝ ኮድ ሁኔታ ይፈልጉ፣ የሥራ ሂደቶችን ይከታተሉ፣ ምርቶችን እና የተሰሩ ሥራዎች ፎቶ/ቪዲዮ ያስተዳድሩ።',
    tabs: {
      receive: 'ትዕዛዝ መቀበያ',
      status: 'በኮድ ሁኔታ ፈልግ',
      track: 'የትዕዛዝ ክትትል',
      products: 'የምርት ዝርዝር',
      works: 'የተሰሩ ሥራዎች ሚዲያ',
      cutlist: 'ቦርድ እና ትርፍ ማስያ',
    },
    backCatalog: 'ወደ መደብር ይመለሱ',
    exportCsv: 'CSV አውርድ',
    newWalkIn: 'አዲስ ትዕዛዝ መዝግብ',
  },
};

export const INITIAL_ADMIN_ORDERS: CustomOrderRecord[] = [
  {
    orderCode: 'MASHO-4821',
    createdAt: 'Nov 28, 2026',
    customerName: 'Selamawit Bekele',
    phone: '0911 448 219',
    subCity: 'Bole (ቦሌ)',
    preferredDate: '2026-12-02',
    category: 'kitchen',
    layout: 'l-shaped',
    material: 'mixed',
    areaM2: 14,
    includeVat: true,
    estimatedTotalEtb: 402500,
    notes: 'Bole Rwanda apartment 4th floor. Client requested warm 3000K under-cabinet LED & corner carousel.',
    status: 'new',
    assignedTeam: 'Site Laser & Install Team 1',
    depositPaidEtb: 0,
    checklist: {
      laserMeasured: false,
      appliancesVerified: true,
      depositReceived: false,
      qcPassed: false,
      installedSigned: false,
    },
    workshopNotes: 'Awaiting initial Bole laser visit confirmation.',
    source: 'order-page',
  },
  {
    orderCode: 'MASHO-4817',
    createdAt: 'Nov 26, 2026',
    customerName: 'Dawit Tadesse',
    phone: '0912 780 512',
    subCity: 'Nifas Silk-Lafto / Old Airport (ንፋስ ስልክ / ኦልድ ኤርፖርት)',
    preferredDate: '2026-11-30',
    category: 'closet',
    layout: 'straight',
    material: 'mixed',
    areaM2: 15,
    includeVat: true,
    estimatedTotalEtb: 431250,
    notes: 'Master bedroom walk-in wardrobe with smoked black aluminum vitrine bays.',
    status: 'measurement',
    assignedTeam: 'Site Laser & Install Team 2',
    depositPaidEtb: 215625,
    checklist: {
      laserMeasured: true,
      appliancesVerified: true,
      depositReceived: true,
      qcPassed: false,
      installedSigned: false,
    },
    workshopNotes: 'Laser dimensions signed: 3.80m × 2.72m ceiling height. 50% deposit cleared via CBE.',
    source: 'order-page',
  },
  {
    orderCode: 'MASHO-4809',
    createdAt: 'Nov 21, 2026',
    customerName: 'Mekdes Hailemariam',
    phone: '0921 305 904',
    subCity: 'Lemi Kura / Summit / Ayat (ለሚ ኩራ / ሰሚት / አያት)',
    preferredDate: '2026-11-24',
    category: 'kitchen',
    layout: 'u-shaped',
    material: 'matt-uv',
    areaM2: 19,
    includeVat: true,
    estimatedTotalEtb: 557175,
    notes: 'Villa main kitchen, handleless Gola profile in matte alabaster with Honey Oak spice tower.',
    status: 'fabrication',
    assignedTeam: 'Bole CNC Crew A',
    depositPaidEtb: 280000,
    checklist: {
      laserMeasured: true,
      appliancesVerified: true,
      depositReceived: true,
      qcPassed: false,
      installedSigned: false,
    },
    workshopNotes: 'CNC sheet cutting finished; edge-banding and soft-close hinge drilling in progress.',
    source: 'admin-manual',
  },
  {
    orderCode: 'MASHO-4795',
    createdAt: 'Nov 16, 2026',
    customerName: 'Yonas Girma',
    phone: '0911 892 330',
    subCity: 'Yeka / CMC (የካ / ሲኤምሲ)',
    preferredDate: '2026-11-19',
    category: 'tv-unit',
    layout: 'straight',
    material: 'mixed',
    areaM2: 9,
    includeVat: false,
    estimatedTotalEtb: 225000,
    notes: 'Fluted Honey Oak wall slats + floating cream media drawer unit for 75" TV.',
    status: 'ready',
    assignedTeam: 'Bole CNC Crew B',
    depositPaidEtb: 112500,
    checklist: {
      laserMeasured: true,
      appliancesVerified: true,
      depositReceived: true,
      qcPassed: true,
      installedSigned: false,
    },
    workshopNotes: 'Passed Bole workshop QC & 3000K LED burn-in test. Ready for Tuesday delivery.',
    source: 'footer-appointment',
  },
  {
    orderCode: 'MASHO-4782',
    createdAt: 'Nov 09, 2026',
    customerName: 'Hanna Mengistu',
    phone: '0913 550 148',
    subCity: 'Kirkos / Kazanchis (ቂርቆስ / ካዛንቺስ)',
    preferredDate: '2026-11-11',
    category: 'open-bar',
    layout: 'straight',
    material: 'uv-gloss',
    areaM2: 7,
    includeVat: true,
    estimatedTotalEtb: 177100,
    notes: 'Diplomatic residence lounge bar with backlit bottle display & stemware rails.',
    status: 'installed',
    assignedTeam: 'Site Laser & Install Team 1',
    depositPaidEtb: 177100,
    checklist: {
      laserMeasured: true,
      appliancesVerified: true,
      depositReceived: true,
      qcPassed: true,
      installedSigned: true,
    },
    workshopNotes: 'Completed & signed off by client. Final balance settled.',
    source: 'order-page',
  },
];

