import React, { useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Eye,
  Layers,
  MapPin,
  Phone,
  Send,
  ShieldCheck,
} from 'lucide-react';
import {
  CATALOG_PRODUCTS,
  CATEGORY_INFO,
  CustomOrderRecord,
  DEFAULT_ORDER_CHECKLIST,
  KitchenLayout,
  Language,
  MATERIALS,
  MaterialId,
  ProductCategory,
  UI_COPY,
  formatEtb,
} from '../data/catalogData';
import { TELEGRAM_HANDLE, buildTelegramUrl, triggerTelegramSend } from '../utils/telegram';

interface OrderPageProps {
  lang: Language;
  initialCategory: ProductCategory;
  initialLayout: KitchenLayout;
  initialMaterial: MaterialId;
  initialAreaM2: number;
  initialIncludeVat: boolean;
  initialNotes: string;
  orders: CustomOrderRecord[];
  onSubmitOrder: (order: CustomOrderRecord) => Promise<void>;
  onBackToCatalog: () => void;
}

const ADDIS_SUBCITIES = [
  'Bole (ቦሌ)',
  'Yeka / CMC (የካ / ሲኤምሲ)',
  'Kirkos / Kazanchis (ቂርቆስ / ካዛንቺስ)',
  'Nifas Silk-Lafto / Old Airport (ንፋስ ስልክ / ኦልድ ኤርፖርት)',
  'Lideta (ልደታ)',
  'Lemi Kura / Summit / Ayat (ለሚ ኩራ / ሰሚት / አያት)',
  'Kolfe Keranio (ኮልፌ ቀራኒዮ)',
  'Gullele (ጉለሌ)',
  'Outside Addis Ababa (ክልል)',
];

export const OrderPage: React.FC<OrderPageProps> = ({
  lang,
  initialCategory,
  initialLayout,
  initialMaterial,
  initialAreaM2,
  initialIncludeVat,
  initialNotes,
  orders,
  onSubmitOrder,
  onBackToCatalog,
}) => {
  const [category, setCategory] = useState<ProductCategory>(initialCategory);
  const [layout, setLayout] = useState<KitchenLayout>(initialLayout);
  const [material, setMaterial] = useState<MaterialId>(initialMaterial);
  const [areaM2, setAreaM2] = useState<number>(initialAreaM2);
  const [includeVat, setIncludeVat] = useState<boolean>(initialIncludeVat);
  const [previewMode, setPreviewMode] = useState<'before' | 'after'>(
    initialCategory === 'tv-unit' || initialCategory === 'open-bar' ? 'after' : 'before'
  );

  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [subCity, setSubCity] = useState(ADDIS_SUBCITIES[0]);
  const [preferredDate, setPreferredDate] = useState('');
  const [notes, setNotes] = useState(initialNotes);
  const [confirmedOrder, setConfirmedOrder] = useState<CustomOrderRecord | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState<string | null>(null);

  const copy = UI_COPY[lang];
  const matchedProduct =
    (category === 'kitchen'
      ? CATALOG_PRODUCTS.find(
          (p) => p.category === 'kitchen' && p.layout === layout && p.material === material
        )
      : CATALOG_PRODUCTS.find((p) => p.category === category)) || CATALOG_PRODUCTS[0];
  const matSpec = MATERIALS[material];
  const catInfo = CATEGORY_INFO[category];
  const isRoomTransform = category === 'tv-unit' || category === 'open-bar';
  const beforeLabel = isRoomTransform
    ? copy.collections.beforeSpaceLabel
    : copy.collections.exteriorLabel;
  const afterLabel = isRoomTransform
    ? copy.collections.afterFinishedLabel
    : copy.collections.interiorLabel;
  const finishedPreviewImg = isRoomTransform
    ? matchedProduct.interiorImage
    : matchedProduct.exteriorImage;

  const basePrice = areaM2 * matSpec.priceExclVat;
  const vatAmount = includeVat ? basePrice * 0.15 : 0;
  const totalEtb = basePrice + vatAmount;

  const buildOrderTelegramText = (order: CustomOrderRecord) => {
    const orderCat = CATEGORY_INFO[order.category || 'kitchen'];
    const specLine =
      (order.category || 'kitchen') === 'kitchen'
        ? `${orderCat.nameEn} (${order.layout.toUpperCase()})`
        : orderCat.nameEn;
    return (
      `Hello MASHO Furniture (${TELEGRAM_HANDLE}), Custom Order & Measurement Request ${order.orderCode}:\n` +
      `Name: ${order.customerName}\n` +
      `Phone: ${order.phone}\n` +
      `Location: ${order.subCity}\n` +
      `Piece: ${specLine} · Material: ${MATERIALS[order.material].nameEn}\n` +
      `Est. Area: ${order.areaM2} m² · VAT: ${order.includeVat ? 'Incl. 15%' : 'Excl.'}\n` +
      `Est. Woodwork Total: ${formatEtb(order.estimatedTotalEtb)} ETB\n` +
      `Preferred Measurement Date: ${order.preferredDate}` +
      (order.notes ? `\nNotes: ${order.notes}` : '')
    );
  };

  const buildTelegramHref = (order: CustomOrderRecord) =>
    buildTelegramUrl(buildOrderTelegramText(order));

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !phone.trim()) return;

    setSubmissionError(null);
    setIsSubmitting(true);
    const code = `MASHO-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    const record: CustomOrderRecord = {
      orderCode: code,
      createdAt: new Date().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      }),
      customerName: customerName.trim(),
      phone: phone.trim(),
      subCity,
      preferredDate: preferredDate || 'Next Available Slot',
      category,
      layout,
      material,
      areaM2,
      includeVat,
      estimatedTotalEtb: totalEtb,
      notes: notes.trim(),
      status: 'new',
      assignedTeam: 'Unassigned',
      depositPaidEtb: 0,
      checklist: { ...DEFAULT_ORDER_CHECKLIST },
      workshopNotes: '',
      source: 'order-page',
    };

    try {
      await onSubmitOrder(record);
      setConfirmedOrder(record);
      triggerTelegramSend(buildOrderTelegramText(record));
    } catch (error) {
      setSubmissionError(
        error instanceof Error ? error.message : 'Could not save your order. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="py-12 lg:py-16 bg-[#F7F5F0] dark:bg-[#1B1410] min-h-[82vh] transition-colors">
      <div className="mx-auto max-w-[1280px] px-6">
        {/* Top Breadcrumb Return */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-[#E2DDD5] dark:border-[#3E3026] pb-5">
          <button
            type="button"
            onClick={onBackToCatalog}
            className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[#66625C] dark:text-[#C5B6A2] hover:text-[#181818] dark:hover:text-[#F4EDE2] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            {lang === 'en' ? 'Back to Collections' : 'ወደ ስብስቦች ይመለሱ'}
          </button>
          <div className="text-xs font-mono text-[#66625C] dark:text-[#C5B6A2]">
            {lang === 'en'
              ? 'Showroom: Bole Medhanialem, Flavor Plaza · 0911 162 287'
              : 'ሾውሩም: ቦሌ መድኃኔዓለም፣ ፍሌቨር ፕላዛ · 0911 162 287'}
          </div>
        </div>

        {/* Heading */}
        <div className="max-w-2xl mb-10">
          <div className="text-xs font-mono uppercase tracking-[0.18em] text-[#C49A6C]">
            {copy.orderPage.eyebrow}
          </div>
          <h1 className="mt-2 font-serif text-4xl sm:text-5xl font-medium tracking-tight text-[#181818] dark:text-[#F4EDE2]">
            {copy.orderPage.title}
          </h1>
          <p className="hidden sm:block mt-3 text-base text-[#66625C] dark:text-[#C5B6A2] leading-relaxed">
            {copy.orderPage.subtitle}
          </p>
        </div>

        {confirmedOrder ? (
          /* Order Confirmation Receipt */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-8 bg-[#EFECE6]/70 dark:bg-[#241C16] border border-[#E2DDD5] dark:border-[#3E3026] p-8">
              <div className="flex items-start gap-4 border-b border-[#E2DDD5] dark:border-[#3E3026] pb-6">
                <CheckCircle2 className="w-8 h-8 text-[#C49A6C] shrink-0 mt-1" />
                <div>
                  <div className="font-mono text-xs uppercase tracking-wider text-[#66625C] dark:text-[#C5B6A2]">
                    {lang === 'en' ? 'Order & Measurement Request Confirmed' : 'ትዕዛዝ እና የልኬት ቀጠሮ ተመዝግቧል'}
                  </div>
                  <h2 className="mt-1 font-serif text-3xl font-medium text-[#181818] dark:text-[#F4EDE2]">
                    {confirmedOrder.orderCode}
                  </h2>
                  <p className="mt-2 text-sm text-[#66625C] dark:text-[#C5B6A2]">
                    {lang === 'en'
                      ? 'Our Bole Medhanialem architectural team will confirm your on-site laser measurement window by phone or Telegram.'
                      : 'የቦሌ መድኃኔዓለም ባለሙያዎቻችን በስልክ ወይም በቴሌግራም የልኬት ሰዓቱን ያረጋግጡልዎታል።'}
                  </p>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
                <div>
                  <div className="text-xs uppercase tracking-wider text-[#66625C] dark:text-[#C5B6A2]">Client</div>
                  <div className="mt-1 font-medium text-[#181818] dark:text-[#F4EDE2]">{confirmedOrder.customerName}</div>
                  <div className="text-[#66625C] dark:text-[#C5B6A2] font-mono">{confirmedOrder.phone}</div>
                  <div className="text-[#66625C] dark:text-[#C5B6A2] mt-1">{confirmedOrder.subCity}</div>
                </div>
                <div>
                  <div className="text-xs uppercase tracking-wider text-[#66625C] dark:text-[#C5B6A2]">
                    Woodwork Specification
                  </div>
                  <div className="mt-1 font-medium text-[#181818] dark:text-[#F4EDE2]">
                    {CATEGORY_INFO[confirmedOrder.category || 'kitchen'].nameEn}
                    {(confirmedOrder.category || 'kitchen') === 'kitchen'
                      ? ` (${confirmedOrder.layout.toUpperCase()})`
                      : ''}{' '}
                    · {MATERIALS[confirmedOrder.material].nameEn}
                  </div>
                  <div className="text-[#66625C] dark:text-[#C5B6A2] font-mono tabular-nums">
                    {confirmedOrder.areaM2} m² ·{' '}
                    {confirmedOrder.includeVat ? 'Incl. 15% VAT' : 'Excl. 15% VAT'}
                  </div>
                  <div className="text-[#66625C] dark:text-[#C5B6A2] mt-1">
                    Measurement Date: {confirmedOrder.preferredDate}
                  </div>
                </div>
              </div>

              {confirmedOrder.notes && (
                <div className="mt-6 border-t border-[#E2DDD5] dark:border-[#3E3026] pt-5">
                  <div className="text-xs uppercase tracking-wider text-[#66625C] dark:text-[#C5B6A2]">
                    {lang === 'en' ? 'Pairing & entered measurements' : 'የተመረጡ ቁሳቁሶች እና የገቡ ልኬቶች'}
                  </div>
                  <pre className="mt-2 whitespace-pre-wrap break-words font-sans text-xs leading-relaxed text-[#66625C] dark:text-[#C5B6A2]">
                    {confirmedOrder.notes}
                  </pre>
                </div>
              )}

              <div className="mt-6 border-t border-[#E2DDD5] dark:border-[#3E3026] pt-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-xs uppercase tracking-wider text-[#66625C] dark:text-[#C5B6A2]">
                    Estimated Woodwork Total
                  </div>
                  <div className="font-mono text-3xl font-semibold tabular-nums text-[#181818] dark:text-[#F4EDE2]">
                    {formatEtb(confirmedOrder.estimatedTotalEtb)} ETB
                  </div>
                </div>
                <div className="flex flex-wrap gap-3">
                  <a
                    href={buildTelegramHref(confirmedOrder)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 bg-[#181818] dark:bg-[#C49A6C] px-5 py-3 text-xs font-medium text-[#F7F5F0] dark:text-[#1B1410] hover:bg-[#C49A6C] hover:text-[#181818] dark:hover:bg-[#F4EDE2] transition-colors"
                  >
                    <Send className="w-4 h-4" />
                    Send Order to Telegram
                  </a>
                  <a
                    href="tel:+251911162287"
                    className="inline-flex items-center gap-2 border border-[#181818] dark:border-[#C49A6C] px-5 py-3 text-xs font-medium text-[#181818] dark:text-[#F4EDE2] hover:bg-[#181818] hover:text-[#F7F5F0] dark:hover:bg-[#C49A6C] dark:hover:text-[#1B1410] transition-colors"
                  >
                    <Phone className="w-4 h-4" />
                    Call 0911 162 287
                  </a>
                </div>
              </div>

              <div className="mt-6">
                <button
                  type="button"
                  onClick={() => setConfirmedOrder(null)}
                  className="text-xs font-medium underline underline-offset-4 text-[#66625C] dark:text-[#C5B6A2] hover:text-[#181818] dark:hover:text-[#F4EDE2] cursor-pointer"
                >
                  {lang === 'en' ? 'Configure another custom order' : 'ሌላ ትዕዛዝ ያስገቡ'}
                </button>
              </div>
            </div>

            <div className="hidden lg:block lg:col-span-4 border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#241C16] p-6">
              <div className="text-xs font-mono uppercase tracking-wider text-[#66625C] dark:text-[#C5B6A2]">
                Selected Preview
              </div>
              <img
                src={finishedPreviewImg}
                alt={matchedProduct.titleEn}
                referrerPolicy="no-referrer"
                className="mt-3 w-full aspect-[16/10] object-cover border border-[#E2DDD5] dark:border-[#3E3026]"
              />
              <div className="mt-3 font-serif text-xl text-[#181818] dark:text-[#F4EDE2]">
                {lang === 'en' ? matchedProduct.titleEn : matchedProduct.titleAm}
              </div>
              <p className="mt-2 text-xs text-[#66625C] dark:text-[#C5B6A2] leading-relaxed">
                {copy.pricing.scopeNoticeBody}
              </p>
            </div>
          </div>
        ) : (
          /* Two-column PDP-style Contiguous Order Module */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Sticky Visual Preview & Specs */}
            <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-6">
              <div className="border border-[#E2DDD5] dark:border-[#3E3026] bg-[#EFECE6]/60 dark:bg-[#241C16]">
                <div className="relative aspect-[16/10] overflow-hidden bg-[#E5DFD3] dark:bg-[#1B1410]">
                  <img
                    src={
                      previewMode === 'before'
                        ? matchedProduct.exteriorImage
                        : matchedProduct.interiorImage
                    }
                    alt={matchedProduct.titleEn}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-opacity duration-200"
                  />
                </div>
                <div className="flex items-center justify-between border-t border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#1E1712] px-4 py-2.5">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPreviewMode('before')}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium whitespace-nowrap cursor-pointer ${
                        previewMode === 'before'
                          ? 'bg-[#181818] text-[#F7F5F0] dark:bg-[#C49A6C] dark:text-[#1B1410]'
                          : 'text-[#66625C] dark:text-[#C5B6A2] hover:text-[#181818] dark:hover:text-[#F4EDE2]'
                      }`}
                    >
                      <Eye className="w-3.5 h-3.5" />
                      {beforeLabel}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewMode('after')}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium whitespace-nowrap cursor-pointer ${
                        previewMode === 'after'
                          ? 'bg-[#181818] text-[#F7F5F0] dark:bg-[#C49A6C] dark:text-[#1B1410]'
                          : 'text-[#66625C] dark:text-[#C5B6A2] hover:text-[#181818] dark:hover:text-[#F4EDE2]'
                      }`}
                    >
                      <Layers className="w-3.5 h-3.5" />
                      {afterLabel}
                    </button>
                  </div>
                  <span className="font-mono text-[11px] text-[#66625C] dark:text-[#C5B6A2]">
                    {lang === 'en' ? catInfo.nameEn : catInfo.nameAm}
                  </span>
                </div>
                <div className="p-5">
                  <div className="font-serif text-2xl font-medium text-[#181818] dark:text-[#F4EDE2]">
                    {lang === 'en' ? matchedProduct.titleEn : matchedProduct.titleAm}
                  </div>
                  <p className="hidden sm:block mt-1 text-xs text-[#66625C] dark:text-[#C5B6A2]">
                    {lang === 'en'
                      ? matchedProduct.dimensionsSummaryEn
                      : matchedProduct.dimensionsSummaryAm}
                  </p>
                  <ul className="hidden md:block mt-4 space-y-1.5 text-xs text-[#66625C] dark:text-[#C5B6A2]">
                    {(lang === 'en' ? matchedProduct.featuresEn : matchedProduct.featuresAm).map(
                      (f, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1 w-1 rounded-full bg-[#C49A6C] shrink-0" />
                          <span>{f}</span>
                        </li>
                      )
                    )}
                  </ul>
                </div>
              </div>

              {/* Recent Saved Orders (Desktop Sidebar) */}
              {orders.length > 0 && (
                <div className="hidden lg:block border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#241C16] p-5">
                  <div className="text-xs font-mono uppercase tracking-wider text-[#66625C] dark:text-[#C5B6A2]">
                    {lang === 'en' ? 'Your Recent Orders' : 'የቅርብ ጊዜ ትዕዛዞችዎ'}
                  </div>
                  <div className="mt-3 divide-y divide-[#E2DDD5] dark:divide-[#3E3026]">
                    {orders.slice(0, 3).map((ord) => {
                      const ordCat = ord.category || 'kitchen';
                      return (
                        <div key={ord.orderCode} className="py-2.5 first:pt-0 last:pb-0 text-xs">
                          <div className="flex items-center justify-between font-mono text-[#181818] dark:text-[#F4EDE2]">
                            <span className="font-medium">{ord.orderCode}</span>
                            <span>{formatEtb(ord.estimatedTotalEtb)} ETB</span>
                          </div>
                          <div className="mt-0.5 text-[#66625C] dark:text-[#C5B6A2]">
                            {CATEGORY_INFO[ordCat].nameEn}
                            {ordCat === 'kitchen' ? ` (${ord.layout.toUpperCase()})` : ''} ·{' '}
                            {MATERIALS[ord.material].nameEn} · {ord.areaM2} m²
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Right Custom Order Form */}
            <form
              onSubmit={handlePlaceOrder}
              className="lg:col-span-7 border border-[#E2DDD5] dark:border-[#3E3026] bg-[#EFECE6]/55 dark:bg-[#241C16]/75 p-6 sm:p-8 space-y-8"
            >
              {/* Step 1: Category, Shape (if kitchen) & Material */}
              <div>
                <h2 className="font-serif text-2xl font-medium text-[#181818] dark:text-[#F4EDE2]">
                  {lang === 'en'
                    ? '01. Product Category, Finish & Woodwork Area'
                    : '01. የምርት ዓይነት፣ ማቴሪያል እና ስፋት'}
                </h2>

                <div className="mt-4">
                  <label className="block text-xs font-medium uppercase tracking-wider text-[#66625C] dark:text-[#C5B6A2] mb-2">
                    {copy.calculator.stepCategory}
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {(['kitchen', 'closet', 'tv-unit', 'open-bar'] as ProductCategory[]).map(
                      (cat) => {
                        const info = CATEGORY_INFO[cat];
                        return (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => {
                              setCategory(cat);
                              setAreaM2(info.defaultAreaM2);
                              setPreviewMode(
                                cat === 'tv-unit' || cat === 'open-bar' ? 'after' : 'before'
                              );
                            }}
                            className={`px-3 py-2.5 text-left border transition-colors cursor-pointer ${
                              category === cat
                                ? 'border-[#181818] bg-[#181818] text-[#F7F5F0] dark:border-[#C49A6C] dark:bg-[#C49A6C] dark:text-[#1B1410]'
                                : 'border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#1B1410] text-[#181818] dark:text-[#F4EDE2] hover:border-[#C49A6C]'
                            }`}
                          >
                            <div
                              className={`text-[10px] font-mono ${
                                category === cat ? 'text-[#C49A6C] dark:text-[#1B1410]' : 'text-[#C49A6C]'
                              }`}
                            >
                              {info.index}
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

                {category === 'kitchen' && (
                  <div className="mt-5">
                    <label className="block text-xs font-medium uppercase tracking-wider text-[#66625C] dark:text-[#C5B6A2] mb-2">
                      {copy.calculator.stepShape}
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {(['straight', 'l-shaped', 'u-shaped'] as KitchenLayout[]).map((l) => (
                        <button
                          key={l}
                          type="button"
                          onClick={() => setLayout(l)}
                          className={`px-3 py-2.5 text-xs font-medium border transition-colors cursor-pointer ${
                            layout === l
                              ? 'border-[#181818] bg-[#181818] text-[#F7F5F0] dark:border-[#C49A6C] dark:bg-[#C49A6C] dark:text-[#1B1410]'
                              : 'border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#1B1410] text-[#181818] dark:text-[#F4EDE2] hover:border-[#C49A6C]'
                          }`}
                        >
                          {l === 'straight'
                            ? lang === 'en'
                              ? 'Straight'
                              : 'ቀጥተኛ'
                            : l === 'l-shaped'
                              ? lang === 'en'
                                ? 'L-Shaped'
                                : 'ኤል-ቅርጽ'
                              : lang === 'en'
                                ? 'U-Shaped'
                                : 'ዩ-ቅርጽ'}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-5">
                  <label className="block text-xs font-medium uppercase tracking-wider text-[#66625C] dark:text-[#C5B6A2] mb-2">
                    {copy.calculator.stepMaterial}
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {(['uv-gloss', 'mixed', 'matt-uv'] as MaterialId[]).map((m) => {
                      const info = MATERIALS[m];
                      return (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setMaterial(m)}
                          className={`p-3 text-left border transition-colors cursor-pointer ${
                            material === m
                              ? 'border-[#181818] bg-[#181818] text-[#F7F5F0] dark:border-[#C49A6C] dark:bg-[#C49A6C] dark:text-[#1B1410]'
                              : 'border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#1B1410] text-[#181818] dark:text-[#F4EDE2] hover:border-[#C49A6C]'
                          }`}
                        >
                          <div className="text-xs font-semibold">
                            {lang === 'en' ? info.nameEn : info.nameAm}
                          </div>
                          <div
                            className={`mt-1 font-mono text-xs tabular-nums ${
                              material === m
                                ? 'text-[#C49A6C] dark:text-[#1B1410]/85'
                                : 'text-[#66625C] dark:text-[#C5B6A2]'
                            }`}
                          >
                            {formatEtb(info.priceExclVat)} ETB/m²
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
                  <div>
                    <div className="flex items-center justify-between text-xs font-medium text-[#181818] dark:text-[#F4EDE2] mb-2">
                      <span>{copy.calculator.stepArea}</span>
                      <span className="font-mono text-sm tabular-nums">{areaM2} m²</span>
                    </div>
                    <input
                      type="range"
                      min={4}
                      max={25}
                      step={1}
                      value={areaM2}
                      onChange={(e) => setAreaM2(Number(e.target.value))}
                      className="masho-slider w-full"
                    />
                  </div>
                  <div className="flex items-center justify-between border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#1B1410] px-4 py-3">
                    <span className="text-xs font-medium text-[#181818] dark:text-[#F4EDE2]">
                      {copy.calculator.stepVat}
                    </span>
                    <button
                      type="button"
                      onClick={() => setIncludeVat((v) => !v)}
                      className={`px-3 py-1 text-xs font-mono transition-colors cursor-pointer ${
                        includeVat
                          ? 'bg-[#181818] text-[#F7F5F0] dark:bg-[#C49A6C] dark:text-[#1B1410]'
                          : 'bg-[#EFECE6] text-[#66625C] dark:bg-[#2D221B] dark:text-[#C5B6A2]'
                      }`}
                    >
                      {includeVat ? 'ON (15%)' : 'OFF'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Step 2: Client & On-Site Measurement Details */}
              <div className="border-t border-[#E2DDD5] dark:border-[#3E3026] pt-6">
                <h2 className="font-serif text-2xl font-medium text-[#181818] dark:text-[#F4EDE2]">
                  {lang === 'en' ? '02. Addis Ababa Site Measurement & Delivery' : '02. የአድራሻ እና የልኬት መረጃ'}
                </h2>

                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-[#66625C] dark:text-[#C5B6A2] mb-1">
                      {lang === 'en' ? 'Full Name *' : 'ሙሉ ስም *'}
                    </label>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="e.g. Meron Tadesse"
                      className="w-full border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#1B1410] px-3.5 py-2.5 text-sm text-[#181818] dark:text-[#F4EDE2] placeholder:text-[#A8A298] dark:placeholder:text-[#7D6C5B] focus:outline-none focus:border-[#181818] dark:focus:border-[#C49A6C]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#66625C] dark:text-[#C5B6A2] mb-1">
                      {lang === 'en' ? 'Phone Number (Ethiopia) *' : 'ስልክ ቁጥር *'}
                    </label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+251 911 ..."
                      className="w-full border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#1B1410] px-3.5 py-2.5 text-sm text-[#181818] dark:text-[#F4EDE2] placeholder:text-[#A8A298] dark:placeholder:text-[#7D6C5B] focus:outline-none focus:border-[#181818] dark:focus:border-[#C49A6C]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#66625C] dark:text-[#C5B6A2] mb-1">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        {lang === 'en' ? 'Sub-City / Area' : 'ክፍለ ከተማ / አካባቢ'}
                      </span>
                    </label>
                    <select
                      value={subCity}
                      onChange={(e) => setSubCity(e.target.value)}
                      className="w-full border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#1B1410] px-3.5 py-2.5 text-sm text-[#181818] dark:text-[#F4EDE2] focus:outline-none focus:border-[#181818] dark:focus:border-[#C49A6C]"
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
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {lang === 'en' ? 'Preferred Measurement Date' : 'የልኬት ቀን'}
                      </span>
                    </label>
                    <input
                      type="date"
                      value={preferredDate}
                      onChange={(e) => setPreferredDate(e.target.value)}
                      className="w-full border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#1B1410] px-3.5 py-2.5 text-sm text-[#181818] dark:text-[#F4EDE2] focus:outline-none focus:border-[#181818] dark:focus:border-[#C49A6C]"
                    />
                  </div>
                </div>

                <div className="mt-4">
                  <label className="block text-xs text-[#66625C] dark:text-[#C5B6A2] mb-1">
                    {lang === 'en'
                      ? 'Architectural Notes (Appliances, Glass Uppers, Site Readiness)'
                      : 'ተጨማሪ ማብራሪያ (የመገልገያ ዕቃዎች፣ የመስታወት ካቢኔት)'}
                  </label>
                  <textarea
                    rows={7}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={
                      lang === 'en'
                        ? 'e.g. Built-in 60cm oven + 90cm fridge space, warm oak LED shelving...'
                        : 'ምሳሌ፡ የ60ሴ.ሜ ምድጃ ቦታ፣ የኦክ እንጨት መደርደሪያ...'
                    }
                    className="w-full border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#1B1410] px-3.5 py-2.5 text-sm text-[#181818] dark:text-[#F4EDE2] placeholder:text-[#A8A298] dark:placeholder:text-[#7D6C5B] focus:outline-none focus:border-[#181818] dark:focus:border-[#C49A6C]"
                  />
                </div>
              </div>

              {/* Order Summary & Submit */}
              <div className="border-t border-[#E2DDD5] dark:border-[#3E3026] pt-6">
                <div className="flex flex-wrap items-baseline justify-between gap-4">
                  <div>
                    <div className="text-xs uppercase tracking-wider text-[#66625C] dark:text-[#C5B6A2]">
                      {copy.calculator.totalLabel}
                    </div>
                    <div className="mt-1 font-mono text-3xl font-semibold tabular-nums text-[#181818] dark:text-[#F4EDE2]">
                      {formatEtb(totalEtb)} <span className="text-base font-normal text-[#C49A6C]">ETB</span>
                    </div>
                    <div className="mt-1 text-xs text-[#66625C] dark:text-[#C5B6A2] font-mono tabular-nums">
                      Base: {formatEtb(basePrice)} ETB{' '}
                      {includeVat ? `+ VAT (15%): ${formatEtb(vatAmount)} ETB` : '· Excl. VAT'}
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="bg-[#181818] dark:bg-[#C49A6C] px-8 py-4 text-xs font-semibold uppercase tracking-wider text-[#F7F5F0] dark:text-[#1B1410] hover:bg-[#C49A6C] hover:text-[#181818] dark:hover:bg-[#F4EDE2] transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {lang === 'en'
                      ? isSubmitting
                        ? 'Saving request...'
                        : `Confirm ${catInfo.nameEn} Order`
                      : isSubmitting
                        ? 'በማስቀመጥ ላይ...'
                        : 'ትዕዛዙን ያረጋግጡ እና ቀጠሮ ይያዙ'}
                  </button>
                </div>
                {submissionError && (
                  <p role="alert" className="mt-4 text-sm text-red-700 dark:text-red-300">
                    {submissionError}
                  </p>
                )}

                <div className="mt-5 flex items-start gap-2.5 border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#1B1410] p-3.5 text-xs text-[#66625C] dark:text-[#C5B6A2]">
                  <ShieldCheck className="w-4 h-4 text-[#C49A6C] shrink-0 mt-0.5" />
                  <span>{copy.pricing.scopeNoticeBody}</span>
                </div>
              </div>
            </form>
          </div>
        )}
      </div>
    </section>
  );
};
