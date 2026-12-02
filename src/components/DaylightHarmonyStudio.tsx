import React, { useMemo, useState } from 'react';
import { ArrowRight, Images, Moon, Sparkles, Sun, Sunset } from 'lucide-react';
import {
  CATEGORY_INFO,
  HARMONY_COPY,
  Language,
  MATERIALS,
  MaterialId,
  ProductCategory,
  formatEtb,
} from '../data/catalogData';

type LightingMode = 'morning' | 'golden' | 'night';

export interface ArchitecturalPairingSelection {
  floorMaterial: string;
  floorColor: string;
  wallTone: string;
  wallColor: string;
  cabinetryFinish: string;
  lighting: string;
}

interface DaylightHarmonyStudioProps {
  lang: Language;
  onOrderPairing: (
    category: ProductCategory,
    material: MaterialId,
    pairing: ArchitecturalPairingSelection
  ) => void;
  onOpenWorks: () => void;
}

const LIGHT_PRESETS: Record<
  LightingMode,
  {
    id: LightingMode;
    time: string;
    labelEn: string;
    labelAm: string;
    noteEn: string;
    noteAm: string;
    filterClass: string;
  }
> = {
  morning: {
    id: 'morning',
    time: '09:00',
    labelEn: 'Addis Morning Sun',
    labelAm: 'የጠዋት ፀሐይ',
    noteEn: 'Crisp high-altitude daylight revealing true cream & oak undertones.',
    noteAm: 'የጠዋት የተፈጥሮ ብርሃን ትክክለኛውን የክሬም እና የኦክ ቀለም ያሳያል።',
    filterClass: 'brightness-[1.05] contrast-[1.02] saturate-[1.03]',
  },
  golden: {
    id: 'golden',
    time: '17:30',
    labelEn: 'Golden Hour',
    labelAm: 'የምሽት ፀሐይ',
    noteEn: 'Low afternoon warmth softening matte and gloss cabinet edges.',
    noteAm: 'ሞቅ ያለ የከሰዓት ብርሃን የካቢኔቱን ገጽታ ያለሰልሳል።',
    filterClass: 'brightness-[0.96] contrast-[1.06] saturate-[1.14] sepia-[0.14]',
  },
  night: {
    id: 'night',
    time: '21:00',
    labelEn: '3000K LED Night',
    labelAm: '3000K የምሽት ኤልኢዲ',
    noteEn: 'Ambient room lights dimmed so recessed 3000K oak LED niches glow.',
    noteAm: 'የክፍሉ መብራት ሲቀንስ የተቀበረው 3000K የኦክ ኤልኢዲ መብራት ይደምቃል።',
    filterClass: 'brightness-[0.68] contrast-[1.18] saturate-[0.96]',
  },
};

const FLOOR_SWATCHES = [
  { id: 'travertine', nameEn: 'Travertine Cream', nameAm: 'ክሬም እምነበረድ', hex: '#E6DDD0' },
  { id: 'walnut', nameEn: 'Ethiopian Walnut', nameAm: 'የዋልነት እንጨት', hex: '#5E402B' },
  { id: 'basalt', nameEn: 'Honed Basalt', nameAm: 'ጥቁር ድንጋይ', hex: '#3B3936' },
  { id: 'terrazzo', nameEn: 'Sand Terrazzo', nameAm: 'ቴራዞ አሸዋ', hex: '#D3C9BA' },
];

const WALL_SWATCHES = [
  { id: 'alabaster', nameEn: 'Warm Alabaster', nameAm: 'ሞቅ ያለ ነጭ', hex: '#F4EFE6' },
  { id: 'greige', nameEn: 'Greige Plaster', nameAm: 'ግሬጅ ፕላስተር', hex: '#CFC7BA' },
  { id: 'espresso', nameEn: 'Deep Espresso', nameAm: 'ጠቆር ያለ ቡናማ', hex: '#2B2019' },
];

export const DaylightHarmonyStudio: React.FC<DaylightHarmonyStudioProps> = ({
  lang,
  onOrderPairing,
  onOpenWorks,
}) => {
  const copy = HARMONY_COPY[lang];
  const [lightMode, setLightMode] = useState<LightingMode>('night');
  const [category, setCategory] = useState<ProductCategory>('kitchen');
  const [material, setMaterial] = useState<MaterialId>('mixed');
  const [floorId, setFloorId] = useState<string>('walnut');
  const [wallId, setWallId] = useState<string>('alabaster');
  const [splitCompare, setSplitCompare] = useState(false);
  const [splitPos, setSplitPos] = useState(50);

  const activeFloor = FLOOR_SWATCHES.find((f) => f.id === floorId) || FLOOR_SWATCHES[0];
  const activeWall = WALL_SWATCHES.find((w) => w.id === wallId) || WALL_SWATCHES[0];
  const activeMat = MATERIALS[material];
  const activeLight = LIGHT_PRESETS[lightMode];

  const previewImage = useMemo(() => {
    if (category === 'kitchen') {
      if (material === 'uv-gloss') return '/assets/catalog/l_shaped_uv_gloss_ext.jpg';
      if (material === 'matt-uv') return '/assets/catalog/u_shaped_matt_uv_ext.jpg';
      return '/assets/catalog/l_shaped_mixed_ext.jpg';
    }
    return CATEGORY_INFO[category].heroImage;
  }, [category, material]);

  const finishTintColor =
    material === 'uv-gloss' ? '#F3EEE4' : material === 'mixed' ? '#EAE3D6' : '#DFD8CC';

  return (
    <section
      id="harmony-studio"
      className="py-16 lg:py-24 border-b border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#1B1410] transition-colors"
    >
      <div className="mx-auto max-w-[1360px] px-6">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div className="max-w-2xl">
            <div className="text-xs font-mono uppercase tracking-[0.18em] text-[#C49A6C]">
              {copy.eyebrow}
            </div>
            <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-medium tracking-tight text-[#181818] dark:text-[#F4EDE2]">
              {copy.title}
            </h2>
            <p className="hidden sm:block mt-3 text-sm sm:text-base text-[#66625C] dark:text-[#C5B6A2] leading-relaxed">
              {copy.subtitle}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setSplitCompare((v) => !v)}
            className={`inline-flex items-center gap-2 border px-4 py-2.5 text-xs font-medium transition-colors self-start lg:self-auto cursor-pointer ${
              splitCompare
                ? 'border-[#181818] bg-[#181818] text-[#F7F5F0] dark:border-[#C49A6C] dark:bg-[#C49A6C] dark:text-[#1B1410]'
                : 'border-[#E2DDD5] dark:border-[#3E3026] bg-[#EFECE6] dark:bg-[#241C16] text-[#181818] dark:text-[#F4EDE2] hover:border-[#C49A6C]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-[#C49A6C]" />
            <span>
              {splitCompare
                ? lang === 'en'
                  ? 'Exit Day / Night Split'
                  : 'ሙሉ ዕይታ'
                : lang === 'en'
                  ? 'Split Compare: Morning vs 3000K Night'
                  : 'ጠዋት እና ምሽት ንጽጽር'}
            </span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 border border-[#E2DDD5] dark:border-[#3E3026] bg-[#EFECE6]/45 dark:bg-[#241C16]">
          {/* Left Interactive Atmospheric Visual Viewport */}
          <div className="lg:col-span-7 flex flex-col border-b lg:border-b-0 lg:border-r border-[#E2DDD5] dark:border-[#3E3026]">
            {/* 3-Stage Time-of-Day Bar */}
            <div className="p-4 border-b border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#1E1712] flex flex-wrap items-center justify-between gap-3">
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#66625C] dark:text-[#C5B6A2]">
                {copy.lightLabel}
              </div>
              <div className="inline-flex flex-wrap items-center gap-1 bg-[#EFECE6] dark:bg-[#140E0B] p-1 border border-[#E2DDD5] dark:border-[#3E3026]">
                {(
                  [
                    { id: 'morning', icon: Sun },
                    { id: 'golden', icon: Sunset },
                    { id: 'night', icon: Moon },
                  ] as const
                ).map(({ id, icon: Icon }) => {
                  const preset = LIGHT_PRESETS[id];
                  const isActive = !splitCompare && lightMode === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setSplitCompare(false);
                        setLightMode(id);
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        isActive
                          ? 'bg-[#181818] text-[#F7F5F0] dark:bg-[#C49A6C] dark:text-[#1B1410]'
                          : 'text-[#66625C] dark:text-[#C5B6A2] hover:text-[#181818] dark:hover:text-[#F4EDE2]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline font-mono text-[11px] opacity-75">
                        {preset.time}
                      </span>
                      <span>{lang === 'en' ? preset.labelEn : preset.labelAm}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Room Preview Canvas */}
            <div className="relative aspect-[16/10] sm:aspect-[16/10] overflow-hidden bg-[#16110D] select-none">
              {splitCompare ? (
                <>
                  {/* Base: Night 3000K */}
                  <img
                    src={previewImage}
                    alt="3000K Night Preview"
                    loading="lazy"
                    decoding="async"
                    className={`absolute inset-0 h-full w-full object-cover transition-all duration-700 ${LIGHT_PRESETS.night.filterClass}`}
                  />
                  {/* Warm 3000K LED Radial Pool Overlay on Night Side */}
                  <div
                    className="pointer-events-none absolute inset-0 mix-blend-screen transition-opacity duration-700"
                    style={{
                      background:
                        'radial-gradient(circle at 52% 46%, rgba(236, 178, 102, 0.55) 0%, rgba(196, 154, 108, 0.22) 32%, transparent 66%)',
                    }}
                  />

                  {/* Clipped Morning Half */}
                  <div
                    className="absolute inset-0 overflow-hidden"
                    style={{ clipPath: `inset(0 ${100 - splitPos}% 0 0)` }}
                  >
                    <img
                      src={previewImage}
                      alt="Addis Morning Sunlight Preview"
                      loading="lazy"
                      decoding="async"
                      className={`h-full w-full object-cover ${LIGHT_PRESETS.morning.filterClass}`}
                    />
                  </div>

                  {/* Vertical Divider */}
                  <div
                    className="pointer-events-none absolute inset-y-0 z-10 w-[2px] bg-[#F7F5F0]"
                    style={{ left: `${splitPos}%` }}
                  />
                  <input
                    type="range"
                    min={10}
                    max={90}
                    value={splitPos}
                    onChange={(e) => setSplitPos(Number(e.target.value))}
                    aria-label="Compare Addis morning sunlight versus 3000K LED night"
                    className="absolute inset-0 z-20 h-full w-full opacity-0 cursor-ew-resize"
                  />

                  <span className="pointer-events-none absolute top-3 left-3 z-10 bg-[#181818]/85 px-2.5 py-1 text-[11px] font-mono text-[#F7F5F0]">
                    09:00 Addis Sun
                  </span>
                  <span className="pointer-events-none absolute top-3 right-3 z-10 bg-[#181818]/85 px-2.5 py-1 text-[11px] font-mono text-[#E5B887]">
                    21:00 3000K LED
                  </span>
                </>
              ) : (
                <>
                  <img
                    src={previewImage}
                    alt={`${CATEGORY_INFO[category].nameEn} under ${activeLight.labelEn}`}
                    loading="lazy"
                    decoding="async"
                    className={`h-full w-full object-cover transition-all duration-700 ${activeLight.filterClass}`}
                  />
                  {/* Directional Natural Light or 3000K LED Overlay */}
                  <div
                    className="pointer-events-none absolute inset-0 transition-opacity duration-700"
                    style={{
                      opacity: lightMode === 'morning' ? 0.3 : lightMode === 'golden' ? 0.55 : 0.9,
                      mixBlendMode: lightMode === 'night' ? 'screen' : 'soft-light',
                      background:
                        lightMode === 'morning'
                          ? 'linear-gradient(125deg, rgba(255,252,242,0.55) 0%, transparent 60%)'
                          : lightMode === 'golden'
                            ? 'linear-gradient(115deg, rgba(229,169,92,0.65) 0%, rgba(196,154,108,0.2) 55%, transparent 85%)'
                            : 'radial-gradient(circle at 52% 46%, rgba(236, 178, 102, 0.58) 0%, rgba(196, 154, 108, 0.24) 34%, transparent 68%)',
                    }}
                  />
                </>
              )}

              {/* Bottom Caption Strip */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#120D0A]/85 via-[#120D0A]/45 to-transparent p-3 sm:p-4 flex items-end justify-end sm:justify-between gap-4">
                <p className="hidden sm:block text-xs text-[#F4EDE2]/95">
                  {splitCompare
                    ? lang === 'en'
                      ? 'Drag across the room to compare high-altitude morning light with evening 3000K LEDs.'
                      : 'የጠዋት ፀሐይን እና የምሽት 3000K ኤልኢዲ ብርሃንን ለማነጻጸር ወደ ጎን ይጎትቱ።'
                    : lang === 'en'
                      ? activeLight.noteEn
                      : activeLight.noteAm}
                </p>
                <span className="font-mono text-[11px] text-[#C49A6C] shrink-0">
                  {activeLight.time} · 3000K
                </span>
              </div>
            </div>

            {/* Category & MASHO Finish Controls */}
            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#F7F5F0] dark:bg-[#1E1712] border-t border-[#E2DDD5] dark:border-[#3E3026]">
              <div>
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#66625C] dark:text-[#C5B6A2] mb-2">
                  {copy.categoryLabel}
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {(['kitchen', 'closet', 'tv-unit', 'open-bar'] as ProductCategory[]).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`px-2.5 py-2 text-left text-[11px] font-medium border transition-colors cursor-pointer ${
                        category === cat
                          ? 'border-[#181818] bg-[#181818] text-[#F7F5F0] dark:border-[#C49A6C] dark:bg-[#C49A6C] dark:text-[#1B1410]'
                          : 'border-[#E2DDD5] dark:border-[#3E3026] text-[#181818] dark:text-[#F4EDE2] hover:border-[#C49A6C]'
                      }`}
                    >
                      {cat === 'kitchen'
                        ? lang === 'en'
                          ? 'Kitchens'
                          : 'ኪችኖች'
                        : cat === 'closet'
                          ? lang === 'en'
                            ? 'Closets'
                            : 'ቁምሳጥን'
                          : cat === 'tv-unit'
                            ? lang === 'en'
                              ? 'TV Units'
                              : 'ቲቪ ዩኒት'
                            : lang === 'en'
                              ? 'Open Bars'
                              : 'ክፍት ባር'}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#66625C] dark:text-[#C5B6A2] mb-2">
                  {copy.finishLabel}
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['uv-gloss', 'mixed', 'matt-uv'] as MaterialId[]).map((matKey) => {
                    const spec = MATERIALS[matKey];
                    return (
                      <button
                        key={matKey}
                        type="button"
                        onClick={() => setMaterial(matKey)}
                        className={`px-2.5 py-2 text-left text-[11px] font-medium border transition-colors cursor-pointer ${
                          material === matKey
                            ? 'border-[#181818] bg-[#181818] text-[#F7F5F0] dark:border-[#C49A6C] dark:bg-[#C49A6C] dark:text-[#1B1410]'
                            : 'border-[#E2DDD5] dark:border-[#3E3026] text-[#181818] dark:text-[#F4EDE2] hover:border-[#C49A6C]'
                        }`}
                      >
                        {matKey === 'uv-gloss'
                          ? 'UV Gloss'
                          : matKey === 'mixed'
                            ? 'Mixed'
                            : 'Matt UV'}
                        <span className="block font-mono text-[10px] opacity-75">
                          {formatEtb(spec.priceExclVat)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Right Live Material Sample Board */}
          <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between bg-[#F7F5F0] dark:bg-[#241C16]">
            <div>
              <div className="hidden md:block text-[11px] font-mono uppercase tracking-[0.18em] text-[#C49A6C]">
                {copy.boardTitle}
              </div>

              {/* Layered Architectural Material Composition (Desktop/Tablet) */}
              <div
                className="hidden md:block mt-4 border border-[#E2DDD5] dark:border-[#3E3026] p-5 transition-colors duration-300"
                style={{ backgroundColor: activeWall.hex }}
              >
                <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider mix-blend-difference text-white">
                  <span>Wall: {lang === 'en' ? activeWall.nameEn : activeWall.nameAm}</span>
                  <span>{activeLight.time}</span>
                </div>

                {/* Overlapping Cabinet + Honey Oak 3000K + Client Floor Stack */}
                <div className="mt-4 grid grid-cols-12 gap-2 items-stretch h-36">
                  {/* Cabinet Door Sample */}
                  <div
                    className="col-span-6 border border-black/15 p-3 flex flex-col justify-between shadow-sm transition-colors duration-300"
                    style={{ backgroundColor: finishTintColor }}
                  >
                    <span className="text-[10px] font-mono uppercase text-[#181818]/70">
                      MASHO Front
                    </span>
                    <div>
                      <div className="text-xs font-semibold text-[#181818]">
                        {lang === 'en' ? activeMat.nameEn : activeMat.nameAm}
                      </div>
                      <div className="text-[10px] text-[#66625C]">
                        {lang === 'en' ? activeMat.subtitleEn : activeMat.subtitleAm}
                      </div>
                    </div>
                  </div>

                  {/* Recessed Honey Oak + 3000K LED Strip */}
                  <div className="col-span-2 bg-[#C49A6C] border border-black/15 flex flex-col items-center justify-between py-2.5 text-[#181818]">
                    <div
                      className={`w-1.5 h-16 rounded-full transition-all duration-500 ${
                        lightMode === 'night'
                          ? 'bg-[#FFE7B3] shadow-[0_0_16px_4px_rgba(255,222,148,0.85)]'
                          : 'bg-[#FFF3D6]/85'
                      }`}
                    />
                    <span className="text-[9px] font-mono uppercase tracking-tight">Oak LED</span>
                  </div>

                  {/* Client Floor Sample */}
                  <div
                    className="col-span-4 border border-black/20 p-3 flex flex-col justify-between transition-colors duration-300"
                    style={{ backgroundColor: activeFloor.hex }}
                  >
                    <span className="text-[10px] font-mono uppercase mix-blend-difference text-white/85">
                      Floor
                    </span>
                    <div className="text-[11px] font-medium mix-blend-difference text-white">
                      {lang === 'en' ? activeFloor.nameEn : activeFloor.nameAm}
                    </div>
                  </div>
                </div>
              </div>

              {/* Floor & Wall Swatch Pickers */}
              <div className="mt-6 space-y-4">
                <div>
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="font-semibold text-[#181818] dark:text-[#F4EDE2]">
                      {copy.floorLabel}
                    </span>
                    <span className="text-[#66625C] dark:text-[#C5B6A2]">
                      {lang === 'en' ? activeFloor.nameEn : activeFloor.nameAm}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {FLOOR_SWATCHES.map((sw) => (
                      <button
                        key={sw.id}
                        type="button"
                        onClick={() => setFloorId(sw.id)}
                        className={`h-9 border transition-all cursor-pointer ${
                          floorId === sw.id
                            ? 'border-[#181818] dark:border-[#C49A6C] ring-2 ring-[#C49A6C]'
                            : 'border-[#E2DDD5] dark:border-[#3E3026]'
                        }`}
                        style={{ backgroundColor: sw.hex }}
                        title={lang === 'en' ? sw.nameEn : sw.nameAm}
                        aria-label={sw.nameEn}
                        aria-pressed={floorId === sw.id}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="font-semibold text-[#181818] dark:text-[#F4EDE2]">
                      {copy.wallLabel}
                    </span>
                    <span className="text-[#66625C] dark:text-[#C5B6A2]">
                      {lang === 'en' ? activeWall.nameEn : activeWall.nameAm}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {WALL_SWATCHES.map((sw) => (
                      <button
                        key={sw.id}
                        type="button"
                        onClick={() => setWallId(sw.id)}
                        className={`h-8 border transition-all cursor-pointer ${
                          wallId === sw.id
                            ? 'border-[#181818] dark:border-[#C49A6C] ring-2 ring-[#C49A6C]'
                            : 'border-[#E2DDD5] dark:border-[#3E3026]'
                        }`}
                        style={{ backgroundColor: sw.hex }}
                        title={lang === 'en' ? sw.nameEn : sw.nameAm}
                        aria-label={sw.nameEn}
                        aria-pressed={wallId === sw.id}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Rate & Reflectance Notes */}
              <div className="mt-6 border-t border-[#E2DDD5] dark:border-[#3E3026] pt-4 flex items-baseline justify-between gap-2">
                <div>
                  <div className="text-xs text-[#66625C] dark:text-[#C5B6A2]">
                    {lang === 'en' ? activeMat.nameEn : activeMat.nameAm}
                  </div>
                  <div className="font-mono text-xl font-semibold tabular-nums text-[#181818] dark:text-[#F4EDE2]">
                    {formatEtb(activeMat.priceExclVat)}{' '}
                    <span className="text-xs font-sans font-normal text-[#66625C] dark:text-[#C5B6A2]">
                      ETB / m²
                    </span>
                  </div>
                </div>
                <div className="text-right font-mono text-[11px] tabular-nums text-[#66625C] dark:text-[#C5B6A2]">
                  {formatEtb(activeMat.priceInclVat)} ETB (VAT)
                </div>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() =>
                  onOrderPairing(category, material, {
                    floorMaterial: activeFloor.nameEn,
                    floorColor: activeFloor.hex,
                    wallTone: activeWall.nameEn,
                    wallColor: activeWall.hex,
                    cabinetryFinish: activeMat.nameEn,
                    lighting: `${activeLight.labelEn} (${activeLight.time})`,
                  })
                }
                className="inline-flex items-center justify-center gap-2 bg-[#181818] dark:bg-[#C49A6C] px-4 py-3 text-xs font-semibold text-[#F7F5F0] dark:text-[#1B1410] hover:bg-[#C49A6C] hover:text-[#181818] transition-colors cursor-pointer"
              >
                <span>{copy.orderPairing}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onOpenWorks}
                className="inline-flex items-center justify-center gap-2 border border-[#181818] dark:border-[#C49A6C] px-4 py-3 text-xs font-medium text-[#181818] dark:text-[#F4EDE2] hover:bg-[#181818] hover:text-[#F7F5F0] dark:hover:bg-[#C49A6C] dark:hover:text-[#1B1410] transition-colors cursor-pointer"
              >
                <Images className="w-3.5 h-3.5 text-[#C49A6C]" />
                <span>{copy.seeWorks}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
