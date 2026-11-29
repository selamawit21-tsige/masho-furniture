import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Film,
  Images,
  MapPin,
  Pause,
  Play,
  X,
} from 'lucide-react';
import {
  CATEGORY_INFO,
  INITIAL_COMPLETED_WORKS,
  KitchenLayout,
  Language,
  MATERIALS,
  MaterialId,
  ProductCategory,
  WORKS_COPY,
  formatEtb,
} from '../data/catalogData';
import { CompletedWorkItem } from '../utils/worksStorage';

interface WorksGalleryPageProps {
  lang: Language;
  customWorks: CompletedWorkItem[];
  onOrderSimilar: (
    category: ProductCategory,
    layout: KitchenLayout,
    material: MaterialId,
    areaM2: number
  ) => void;
  onBackToCatalog: () => void;
}

export const WorksGalleryPage: React.FC<WorksGalleryPageProps> = ({
  lang,
  customWorks,
  onOrderSimilar,
  onBackToCatalog,
}) => {
  const copy = WORKS_COPY[lang];
  const [mediaFilter, setMediaFilter] = useState<'all' | 'photo' | 'video'>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ProductCategory>('all');

  // Lightbox state
  const [lightboxItem, setLightboxItem] = useState<CompletedWorkItem | null>(null);
  const [frameIndex, setFrameIndex] = useState(0);
  const [isReelPlaying, setIsReelPlaying] = useState(true);

  const allWorks = useMemo(
    () => [...customWorks, ...INITIAL_COMPLETED_WORKS],
    [customWorks]
  );

  const filteredWorks = useMemo(
    () =>
      allWorks.filter((item) => {
        const matchMedia = mediaFilter === 'all' || item.mediaType === mediaFilter;
        const matchCat = categoryFilter === 'all' || item.category === categoryFilter;
        return matchMedia && matchCat;
      }),
    [allWorks, mediaFilter, categoryFilter]
  );

  const lightboxFrames = useMemo(() => {
    if (!lightboxItem) return [];
    if (lightboxItem.galleryImages && lightboxItem.galleryImages.length > 0) {
      return lightboxItem.galleryImages;
    }
    return lightboxItem.coverImage ? [lightboxItem.coverImage] : [];
  }, [lightboxItem]);

  // Escape & Arrow navigation in Lightbox
  useEffect(() => {
    if (!lightboxItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxItem(null);
      } else if (e.key === 'ArrowRight' && lightboxFrames.length > 1) {
        setFrameIndex((idx) => (idx + 1) % lightboxFrames.length);
      } else if (e.key === 'ArrowLeft' && lightboxFrames.length > 1) {
        setFrameIndex((idx) => (idx - 1 + lightboxFrames.length) % lightboxFrames.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxItem, lightboxFrames.length]);

  // Auto-advance Ken Burns reel frames for curated photo walkthroughs without native MP4
  useEffect(() => {
    if (
      !lightboxItem ||
      lightboxItem.videoSrc ||
      lightboxItem.mediaType !== 'video' ||
      !isReelPlaying ||
      lightboxFrames.length <= 1
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setFrameIndex((idx) => (idx + 1) % lightboxFrames.length);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [lightboxItem, isReelPlaying, lightboxFrames.length]);

  const openLightbox = (item: CompletedWorkItem) => {
    setLightboxItem(item);
    setFrameIndex(0);
    setIsReelPlaying(true);
  };

  return (
    <div className="bg-[#F7F5F0] dark:bg-[#1B1410] text-[#181818] dark:text-[#F4EDE2] transition-colors">
      <div className="mx-auto max-w-[1360px] px-6 py-12 lg:py-16">
        {/* Top Back + Page Heading */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[#E2DDD5] dark:border-[#3E3026]">
          <div className="max-w-2xl">
            <button
              type="button"
              onClick={onBackToCatalog}
              className="inline-flex items-center gap-2 text-xs font-medium text-[#66625C] dark:text-[#C5B6A2] hover:text-[#181818] dark:hover:text-[#F4EDE2] mb-5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{copy.backCatalog}</span>
            </button>
            <div className="text-xs font-mono uppercase tracking-[0.18em] text-[#C49A6C]">
              {copy.eyebrow}
            </div>
            <h1 className="mt-2 font-serif text-3xl sm:text-5xl font-medium tracking-tight text-[#181818] dark:text-[#F4EDE2]">
              {copy.title}
            </h1>
            <p className="hidden sm:block mt-3 text-sm sm:text-base text-[#66625C] dark:text-[#C5B6A2] leading-relaxed">
              {copy.subtitle}
            </p>
          </div>
        </div>

        {/* Filter Controls Bar */}
        <div className="mt-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div
            className="inline-flex flex-wrap items-center gap-1 bg-[#EFECE6] dark:bg-[#241C16] p-1 border border-[#E2DDD5] dark:border-[#3E3026] self-start"
            role="tablist"
            aria-label="Filter works by media type"
          >
            {(
              [
                { id: 'all', label: copy.filterAll, count: allWorks.length },
                {
                  id: 'photo',
                  label: copy.filterPhotos,
                  count: allWorks.filter((w) => w.mediaType === 'photo').length,
                },
                {
                  id: 'video',
                  label: copy.filterVideos,
                  count: allWorks.filter((w) => w.mediaType === 'video').length,
                },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMediaFilter(tab.id)}
                className={`px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mediaFilter === tab.id
                    ? 'bg-[#181818] text-[#F7F5F0] dark:bg-[#C49A6C] dark:text-[#1B1410]'
                    : 'text-[#66625C] dark:text-[#C5B6A2] hover:text-[#181818] dark:hover:text-[#F4EDE2]'
                }`}
              >
                {tab.label} ({tab.count})
              </button>
            ))}
          </div>

          <div
            className="inline-flex flex-wrap items-center gap-1 bg-[#EFECE6] dark:bg-[#241C16] p-1 border border-[#E2DDD5] dark:border-[#3E3026] self-start"
            role="tablist"
            aria-label="Filter works by product category"
          >
            {(
              [
                { id: 'all', label: lang === 'en' ? 'All Rooms' : 'ሁሉም ክፍሎች' },
                { id: 'kitchen', label: lang === 'en' ? 'Kitchens' : 'ኪችኖች' },
                { id: 'closet', label: lang === 'en' ? 'Walk-in Closets' : 'ቁምሳጥኖች' },
                { id: 'tv-unit', label: lang === 'en' ? 'TV Units' : 'የቲቪ ዩኒቶች' },
                { id: 'open-bar', label: lang === 'en' ? 'Open Bars' : 'ክፍት ባሮች' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategoryFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  categoryFilter === tab.id
                    ? 'bg-[#F7F5F0] text-[#181818] dark:bg-[#C49A6C] dark:text-[#1B1410] shadow-xs'
                    : 'text-[#66625C] dark:text-[#C5B6A2] hover:text-[#181818] dark:hover:text-[#F4EDE2]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Editorial Bento Gallery Grid */}
        {filteredWorks.length === 0 ? (
          <div className="mt-10 border border-[#E2DDD5] dark:border-[#3E3026] bg-[#EFECE6]/40 dark:bg-[#241C16] p-12 text-center text-sm text-[#66625C] dark:text-[#C5B6A2]">
            {copy.emptyState}
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredWorks.map((item, idx) => {
              const isLeadFeature = idx === 0 && filteredWorks.length > 2;
              const catInfo = CATEGORY_INFO[item.category];
              const matInfo = MATERIALS[item.material];
              const photoCount = item.galleryImages?.length || 1;

              return (
                <article
                  key={item.id}
                  onClick={() => openLightbox(item)}
                  className={`group flex flex-col border border-[#E2DDD5] dark:border-[#3E3026] bg-[#EFECE6]/35 dark:bg-[#241C16]/75 hover:border-[#181818] dark:hover:border-[#C49A6C] transition-colors cursor-pointer ${
                    isLeadFeature ? 'lg:col-span-2' : ''
                  }`}
                >
                  <div
                    className={`relative overflow-hidden bg-[#140E0B] ${
                      isLeadFeature ? 'aspect-[16/10] lg:aspect-[16/9]' : 'aspect-[4/3]'
                    }`}
                  >
                    {item.videoSrc ? (
                      <video
                        src={item.videoSrc}
                        muted
                        loop
                        playsInline
                        autoPlay
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <img
                        src={item.coverImage}
                        alt={lang === 'en' ? item.titleEn : item.titleAm}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                    )}

                    {/* Subtle Architectural Media Indicator */}
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#140E0B]/70 to-transparent" />
                    <div className="absolute bottom-3 left-3 inline-flex items-center gap-2 bg-[#181818]/88 px-2.5 py-1 text-[11px] font-mono text-[#F7F5F0]">
                      {item.mediaType === 'video' ? (
                        <>
                          <Film className="w-3.5 h-3.5 text-[#C49A6C]" />
                          <span>{item.durationLabel || 'Video Reel'}</span>
                        </>
                      ) : (
                        <>
                          <Images className="w-3.5 h-3.5 text-[#C49A6C]" />
                          <span>
                            {photoCount} {photoCount === 1 ? 'Photo' : 'Photos'}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Clean Unboxed Typography Below Media */}
                  <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                    <div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-mono text-[#66625C] dark:text-[#C5B6A2]">
                        <span className="inline-flex items-center gap-1 text-[#C49A6C]">
                          <MapPin className="w-3 h-3" />
                          {item.location}
                        </span>
                        <span className="hidden sm:inline">·</span>
                        <span className="hidden sm:inline">
                          {lang === 'en' ? catInfo.nameEn : catInfo.nameAm}
                        </span>
                        <span className="hidden sm:inline">·</span>
                        <span className="hidden sm:inline tabular-nums">{item.areaM2} m²</span>
                      </div>

                      <h2 className="mt-2 font-serif text-xl sm:text-2xl font-medium text-[#181818] dark:text-[#F4EDE2] group-hover:text-[#C49A6C] transition-colors">
                        {lang === 'en' ? item.titleEn : item.titleAm}
                      </h2>

                      <p className="hidden sm:block mt-2 text-xs text-[#66625C] dark:text-[#C5B6A2] leading-relaxed line-clamp-2">
                        {lang === 'en' ? item.summaryEn : item.summaryAm}
                      </p>
                    </div>

                    <div className="mt-5 pt-3 border-t border-[#E2DDD5] dark:border-[#3E3026] flex items-center justify-between gap-3 text-xs font-medium">
                      <span className="font-mono text-[#66625C] dark:text-[#C5B6A2]">
                        {lang === 'en' ? matInfo.nameEn : matInfo.nameAm}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-[#181818] dark:text-[#F4EDE2] group-hover:text-[#C49A6C] transition-colors">
                        <span>{item.mediaType === 'video' ? copy.viewReel : copy.viewPhotos}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Fullscreen Lightbox & Video Walkthrough Viewer */}
      {lightboxItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#120D0A]/92 p-4 sm:p-6 backdrop-blur-sm"
          onClick={() => setLightboxItem(null)}
          role="dialog"
          aria-modal="true"
          aria-label={lang === 'en' ? lightboxItem.titleEn : lightboxItem.titleAm}
        >
          <div
            className="relative w-full max-w-6xl border border-[#3E3026] bg-[#1B1410] text-[#F4EDE2] grid grid-cols-1 lg:grid-cols-12 overflow-hidden shadow-2xl max-h-[92vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close Button */}
            <button
              type="button"
              onClick={() => setLightboxItem(null)}
              className="absolute top-3 right-3 z-20 inline-flex items-center justify-center w-9 h-9 border border-white/25 bg-[#1B1410]/90 text-[#F4EDE2] hover:border-[#C49A6C] hover:text-[#C49A6C] transition-colors cursor-pointer"
              aria-label="Close gallery viewer"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Left Visual / Video Canvas */}
            <div className="lg:col-span-8 relative bg-[#0F0A07] flex flex-col justify-between min-h-[300px] sm:min-h-[440px] lg:min-h-[540px]">
              <div className="relative flex-1 overflow-hidden">
                {lightboxItem.videoSrc ? (
                  <video
                    src={lightboxItem.videoSrc}
                    controls
                    autoPlay
                    playsInline
                    className="h-full w-full max-h-[65vh] object-contain bg-black"
                  />
                ) : (
                  <img
                    key={`${lightboxItem.id}-${frameIndex}`}
                    src={lightboxFrames[frameIndex] || lightboxItem.coverImage}
                    alt={lang === 'en' ? lightboxItem.titleEn : lightboxItem.titleAm}
                    referrerPolicy="no-referrer"
                    className={`h-full w-full max-h-[65vh] object-cover ${
                      lightboxItem.mediaType === 'video' && isReelPlaying
                        ? 'masho-ken-burns'
                        : ''
                    }`}
                  />
                )}

                {/* Frame Nav Arrows for Multi-photo or Reel */}
                {!lightboxItem.videoSrc && lightboxFrames.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setFrameIndex(
                          (idx) => (idx - 1 + lightboxFrames.length) % lightboxFrames.length
                        )
                      }
                      className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 bg-[#1B1410]/80 border border-white/20 flex items-center justify-center text-[#F4EDE2] hover:border-[#C49A6C] cursor-pointer"
                      aria-label="Previous image"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setFrameIndex((idx) => (idx + 1) % lightboxFrames.length)
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 bg-[#1B1410]/80 border border-white/20 flex items-center justify-center text-[#F4EDE2] hover:border-[#C49A6C] cursor-pointer"
                      aria-label="Next image"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>

              {/* Reel Playback Controls or Thumbnail Strip */}
              {!lightboxItem.videoSrc && (
                <div className="border-t border-[#3E3026] bg-[#16100C] px-4 py-3 flex items-center justify-between gap-4">
                  {lightboxItem.mediaType === 'video' ? (
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setIsReelPlaying((p) => !p)}
                        className="inline-flex items-center gap-1.5 bg-[#C49A6C] px-3 py-1.5 text-[11px] font-semibold text-[#1B1410] hover:bg-[#F4EDE2] transition-colors cursor-pointer"
                      >
                        {isReelPlaying ? (
                          <Pause className="w-3.5 h-3.5" />
                        ) : (
                          <Play className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {isReelPlaying
                            ? lang === 'en'
                              ? 'Pause Walkthrough'
                              : 'አቁም'
                            : lang === 'en'
                              ? 'Play Walkthrough'
                              : 'አጫውት'}
                        </span>
                      </button>
                      <span className="font-mono text-[11px] text-[#C5B6A2] tabular-nums">
                        Scene {frameIndex + 1} / {lightboxFrames.length} ·{' '}
                        {lightboxItem.durationLabel || 'Reel'}
                      </span>
                    </div>
                  ) : (
                    <span className="font-mono text-[11px] text-[#C5B6A2] tabular-nums">
                      Photo {frameIndex + 1} / {lightboxFrames.length}
                    </span>
                  )}

                  {lightboxFrames.length > 1 && (
                    <div className="flex items-center gap-1.5 overflow-x-auto">
                      {lightboxFrames.map((src, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setFrameIndex(idx)}
                          className={`w-12 h-8 overflow-hidden border transition-all cursor-pointer shrink-0 ${
                            frameIndex === idx
                              ? 'border-[#C49A6C] opacity-100'
                              : 'border-[#3E3026] opacity-55 hover:opacity-90'
                          }`}
                        >
                          <img
                            src={src}
                            alt={`Frame ${idx + 1}`}
                            className="h-full w-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Right Specification Panel */}
            <div className="lg:col-span-4 p-6 sm:p-8 flex flex-col justify-between bg-[#241C16] overflow-y-auto">
              <div>
                <div className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#C49A6C]">
                  {lightboxItem.location} · {lightboxItem.year}
                </div>
                <h3 className="mt-2 font-serif text-2xl sm:text-3xl font-medium text-[#F4EDE2]">
                  {lang === 'en' ? lightboxItem.titleEn : lightboxItem.titleAm}
                </h3>
                <p className="hidden sm:block mt-3 text-xs sm:text-sm text-[#C5B6A2] leading-relaxed">
                  {lang === 'en' ? lightboxItem.summaryEn : lightboxItem.summaryAm}
                </p>

                <dl className="mt-6 border-y border-[#3E3026] py-4 space-y-2.5 text-xs">
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#9E8F7B]">
                      {lang === 'en' ? 'Discipline' : 'ምድብ'}
                    </dt>
                    <dd className="font-medium text-[#F4EDE2]">
                      {lang === 'en'
                        ? CATEGORY_INFO[lightboxItem.category].nameEn
                        : CATEGORY_INFO[lightboxItem.category].nameAm}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#9E8F7B]">
                      {lang === 'en' ? 'Finish Tier' : 'ማቴሪያል'}
                    </dt>
                    <dd className="font-medium text-[#F4EDE2]">
                      {lang === 'en'
                        ? MATERIALS[lightboxItem.material].nameEn
                        : MATERIALS[lightboxItem.material].nameAm}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#9E8F7B]">
                      {lang === 'en' ? 'Woodwork Area' : 'ስፋት'}
                    </dt>
                    <dd className="font-mono tabular-nums text-[#F4EDE2]">
                      {lightboxItem.areaM2} m²
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#9E8F7B]">
                      {lang === 'en' ? 'Rate (Excl. VAT)' : 'ዋጋ (ያለ ተእታ)'}
                    </dt>
                    <dd className="font-mono tabular-nums text-[#C49A6C]">
                      {formatEtb(MATERIALS[lightboxItem.material].priceExclVat)} ETB / m²
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="mt-6 space-y-3">
                <button
                  type="button"
                  onClick={() => {
                    const target = lightboxItem;
                    setLightboxItem(null);
                    onOrderSimilar(
                      target.category,
                      target.layout || 'l-shaped',
                      target.material,
                      target.areaM2
                    );
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 bg-[#C49A6C] px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-[#1B1410] hover:bg-[#F4EDE2] transition-colors cursor-pointer"
                >
                  <span>{copy.orderSimilar}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
