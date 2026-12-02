import type { KitchenLayout, Language, ProductCategory } from '../data/catalogData';

interface AreaMeasurementGuideProps {
  category: ProductCategory;
  layout: KitchenLayout;
  onLayoutChange: (layout: KitchenLayout) => void;
  shapeHeading: string;
  lang: Language;
  mainRunSectionsCm: number[];
  mainRunCm: number;
  sideRun1Cm: number;
  sideRun2Cm: number;
  upperHeightCm: number;
  backsplashHeightCm: number;
  baseHeightCm: number;
  widthCm: number;
  heightCm: number;
  tvSizeIn: number;
  tvOpeningWidthCm: number;
  tvOpeningHeightCm: number;
  areaM2: number;
  checkedMeasurements: Record<string, string>;
  onMeasurementToggle: (id: string, labelEn: string) => void;
}

const MEASUREMENT_CHECKLISTS: Record<
  ProductCategory,
  { id: string; labelEn: string; labelAm: string }[]
> = {
  kitchen: [
    { id: 'refrigerator', labelEn: 'Refrigerator — full body size', labelAm: 'ማቀዝቀዣ — ሙሉ መጠን' },
    { id: 'oven', labelEn: 'Oven — bottom cabinet size', labelAm: 'ምድጃ — የታችኛው ካቢኔት መጠን' },
    { id: 'microwave', labelEn: 'Microwave — full body size', labelAm: 'ማይክሮዌቭ — ሙሉ መጠን' },
    { id: 'horizontal', labelEn: 'Horizontal — each cabinet run', labelAm: 'አግድም — እያንዳንዱ የካቢኔት መስመር' },
    { id: 'vertical', labelEn: 'Vertical — floor to ceiling', labelAm: 'ቁመት — ከወለል እስከ ጣሪያ' },
    { id: 'sink', labelEn: 'Kitchen sink — size and position', labelAm: 'የኩሽና ሲንክ — መጠን እና ቦታ' },
  ],
  closet: [
    { id: 'front-width', labelEn: 'Full outside front width', labelAm: 'የውጭ የፊት ስፋት' },
    { id: 'total-height', labelEn: 'Floor-to-ceiling height', labelAm: 'ከወለል እስከ ጣሪያ ቁመት' },
    { id: 'depth-layout', labelEn: 'Depth and internal layout', labelAm: 'ጥልቀት እና የውስጥ አቀማመጥ' },
  ],
  'tv-unit': [
    { id: 'unit-width', labelEn: 'TV unit outside width', labelAm: 'የቲቪ ዩኒት ውጫዊ ስፋት' },
    { id: 'unit-height', labelEn: 'TV unit outside height', labelAm: 'የቲቪ ዩኒት ውጫዊ ቁመት' },
    { id: 'tv-diagonal', labelEn: 'TV screen diagonal (inches)', labelAm: 'የቲቪ ስክሪን ሰያፍ መጠን (ኢንች)' },
  ],
  'open-bar': [
    { id: 'front-width', labelEn: 'Full front width', labelAm: 'ሙሉ የፊት ስፋት' },
    { id: 'total-height', labelEn: 'Full height', labelAm: 'ሙሉ ቁመት' },
    { id: 'counter-shelves', labelEn: 'Counter depth and shelf openings', labelAm: 'የጠረጴዛ ጥልቀት እና የመደርደሪያ ክፍተቶች' },
  ],
};

const KITCHEN_LAYOUTS: {
  id: KitchenLayout;
  labelEn: string;
  labelAm: string;
  sides: number;
}[] = [
  { id: 'straight', labelEn: 'Straight kitchen', labelAm: 'ቀጥተኛ ኩሽና', sides: 0 },
  { id: 'l-shaped', labelEn: 'L-shaped kitchen', labelAm: 'ኤል-ቅርጽ ኩሽና', sides: 1 },
  { id: 'u-shaped', labelEn: 'U-shaped kitchen', labelAm: 'ዩ-ቅርጽ ኩሽና', sides: 2 },
];

function KitchenPlan({ layout }: { layout: KitchenLayout }) {
  if (layout === 'straight') {
    return (
      <>
        <path d="M56 34H344V132M56 34V132" fill="none" stroke="#181818" strokeWidth="5" />
        <path d="M66 43H334V78H66z" fill="#D9B58C" stroke="#8F6A45" strokeWidth="2" />
        <path d="M158 43v35M248 43v35" stroke="#8F6A45" strokeWidth="2" />
      </>
    );
  }
  if (layout === 'l-shaped') {
    return (
      <>
        <path d="M48 34H352V142H250V78H48z" fill="none" stroke="#181818" strokeWidth="5" />
        <path d="M58 43H342V78H250V68H58z" fill="#D9B58C" stroke="#8F6A45" strokeWidth="2" />
        <path d="M259 78v54M342 78v54" stroke="#8F6A45" strokeWidth="2" />
      </>
    );
  }
  return (
    <>
      <path d="M48 34H352V142H260V78H140V142H48z" fill="none" stroke="#181818" strokeWidth="5" />
      <path d="M58 43H342V78H58zM58 78H92V132H58zM308 78H342V132H308z" fill="#D9B58C" stroke="#8F6A45" strokeWidth="2" />
      <path d="M140 78v-8M260 78v-8" stroke="#8F6A45" strokeWidth="2" />
    </>
  );
}

export function AreaMeasurementGuide({
  category,
  layout,
  onLayoutChange,
  shapeHeading,
  lang,
  mainRunSectionsCm,
  mainRunCm,
  sideRun1Cm,
  sideRun2Cm,
  upperHeightCm,
  backsplashHeightCm,
  baseHeightCm,
  widthCm,
  heightCm,
  tvSizeIn,
  tvOpeningWidthCm,
  tvOpeningHeightCm,
  areaM2,
  checkedMeasurements,
  onMeasurementToggle,
}: AreaMeasurementGuideProps) {
  const isAmharic = lang === 'am';
  const isKitchen = category === 'kitchen';
  const selectedSideRuns =
    layout === 'straight' ? [] : layout === 'l-shaped' ? [sideRun1Cm] : [sideRun1Cm, sideRun2Cm];
  const totalRunCm = mainRunCm + selectedSideRuns.reduce((total, sideRun) => total + sideRun, 0);
  const upperAreaM2 = (totalRunCm * upperHeightCm) / 10000;
  const baseAreaM2 = (totalRunCm * baseHeightCm) / 10000;
  const totalKitchenHeightCm = upperHeightCm + backsplashHeightCm + baseHeightCm;
  const elevationWidth = 440;
  let sectionOffsetCm = 0;
  const elevationSections = mainRunSectionsCm.map((section, index) => {
    const x = 112 + (sectionOffsetCm / mainRunCm) * elevationWidth;
    const width = (section / mainRunCm) * elevationWidth;
    sectionOffsetCm += section;
    return { index, section, x, width };
  });
  const elevationScale = 220 / totalKitchenHeightCm;
  const upperHeightPx = upperHeightCm * elevationScale;
  const backsplashHeightPx = backsplashHeightCm * elevationScale;
  const baseHeightPx = baseHeightCm * elevationScale;
  const upperY = 62;
  const backsplashY = upperY + upperHeightPx;
  const baseY = backsplashY + backsplashHeightPx;

  return (
    <div className="border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#241C16] p-4 sm:p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#C49A6C]">
            {isAmharic ? 'የሚቆጠረው ስፋት' : 'AREA BEING COUNTED'}
          </div>
          <p className="mt-1 text-xs text-[#66625C] dark:text-[#C5B6A2]">
            {isKitchen
              ? isAmharic
                ? 'የላይኛውና የታችኛው ካቢኔት ፊት ይቆጠራል፤ የጀርባ ግድግዳው ለልኬት ይገባል ግን በዋጋ አይቆጠርም።'
                : 'Upper and base cabinet fronts are priced; the backsplash is measured for layout but not priced.'
              : category === 'tv-unit'
                ? isAmharic
                  ? 'የቲቪ ዩኒቱ የፊት ገጽታ ይቆጠራል፤ በቲቪ ኢንች መጠን የተገመተው የስክሪን ስፋት ይቀነሳል።'
                  : 'TV unit fronts are counted; estimated screen area from the TV size is subtracted.'
              : isAmharic
                ? 'በምስሉ የደመቀው የፊት ገጽታ ብቻ።'
                : 'Only the highlighted furniture front is counted.'}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <div className="font-mono text-xl font-semibold tabular-nums text-[#181818] dark:text-[#F4EDE2]">
            {areaM2.toFixed(2)} m²
          </div>
          <div className="text-[10px] uppercase tracking-wider text-[#66625C] dark:text-[#C5B6A2]">
            {isAmharic ? 'ጠቅላላ የፊት ስፋት' : 'total face area'}
          </div>
        </div>
      </div>

      {isKitchen ? (
        <div className="mt-5">
          <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#181818] dark:text-[#F4EDE2]">
            {shapeHeading}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {KITCHEN_LAYOUTS.map((option) => (
              <button
                key={option.id}
                type="button"
                aria-pressed={layout === option.id}
                onClick={() => onLayoutChange(option.id)}
                className={`w-full border p-3 text-left transition-colors cursor-pointer ${
                  layout === option.id
                    ? 'border-[#C49A6C] bg-[#EFECE6] dark:bg-[#30241B] ring-1 ring-[#C49A6C]'
                    : 'border-[#E2DDD5] dark:border-[#3E3026] bg-white dark:bg-[#1B1410] hover:border-[#C49A6C]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#181818] dark:text-[#F4EDE2]">
                    {isAmharic ? option.labelAm : option.labelEn}
                  </span>
                  <span
                    aria-hidden="true"
                    className={`grid h-5 w-5 shrink-0 place-items-center rounded-sm border text-[11px] ${
                      layout === option.id
                        ? 'border-[#181818] bg-[#181818] text-white dark:border-[#C49A6C] dark:bg-[#C49A6C] dark:text-[#181818]'
                        : 'border-[#B8B1A5] text-transparent'
                    }`}
                  >
                    ✓
                  </span>
                </div>
                <svg viewBox="0 0 400 160" role="img" aria-label={isAmharic ? option.labelAm : option.labelEn} className="mt-2 h-28 w-full">
                  <rect x="14" y="12" width="372" height="136" fill="#F7F5F0" stroke="#E2DDD5" />
                  <KitchenPlan layout={option.id} />
                  <path d="M56 20H344" stroke="#66625C" strokeWidth="1.5" />
                  <path d="M56 16v8M344 16v8" stroke="#66625C" strokeWidth="1.5" />
                  <text x="200" y="15" textAnchor="middle" fill="#181818" fontSize="11" fontFamily="monospace">
                    {mainRunCm} cm
                  </text>
                  {option.sides > 0 && (
                    <>
                      <path d="M362 78V132M358 78h8M358 132h8" stroke="#66625C" strokeWidth="1.5" />
                      <text x="375" y="108" fill="#181818" fontSize="10" fontFamily="monospace">
                        {sideRun1Cm}
                      </text>
                    </>
                  )}
                  <text x="200" y="157" textAnchor="middle" fill="#66625C" fontSize="10" fontFamily="monospace">
                    {isAmharic
                      ? `ጠቅላላ ቁመት: ${totalKitchenHeightCm} ሴ.ሜ`
                      : `CABINET + WORK AREA HEIGHT: ${totalKitchenHeightCm} cm`}
                  </text>
                </svg>
                <div className="flex justify-between border-t border-[#E2DDD5] dark:border-[#3E3026] pt-2 text-[10px] font-mono text-[#66625C] dark:text-[#C5B6A2]">
                  <span>{isAmharic ? `ዋና: ${mainRunCm}` : `Main: ${mainRunCm} cm`}</span>
                  <span>
                    {option.sides === 0
                      ? isAmharic
                        ? 'ቀጥተኛ'
                        : '1 run'
                      : isAmharic
                        ? option.sides === 1
                          ? `ጎን: ${sideRun1Cm} ሴ.ሜ`
                          : `ጎኖች: ${sideRun1Cm} + ${sideRun2Cm} ሴ.ሜ`
                        : option.sides === 1
                          ? `Side: ${sideRun1Cm} cm`
                          : `Sides: ${sideRun1Cm} + ${sideRun2Cm} cm`}
                  </span>
                </div>
              </button>
            ))}
          </div>
          <div className="mt-4 border border-[#E2DDD5] dark:border-[#3E3026] bg-white dark:bg-[#1B1410] p-3 sm:p-4">
            <div className="mb-1 text-xs font-semibold text-[#181818] dark:text-[#F4EDE2]">
              {isAmharic ? 'የኩሽና ልኬት መመሪያ' : 'KITCHEN MEASUREMENT GUIDE'}
            </div>
            <p className="mb-2 text-[11px] leading-relaxed text-[#66625C] dark:text-[#C5B6A2]">
              {isAmharic
                ? 'እያንዳንዱን የፊት ክፍል ስፋት እና ሶስቱን ቁመቶች ይለኩ። የጀርባ ግድግዳው ይለካል ነገር ግን በዋጋ አይቆጠርም።'
                : 'Measure each front section width and all three heights. The backsplash is measured for the layout but is not included in the cabinet-front price.'}
            </p>
            <svg
              viewBox="0 0 600 330"
              role="img"
              aria-label={
                isAmharic
                  ? `የኩሽና ልኬት፤ ዋና መስመር ${mainRunCm} ሴ.ሜ፣ የላይኛው ${upperHeightCm}፣ የጀርባ ግድግዳ ${backsplashHeightCm}፣ የታችኛው ${baseHeightCm} ሴ.ሜ`
                  : `Kitchen measurements: main run ${mainRunCm} cm; upper ${upperHeightCm} cm, backsplash ${backsplashHeightCm} cm, base ${baseHeightCm} cm`
              }
              className="w-full"
            >
              <path d="M112 42H552M112 36v12M552 36v12" stroke="#66625C" strokeWidth="1.5" />
              <text x="332" y="30" textAnchor="middle" fill="#181818" fontSize="13" fontFamily="monospace">
                {isAmharic ? `ዋና መስመር: ${mainRunCm} ሴ.ሜ` : `MAIN RUN TOTAL: ${mainRunCm} cm`}
              </text>
              <rect x="112" y={upperY} width={elevationWidth} height={upperHeightPx} fill="#D9B58C" stroke="#8F6A45" strokeWidth="2" />
              <rect x="112" y={backsplashY} width={elevationWidth} height={backsplashHeightPx} fill="#F1EEE8" stroke="#B8B1A5" strokeWidth="2" />
              <rect x="112" y={baseY} width={elevationWidth} height={baseHeightPx} fill="#B88958" stroke="#8F6A45" strokeWidth="2" />
              {elevationSections.slice(0, -1).map((section) => (
                <path
                  key={`section-line-${section.index}`}
                  d={`M${section.x + section.width} ${upperY}V${baseY + baseHeightPx}`}
                  stroke="#8F6A45"
                  strokeWidth="1.5"
                />
              ))}
              <text x="332" y={upperY + upperHeightPx / 2 + 4} textAnchor="middle" fill="#181818" fontSize="12" fontFamily="monospace">
                {isAmharic ? `የላይኛው ካቢኔት: ${upperHeightCm} ሴ.ሜ` : `UPPER CABINET: ${upperHeightCm} cm`}
              </text>
              <text x="332" y={backsplashY + backsplashHeightPx / 2 + 4} textAnchor="middle" fill="#66625C" fontSize="11" fontFamily="monospace">
                {isAmharic ? `የሥራ ቦታ: ${backsplashHeightCm} ሴ.ሜ · አይቆጠርም` : `BACKSPLASH: ${backsplashHeightCm} cm · not priced`}
              </text>
              <text x="332" y={baseY + baseHeightPx / 2 + 4} textAnchor="middle" fill="#181818" fontSize="12" fontFamily="monospace">
                {isAmharic ? `የታችኛው ካቢኔት: ${baseHeightCm} ሴ.ሜ` : `BASE CABINET: ${baseHeightCm} cm`}
              </text>
              <path d={`M92 ${upperY}V${upperY + upperHeightPx}M87 ${upperY}h10M87 ${upperY + upperHeightPx}h10`} stroke="#66625C" strokeWidth="1.5" />
              <path d={`M92 ${backsplashY}V${backsplashY + backsplashHeightPx}M87 ${backsplashY}h10M87 ${backsplashY + backsplashHeightPx}h10`} stroke="#66625C" strokeWidth="1.5" />
              <path d={`M92 ${baseY}V${baseY + baseHeightPx}M87 ${baseY}h10M87 ${baseY + baseHeightPx}h10`} stroke="#66625C" strokeWidth="1.5" />
              <text x="78" y={upperY + upperHeightPx / 2 + 3} textAnchor="end" fill="#181818" fontSize="10" fontFamily="monospace">
                {upperHeightCm} cm
              </text>
              <text x="78" y={backsplashY + backsplashHeightPx / 2 + 3} textAnchor="end" fill="#181818" fontSize="10" fontFamily="monospace">
                {backsplashHeightCm} cm
              </text>
              <text x="78" y={baseY + baseHeightPx / 2 + 3} textAnchor="end" fill="#181818" fontSize="10" fontFamily="monospace">
                {baseHeightCm} cm
              </text>
              {elevationSections.map((section) => (
                <g key={`section-label-${section.index}`}>
                  <path
                    d={`M${section.x} 303V310M${section.x + section.width} 303V310M${section.x} 307H${section.x + section.width}`}
                    stroke="#66625C"
                    strokeWidth="1"
                  />
                  <text
                    x={section.x + section.width / 2}
                    y="324"
                    textAnchor="middle"
                    fill="#181818"
                    fontSize={section.width < 42 ? '9' : '11'}
                    fontFamily="monospace"
                  >
                    {section.section} cm
                  </text>
                </g>
              ))}
            </svg>
          </div>
        </div>
      ) : (
        <div className="mt-5 border border-[#E2DDD5] dark:border-[#3E3026] bg-white dark:bg-[#1B1410] p-3">
          <svg
            viewBox="0 0 600 270"
            role="img"
            aria-label={
              isAmharic
                ? `የ${category} የፊት ገጽታ፤ ስፋት ${widthCm} ሴ.ሜ፣ ቁመት ${heightCm} ሴ.ሜ`
                : `${category} front guide, ${widthCm} cm wide by ${heightCm} cm tall`
            }
            className="w-full"
          >
            <path d="M52 238H548" stroke="#D6D0C5" strokeWidth="2" />
            <path d="M132 45H468V232H132z" fill="#D9B58C" stroke="#8F6A45" strokeWidth="3" />
            {category === 'closet' && (
              <>
                <path d="M244 45v187M356 45v187M140 111H460M140 174H460" stroke="#8F6A45" strokeWidth="2" />
                <path d="M151 62H230M263 62H342M375 62H449" stroke="#C49A6C" strokeWidth="4" />
                <rect x="260" y="120" width="80" height="45" fill="#B88958" stroke="#8F6A45" strokeWidth="2" />
              </>
            )}
            {category === 'tv-unit' && (
              <>
                <path d="M155 58H445V174H155z" fill="#C49A6C" stroke="#8F6A45" strokeWidth="2" />
                <rect x="225" y="72" width="150" height="85" rx="3" fill="#292522" stroke="#181818" strokeWidth="3" />
                <text x="300" y="111" textAnchor="middle" fill="#F7F5F0" fontSize="12" fontFamily="monospace">
                  {isAmharic ? `${tvSizeIn} ኢንች ቲቪ` : `${tvSizeIn}" TV`}
                </text>
                <text x="300" y="132" textAnchor="middle" fill="#D6D0C5" fontSize="10" fontFamily="monospace">
                  {isAmharic ? 'ግምታዊ ስክሪን · አይቆጠርም' : 'estimated screen · excluded'}
                </text>
                <path d="M132 184H468V232H132z" fill="#B88958" stroke="#8F6A45" strokeWidth="2" />
                <path d="M244 185v46M356 185v46" stroke="#8F6A45" strokeWidth="2" />
              </>
            )}
            {category === 'open-bar' && (
              <>
                <path d="M153 56H447V132H153z" fill="#C49A6C" stroke="#8F6A45" strokeWidth="2" />
                <path d="M165 67H250V121H165zM260 67H345V121H260zM355 67H435V121H355z" fill="#F7F5F0" stroke="#8F6A45" strokeWidth="2" />
                <path d="M132 145H468V166H132z" fill="#8F6A45" />
                <path d="M145 169H455V232H145z" fill="#B88958" stroke="#8F6A45" strokeWidth="2" />
                <path d="M248 170v61M352 170v61" stroke="#8F6A45" strokeWidth="2" />
              </>
            )}
            <path d="M132 28H468M132 23v10M468 23v10" stroke="#66625C" strokeWidth="1.5" />
            <text x="300" y="19" textAnchor="middle" fill="#181818" fontSize="14" fontFamily="monospace">
              {isAmharic ? `ስፋት ${widthCm} ሴ.ሜ` : `WIDTH ${widthCm} cm`}
            </text>
            <path d="M112 45V232M107 45h10M107 232h10" stroke="#66625C" strokeWidth="1.5" />
            <text
              x="95"
              y="145"
              textAnchor="middle"
              fill="#181818"
              fontSize="13"
              fontFamily="monospace"
              transform="rotate(-90 95 145)"
            >
              {isAmharic ? `ቁመት ${heightCm} ሴ.ሜ` : `HEIGHT ${heightCm} cm`}
            </text>
            <text x="300" y="254" textAnchor="middle" fill="#66625C" fontSize="12">
              {isAmharic ? 'የተደመቀው የፊት ገጽታ ይቆጠራል' : 'Highlighted furniture fronts are counted'}
            </text>
          </svg>
        </div>
      )}

      <div className="mt-3 border-t border-[#E2DDD5] dark:border-[#3E3026] pt-3 font-mono text-[11px] leading-relaxed text-[#66625C] dark:text-[#C5B6A2]">
        {isKitchen ? (
          <div className="space-y-1">
            <div>
              {isAmharic
                ? `የላይኛው ፊት: ${totalRunCm} × ${upperHeightCm} ÷ 10,000 = ${upperAreaM2.toFixed(2)} m²`
                : `Upper fronts: ${totalRunCm} × ${upperHeightCm} ÷ 10,000 = ${upperAreaM2.toFixed(2)} m²`}
            </div>
            <div>
              {isAmharic
                ? `የጀርባ ግድግዳ / የሥራ ቦታ: ${backsplashHeightCm} ሴ.ሜ (ይለካል፣ በዋጋ አይቆጠርም)`
                : `Backsplash / work area: ${backsplashHeightCm} cm (measured, not priced)`}
            </div>
            <div>
              {isAmharic
                ? `የታችኛው ፊት: ${totalRunCm} × ${baseHeightCm} ÷ 10,000 = ${baseAreaM2.toFixed(2)} m²`
                : `Base fronts: ${totalRunCm} × ${baseHeightCm} ÷ 10,000 = ${baseAreaM2.toFixed(2)} m²`}
            </div>
            <div className="font-semibold text-[#181818] dark:text-[#F4EDE2]">
              {isAmharic
                ? `ጠቅላላ: ${upperAreaM2.toFixed(2)} + ${baseAreaM2.toFixed(2)} = ${areaM2.toFixed(2)} m²`
                : `Total: ${upperAreaM2.toFixed(2)} + ${baseAreaM2.toFixed(2)} = ${areaM2.toFixed(2)} m²`}
            </div>
          </div>
        ) : category === 'tv-unit' ? (
          isAmharic
            ? `(${widthCm} × ${heightCm} - ${tvOpeningWidthCm.toFixed(1)} × ${tvOpeningHeightCm.toFixed(1)}) ÷ 10,000 = ${areaM2.toFixed(2)} m²`
            : `(${widthCm} × ${heightCm} - ${tvOpeningWidthCm.toFixed(1)} × ${tvOpeningHeightCm.toFixed(1)}) ÷ 10,000 = ${areaM2.toFixed(2)} m²`
        ) : isAmharic ? (
          `${widthCm} × ${heightCm} ÷ 10,000 = ${areaM2.toFixed(2)} m²`
        ) : (
          `${widthCm} × ${heightCm} ÷ 10,000 = ${areaM2.toFixed(2)} m²`
        )}
      </div>
      <fieldset className="mt-4 border-t border-[#E2DDD5] dark:border-[#3E3026] pt-3">
        <legend className="mb-2 text-[10px] font-mono font-semibold uppercase tracking-[0.14em] text-[#C49A6C]">
          {isAmharic ? 'የመለኪያ ማረጋገጫ ዝርዝር' : 'MEASUREMENT CHECKLIST'}
        </legend>
        {isKitchen && (
          <p className="mb-2 text-[10px] leading-relaxed text-[#66625C] dark:text-[#C5B6A2]">
            {isAmharic
              ? 'የመሣሪያ መጠኖች ለዲዛይን እቅድ ናቸው፤ የፈጣን ዋጋውን አይቀይሩም።'
              : 'Appliance sizes are for layout planning and do not change the quick price.'}
          </p>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
          {MEASUREMENT_CHECKLISTS[category].map((item) => {
            const id = `${category}:${item.id}`;
            return (
              <label
                key={id}
                className="flex min-h-9 cursor-pointer items-center gap-2.5 border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#1B1410] px-2.5 py-1.5 text-[11px] leading-snug text-[#66625C] dark:text-[#C5B6A2] hover:border-[#C49A6C]"
              >
                <input
                  type="checkbox"
                  checked={Boolean(checkedMeasurements[id])}
                  onChange={() => onMeasurementToggle(id, item.labelEn)}
                  className="h-4 w-4 shrink-0 accent-[#C49A6C]"
                />
                <span>{isAmharic ? item.labelAm : item.labelEn}</span>
              </label>
            );
          })}
        </div>
      </fieldset>
    </div>
  );
}
