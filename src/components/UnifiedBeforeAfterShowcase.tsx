import React, { useEffect, useRef, useState } from 'react';
import {
  Box,
  ChevronLeft,
  ChevronRight,
  Eye,
  Layers,
  MoveHorizontal,
  Star,
} from 'lucide-react';
import {
  CatalogProduct,
  Language,
  MATERIALS,
  ProductReview,
  UI_COPY,
  formatEtb,
} from '../data/catalogData';

interface UnifiedBeforeAfterShowcaseProps {
  products: CatalogProduct[];
  lang: Language;
  reviews: ProductReview[];
  onInspect3D: (product: CatalogProduct) => void;
  onOrderProduct: (product: CatalogProduct) => void;
  onOpenRating: (product: CatalogProduct) => void;
}

export const UnifiedBeforeAfterShowcase: React.FC<UnifiedBeforeAfterShowcaseProps> = ({
  products,
  lang,
  reviews,
  onInspect3D,
  onOrderProduct,
  onOpenRating,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [sliderPos, setSliderPos] = useState<number>(50);
  const [isDragging, setIsDragging] = useState(false);
  const [imgError, setImgError] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setActiveIndex(0);
    setSliderPos(50);
    setImgError(false);
  }, [products.length, products[0]?.id]);

  const activeProduct = products[activeIndex] || products[0];
  if (!activeProduct) return null;

  const material = MATERIALS[activeProduct.material];
  const copy = UI_COPY[lang].collections;
  const isRoomTransform =
    activeProduct.category === 'tv-unit' || activeProduct.category === 'open-bar';

  const beforeLabel = isRoomTransform ? copy.beforeSpaceLabel : copy.exteriorLabel;
  const afterLabel = isRoomTransform ? copy.afterFinishedLabel : copy.interiorLabel;

  const beforeOverlayText = isRoomTransform
    ? lang === 'en'
      ? 'BEFORE'
      : 'በፊት'
    : lang === 'en'
      ? 'BEFORE'
      : 'በፊት';

  const beforeOverlayDetail = isRoomTransform
    ? lang === 'en'
      ? ' · Bare / Unlit Space'
      : ' · ያልተሰራ ቦታ'
    : lang === 'en'
      ? ' · Closed Exterior'
      : ' · የውጭ ገጽታ';

  const afterOverlayText = isRoomTransform
    ? lang === 'en'
      ? 'AFTER'
      : 'በኋላ'
    : lang === 'en'
      ? 'AFTER'
      : 'በኋላ';

  const afterOverlayDetail = isRoomTransform
    ? lang === 'en'
      ? ' · Finished & Lit'
      : ' · የተጠናቀቀ ዲዛይን'
    : lang === 'en'
      ? ' · Open Interior'
      : ' · የውስጥ ማከማቻ';

  const productReviews = reviews.filter((r) => r.productId === activeProduct.id);
  const totalCount = activeProduct.baseReviewCount + productReviews.length;
  const sumRating =
    activeProduct.baseRating * activeProduct.baseReviewCount +
    productReviews.reduce((acc, r) => acc + r.rating, 0);
  const averageRating = totalCount > 0 ? sumRating / totalCount : activeProduct.baseRating;

  const updateSliderFromClientX = (clientX: number) => {
    if (!stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSliderPos(Math.max(0, Math.min(100, Math.round(pct))));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
    updateSliderFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    updateSliderFromClientX(e.clientX);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDragging) {
      setIsDragging(false);
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const goPrev = () => {
    setImgError(false);
    setSliderPos(50);
    setActiveIndex((prev) => (prev - 1 + products.length) % products.length);
  };

  const goNext = () => {
    setImgError(false);
    setSliderPos(50);
    setActiveIndex((prev) => (prev + 1) % products.length);
  };

  const isAfterDominant = sliderPos < 50;

  const getShortThumbTitle = (item: CatalogProduct) => {
    if (item.category === 'closet') return lang === 'en' ? 'Closet' : 'ቁምሳጥን';
    if (item.category === 'tv-unit') return lang === 'en' ? 'TV Unit' : 'ቲቪ ዩኒት';
    if (item.category === 'open-bar') return lang === 'en' ? 'Open Bar' : 'ክፍት ባር';
    return item.layout === 'straight'
      ? 'Straight'
      : item.layout === 'l-shaped'
        ? 'L-Shape'
        : 'U-Shape';
  };

  const getShortThumbSub = (item: CatalogProduct) => {
    if (item.category !== 'kitchen') {
      return lang === 'en' ? 'Custom' : 'ሞዴል';
    }
    return item.material === 'mixed'
      ? 'Mixed'
      : item.material === 'uv-gloss'
        ? 'UV Gloss'
        : 'Matt UV';
  };

  const getFinishedThumb = (item: CatalogProduct) =>
    item.category === 'tv-unit' || item.category === 'open-bar'
      ? item.interiorImage
      : item.exteriorImage;

  return (
    <article className="border border-[#E2DDD5] dark:border-[#3E3026] bg-[#EFECE6]/45 dark:bg-[#241C16]/75 transition-colors">
      <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Left 7 Columns: Exact Same-Room Before / After Interactive Viewer */}
        <div className="lg:col-span-7 flex flex-col border-b lg:border-b-0 lg:border-r border-[#E2DDD5] dark:border-[#3E3026]">
          <div
            ref={stageRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            className="relative aspect-[16/10] w-full overflow-hidden bg-[#E5DFD3] dark:bg-[#1B1410] select-none cursor-ew-resize touch-none"
            aria-label={`${activeProduct.titleEn} — ${copy.sliderHint}`}
          >
            {!imgError ? (
              <>
                <img
                  src={activeProduct.interiorImage}
                  alt={`${activeProduct.titleEn} — ${afterLabel}`}
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  decoding="async"
                  onError={() => setImgError(true)}
                  className="absolute inset-0 h-full w-full object-cover pointer-events-none"
                />
                <div
                  className="absolute inset-0 overflow-hidden pointer-events-none"
                  style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
                >
                  <img
                    src={activeProduct.exteriorImage}
                    alt={`${activeProduct.titleEn} — ${beforeLabel}`}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    decoding="async"
                    onError={() => setImgError(true)}
                    className="h-full w-full object-cover"
                  />
                </div>
              </>
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#EFECE6] dark:bg-[#241C16] p-6 text-center">
                <Layers className="w-8 h-8 text-[#C49A6C] mb-2" />
                <span className="font-serif text-xl text-[#181818] dark:text-[#F4EDE2]">
                  {lang === 'en' ? activeProduct.titleEn : activeProduct.titleAm}
                </span>
              </div>
            )}

            <div
              className="absolute top-0 bottom-0 w-px bg-[#F7F5F0] shadow-[0_0_10px_rgba(0,0,0,0.5)] pointer-events-none"
              style={{ left: `${sliderPos}%` }}
            >
              <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[#181818] text-[#F7F5F0] border border-[#F7F5F0]/80 flex items-center justify-center shadow-lg">
                <MoveHorizontal className="w-4 h-4" />
              </div>
            </div>

            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />
            <div className="pointer-events-none absolute bottom-3.5 left-4 right-4 flex items-center justify-between text-[11px] font-medium tracking-wider uppercase text-[#F7F5F0]">
              <span className={sliderPos >= 50 ? 'opacity-100' : 'opacity-60'}>
                {beforeOverlayText}
                <span className="hidden sm:inline">{beforeOverlayDetail}</span>
              </span>
              <span className="hidden sm:inline opacity-80">{copy.sliderHint}</span>
              <span className={sliderPos < 50 ? 'opacity-100' : 'opacity-60'}>
                {afterOverlayText}
                <span className="hidden sm:inline">{afterOverlayDetail}</span>
              </span>
            </div>

            <div className="pointer-events-none absolute top-3.5 left-4 bg-[#181818]/85 px-2.5 py-1 font-mono text-[11px] text-[#F7F5F0] tabular-nums">
              {String(activeIndex + 1).padStart(2, '0')} / {String(products.length).padStart(2, '0')}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#1B1410] px-4 py-3 transition-colors">
            <div className="flex items-center gap-1.5" role="group" aria-label="Before and after toggle">
              <button
                type="button"
                onClick={() => setSliderPos(100)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  sliderPos >= 80
                    ? 'bg-[#181818] text-[#F7F5F0] dark:bg-[#C49A6C] dark:text-[#1B1410]'
                    : 'text-[#66625C] dark:text-[#C5B6A2] hover:text-[#181818] dark:hover:text-[#F4EDE2]'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                {beforeLabel}
              </button>
              <button
                type="button"
                onClick={() => setSliderPos(50)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  sliderPos > 20 && sliderPos < 80
                    ? 'bg-[#C49A6C] text-[#181818]'
                    : 'text-[#66625C] dark:text-[#C5B6A2] hover:text-[#181818] dark:hover:text-[#F4EDE2]'
                }`}
              >
                <MoveHorizontal className="w-3.5 h-3.5" />
                50 / 50
              </button>
              <button
                type="button"
                onClick={() => setSliderPos(0)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isAfterDominant && sliderPos <= 20
                    ? 'bg-[#181818] text-[#F7F5F0] dark:bg-[#C49A6C] dark:text-[#1B1410]'
                    : 'text-[#66625C] dark:text-[#C5B6A2] hover:text-[#181818] dark:hover:text-[#F4EDE2]'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                {afterLabel}
              </button>
            </div>

            {products.length > 1 && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={goPrev}
                  className="inline-flex items-center justify-center w-8 h-8 border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#241C16] text-[#181818] dark:text-[#F4EDE2] hover:border-[#181818] dark:hover:border-[#C49A6C] transition-colors cursor-pointer"
                  aria-label="Previous image"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  className="inline-flex items-center justify-center w-8 h-8 border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#241C16] text-[#181818] dark:text-[#F4EDE2] hover:border-[#181818] dark:hover:border-[#C49A6C] transition-colors cursor-pointer"
                  aria-label="Next image"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {/* Compact Multi-Image Gallery Strip inside the Single Card (hidden on mobile; Prev/Next handles navigation cleanly) */}
          <div className="hidden sm:block border-t border-[#E2DDD5] dark:border-[#3E3026] bg-[#EFECE6]/70 dark:bg-[#1E1712] p-3.5 transition-colors">
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
              {products.map((item, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setImgError(false);
                      setSliderPos(50);
                      setActiveIndex(idx);
                    }}
                    className={`text-left border transition-all cursor-pointer overflow-hidden ${
                      isActive
                        ? 'border-[#181818] ring-1 ring-[#181818] bg-[#F7F5F0] dark:border-[#C49A6C] dark:ring-[#C49A6C] dark:bg-[#2D221B]'
                        : 'border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0]/75 dark:bg-[#241C16]/85 opacity-80 hover:opacity-100 hover:border-[#C49A6C]'
                    }`}
                    title={item.titleEn}
                  >
                    <div className="aspect-[16/10] w-full overflow-hidden bg-[#D6D0C5] dark:bg-[#1B1410]">
                      <img
                        src={getFinishedThumb(item)}
                        alt={item.titleEn}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="px-1.5 py-1 truncate text-[10px] font-semibold text-[#181818] dark:text-[#F4EDE2]">
                      {getShortThumbTitle(item)}
                    </div>
                    <div className="hidden sm:block px-1.5 pb-1 truncate text-[9px] text-[#66625C] dark:text-[#C5B6A2]">
                      {getShortThumbSub(item)}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right 5 Columns: Clean Synchronized Details, Star Rating & Actions */}
        <div className="lg:col-span-5 flex flex-col justify-between p-6 sm:p-8 bg-[#F7F5F0] dark:bg-[#241C16] transition-colors">
          <div>
            <div className="flex items-center justify-between gap-2 text-xs text-[#66625C] dark:text-[#C5B6A2]">
              <span>
                {lang === 'en' ? activeProduct.categoryLabelEn : activeProduct.categoryLabelAm} ·{' '}
                {lang === 'en' ? activeProduct.materialLabelEn : activeProduct.materialLabelAm}
              </span>
            </div>

            <h3 className="mt-2 sm:mt-3 font-serif text-2xl sm:text-3xl font-medium tracking-tight text-[#181818] dark:text-[#F4EDE2]">
              {lang === 'en' ? activeProduct.titleEn : activeProduct.titleAm}
            </h3>

            <p className="hidden sm:block mt-2 text-xs font-mono text-[#66625C] dark:text-[#C5B6A2]">
              {lang === 'en'
                ? activeProduct.dimensionsSummaryEn
                : activeProduct.dimensionsSummaryAm}
            </p>

            {/* Star Rating Interactive Row */}
            <div className="mt-4 sm:mt-5 flex items-center justify-between border-y border-[#E2DDD5] dark:border-[#3E3026] py-3">
              <button
                type="button"
                onClick={() => onOpenRating(activeProduct)}
                className="inline-flex items-center gap-2 text-left group/rate cursor-pointer"
              >
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`w-4 h-4 ${
                        star <= Math.round(averageRating)
                          ? 'fill-[#C49A6C] text-[#C49A6C]'
                          : 'text-[#D6D0C5] dark:text-[#4E3E31]'
                      }`}
                    />
                  ))}
                </div>
                <span className="font-mono text-sm font-medium tabular-nums text-[#181818] dark:text-[#F4EDE2]">
                  {averageRating.toFixed(1)}
                </span>
                <span className="text-xs text-[#66625C] dark:text-[#C5B6A2] group-hover/rate:text-[#181818] dark:group-hover/rate:text-[#F4EDE2] underline underline-offset-2">
                  ({totalCount})<span className="hidden sm:inline"> · {copy.rateProduct}</span>
                </span>
              </button>
            </div>

            <ul className="hidden md:block mt-5 space-y-2.5 text-sm text-[#66625C] dark:text-[#C5B6A2]">
              {(lang === 'en' ? activeProduct.featuresEn : activeProduct.featuresAm).map(
                (feat, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#C49A6C]" />
                    <span>{feat}</span>
                  </li>
                )
              )}
            </ul>
          </div>

          <div className="mt-6 sm:mt-8 pt-5 sm:pt-6 border-t border-[#E2DDD5] dark:border-[#3E3026]">
            <div className="font-mono text-2xl font-semibold tabular-nums text-[#181818] dark:text-[#F4EDE2]">
              {formatEtb(material.priceExclVat)}{' '}
              <span className="text-xs font-sans font-normal text-[#66625C] dark:text-[#C5B6A2]">
                {copy.exclVat}
              </span>
            </div>
            <div className="mt-1 font-mono text-xs tabular-nums text-[#66625C] dark:text-[#C5B6A2]">
              {formatEtb(material.priceInclVat)} {copy.inclVat}
              <span className="hidden sm:inline"> · {copy.woodworkOnly}</span>
            </div>

            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => onOrderProduct(activeProduct)}
                className="inline-flex items-center justify-center gap-2 bg-[#181818] dark:bg-[#C49A6C] px-4 py-3 text-xs font-medium tracking-wide text-[#F7F5F0] dark:text-[#1B1410] hover:bg-[#C49A6C] hover:text-[#181818] dark:hover:bg-[#F4EDE2] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{copy.orderThis}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onInspect3D(activeProduct)}
                className="inline-flex items-center justify-center gap-2 border border-[#181818] dark:border-[#C49A6C] px-4 py-3 text-xs font-medium tracking-wide text-[#181818] dark:text-[#F4EDE2] hover:bg-[#181818] hover:text-[#F7F5F0] dark:hover:bg-[#C49A6C] dark:hover:text-[#1B1410] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Box className="w-4 h-4 text-[#C49A6C]" />
                <span>{copy.inspect3d}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
};
