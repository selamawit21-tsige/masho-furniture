import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { MapPin, MessageSquareText, Phone, Send, X } from 'lucide-react';
import { Language } from '../data/catalogData';
import {
  TELEGRAM_BASE_URL,
  TELEGRAM_HANDLE,
  TELEGRAM_USERNAME,
  buildTelegramUrl,
  triggerTelegramSend,
} from '../utils/telegram';

interface FloatingContactWidgetProps {
  lang: Language;
  onBookMeasurement?: () => void;
}

const VIEWPORT_MARGIN = 12;
const DIALOG_GAP = 12;

function getViewportSize() {
  if (typeof window === 'undefined') return { vw: 1280, vh: 800 };
  const vw = document.documentElement?.clientWidth || window.innerWidth;
  const vh = window.visualViewport?.height || window.innerHeight;
  return { vw, vh };
}

export const FloatingContactWidget: React.FC<FloatingContactWidgetProps> = ({
  lang,
  onBookMeasurement,
}) => {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [sentNotice, setSentNotice] = useState(false);

  const buttonRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  // Normalized coordinates (0..1 within movable bounds) only after the user drags the button.
  // Before dragging (null), CSS docks cleanly in the bottom-right corner across every viewport size.
  const [dragRatio, setDragRatio] = useState<{ rx: number; ry: number } | null>(null);
  const [buttonCoords, setButtonCoords] = useState<{ x: number; y: number } | null>(null);
  const [dialogCoords, setDialogCoords] = useState<{
    left: number;
    top: number;
    width: number;
    maxHeight: number;
  } | null>(null);

  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef<{
    startPointerX: number;
    startPointerY: number;
    startPosX: number;
    startPosY: number;
    btnSize: number;
    moved: boolean;
  }>({
    startPointerX: 0,
    startPointerY: 0,
    startPosX: 0,
    startPosY: 0,
    btnSize: 56,
    moved: false,
  });

  const getBtnSize = () => buttonRef.current?.offsetWidth || (window.innerWidth < 640 ? 48 : 56);

  const syncCoordsFromRatio = useCallback((ratio: { rx: number; ry: number } | null) => {
    if (!ratio) {
      setButtonCoords(null);
      return;
    }
    const { vw, vh } = getViewportSize();
    const btnSize = getBtnSize();
    const minX = VIEWPORT_MARGIN;
    const minY = VIEWPORT_MARGIN;
    const maxX = Math.max(minX, vw - btnSize - VIEWPORT_MARGIN);
    const maxY = Math.max(minY, vh - btnSize - VIEWPORT_MARGIN);
    setButtonCoords({
      x: Math.round(minX + ratio.rx * (maxX - minX)),
      y: Math.round(minY + ratio.ry * (maxY - minY)),
    });
  }, []);

  const updateDialogPosition = useCallback(() => {
    if (!open || !buttonRef.current) return;
    const { vw, vh } = getViewportSize();
    const btnRect = buttonRef.current.getBoundingClientRect();
    const width = Math.min(360, vw - VIEWPORT_MARGIN * 2);

    // Measure actual dialog height or use reliable fallback before paint
    const measuredHeight = dialogRef.current?.offsetHeight || 390;
    const maxAllowedHeight = Math.max(240, vh - VIEWPORT_MARGIN * 2);
    const effectiveHeight = Math.min(measuredHeight, maxAllowedHeight);

    // Prefer opening above the button if space permits, otherwise below; always clamp strictly inside viewport
    const spaceAbove = btnRect.top - VIEWPORT_MARGIN - DIALOG_GAP;
    const spaceBelow = vh - btnRect.bottom - VIEWPORT_MARGIN - DIALOG_GAP;

    let top: number;
    if (spaceAbove >= effectiveHeight || spaceAbove >= spaceBelow) {
      top = btnRect.top - DIALOG_GAP - effectiveHeight;
    } else {
      top = btnRect.bottom + DIALOG_GAP;
    }
    top = Math.max(VIEWPORT_MARGIN, Math.min(vh - effectiveHeight - VIEWPORT_MARGIN, top));

    // Align horizontally to the button's edge, then strictly clamp inside viewport for all screen widths
    const isRightHalf = btnRect.left + btnRect.width / 2 > vw / 2;
    const idealLeft = isRightHalf ? btnRect.right - width : btnRect.left;
    const left = Math.max(VIEWPORT_MARGIN, Math.min(vw - width - VIEWPORT_MARGIN, idealLeft));

    setDialogCoords({
      left: Math.round(left),
      top: Math.round(top),
      width: Math.round(width),
      maxHeight: Math.round(maxAllowedHeight),
    });
  }, [open]);

  // Keep dragged position proportional & clamped across window resize, zoom, mobile keyboard, or rotation
  useEffect(() => {
    syncCoordsFromRatio(dragRatio);

    const handleViewportChange = () => {
      syncCoordsFromRatio(dragRatio);
      if (open) updateDialogPosition();
    };

    window.addEventListener('resize', handleViewportChange);
    window.addEventListener('orientationchange', handleViewportChange);
    window.visualViewport?.addEventListener('resize', handleViewportChange);
    return () => {
      window.removeEventListener('resize', handleViewportChange);
      window.removeEventListener('orientationchange', handleViewportChange);
      window.visualViewport?.removeEventListener('resize', handleViewportChange);
    };
  }, [dragRatio, open, syncCoordsFromRatio, updateDialogPosition]);

  // Recompute dialog clamping immediately after opening or content height changes
  useLayoutEffect(() => {
    if (!open) {
      setDialogCoords(null);
      return;
    }
    updateDialogPosition();
    const raf = requestAnimationFrame(updateDialogPosition);
    return () => cancelAnimationFrame(raf);
  }, [open, sentNotice, lang, buttonCoords, updateDialogPosition]);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      startPointerX: e.clientX,
      startPointerY: e.clientY,
      startPosX: rect.left,
      startPosY: rect.top,
      btnSize: rect.width || getBtnSize(),
      moved: false,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!isDragging) return;
    const dx = e.clientX - dragRef.current.startPointerX;
    const dy = e.clientY - dragRef.current.startPointerY;
    if (Math.hypot(dx, dy) > 5) {
      dragRef.current.moved = true;
    }

    const { vw, vh } = getViewportSize();
    const btnSize = dragRef.current.btnSize;
    const minX = VIEWPORT_MARGIN;
    const minY = VIEWPORT_MARGIN;
    const maxX = Math.max(minX, vw - btnSize - VIEWPORT_MARGIN);
    const maxY = Math.max(minY, vh - btnSize - VIEWPORT_MARGIN);

    const nextX = Math.max(minX, Math.min(maxX, dragRef.current.startPosX + dx));
    const nextY = Math.max(minY, Math.min(maxY, dragRef.current.startPosY + dy));

    const rx = maxX > minX ? (nextX - minX) / (maxX - minX) : 1;
    const ry = maxY > minY ? (nextY - minY) / (maxY - minY) : 1;

    setButtonCoords({ x: Math.round(nextX), y: Math.round(nextY) });
    setDragRatio({ rx, ry });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!isDragging) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setIsDragging(false);
    if (!dragRef.current.moved) {
      setOpen((v) => !v);
    }
  };

  const composeMessage = () =>
    `Hello MASHO Furniture (${TELEGRAM_HANDLE}),\n` +
    (name.trim() ? `Name: ${name.trim()}\n` : '') +
    (phone.trim() ? `Phone: ${phone.trim()}\n` : '') +
    (message.trim()
      ? `Message: ${message.trim()}`
      : 'I would like to inquire about custom woodwork & measurements.');

  const telegramHref = buildTelegramUrl(composeMessage());

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    triggerTelegramSend(composeMessage());
    setSentNotice(true);
    setTimeout(() => setSentNotice(false), 4000);
  };

  return (
    <>
      {/* Opened Contact Textbox Dialog — Viewport-Clamped for Every Screen Size */}
      {open && (
        <div
          ref={dialogRef}
          style={
            dialogCoords
              ? {
                  left: `${dialogCoords.left}px`,
                  top: `${dialogCoords.top}px`,
                  width: `${dialogCoords.width}px`,
                  maxHeight: `${dialogCoords.maxHeight}px`,
                }
              : {
                  right: '16px',
                  bottom: '84px',
                  width: 'min(360px, calc(100vw - 24px))',
                  maxHeight: 'calc(100dvh - 104px)',
                }
          }
          className="fixed z-50 flex flex-col border border-[#181818]/20 dark:border-[#4E3D30] bg-[#F7F5F0] dark:bg-[#241B15] shadow-2xl overflow-y-auto"
          role="dialog"
          aria-label={lang === 'en' ? 'Contact MASHO Furniture' : 'ማሾ ፈርኒቸርን ያግኙ'}
        >
          {/* Header */}
          <div className="flex items-center justify-between bg-[#181818] dark:bg-[#140E0B] px-4 py-3 text-[#F7F5F0] shrink-0">
            <div>
              <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.18em] text-[#C49A6C]">
                <span className="relative flex h-2 w-2" aria-hidden="true">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#22C55E] opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[#22C55E]" />
                </span>
                <span>
                  {lang === 'en' ? 'ACTIVE · SHOWROOM CONTACT' : 'ንቁ · ቀጥታ መገናኛ'}
                </span>
              </div>
              <div className="font-serif text-lg leading-tight text-[#F4EDE2]">
                {lang === 'en' ? 'Contact MASHO Furniture' : 'ማሾ ፈርኒቸርን ያግኙ'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="p-1 text-[#A8A298] hover:text-[#F7F5F0] cursor-pointer"
              aria-label="Close contact box"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Direct Channels */}
          <div className="border-b border-[#E2DDD5] dark:border-[#3E3026] bg-[#EFECE6]/70 dark:bg-[#1D1510] px-4 py-3 space-y-1.5 text-xs text-[#181818] dark:text-[#F4EDE2] shrink-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <a
                href="tel:+251911162287"
                className="inline-flex items-center gap-1.5 font-mono font-medium hover:text-[#C49A6C] transition-colors"
              >
                <Phone className="w-3.5 h-3.5 text-[#C49A6C]" />
                0911 162 287
              </a>
              <a
                href={TELEGRAM_BASE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[#66625C] dark:text-[#C5B6A2] hover:text-[#181818] dark:hover:text-[#F4EDE2] underline underline-offset-2"
              >
                <Send className="w-3 h-3 text-[#C49A6C]" />
                t.me/{TELEGRAM_USERNAME}
              </a>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-[#66625C] dark:text-[#C5B6A2]">
              <MapPin className="w-3.5 h-3.5 text-[#C49A6C] shrink-0" />
              <span>
                {lang === 'en'
                  ? 'Bole Medhanialem, Flavor Plaza · Addis Ababa'
                  : 'ቦሌ መድኃኔዓለም፣ ፍሌቨር ፕላዛ · አዲስ አበባ'}
              </span>
            </div>
          </div>

          {/* Message Form */}
          <form onSubmit={handleContactSubmit} className="p-4 space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={lang === 'en' ? 'Your name' : 'ስምዎ'}
                className="w-full border border-[#E2DDD5] dark:border-[#3E3026] bg-white dark:bg-[#1B1410] px-2.5 py-2 text-xs text-[#181818] dark:text-[#F4EDE2] placeholder:text-[#8C877F] focus:outline-none focus:border-[#181818] dark:focus:border-[#C49A6C]"
              />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder={lang === 'en' ? 'Phone (0911...)' : 'ስልክ ቁጥር'}
                className="w-full border border-[#E2DDD5] dark:border-[#3E3026] bg-white dark:bg-[#1B1410] px-2.5 py-2 text-xs text-[#181818] dark:text-[#F4EDE2] placeholder:text-[#8C877F] focus:outline-none focus:border-[#181818] dark:focus:border-[#C49A6C]"
              />
            </div>
            <textarea
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={
                lang === 'en'
                  ? 'Write a quick message about kitchens, closets, TV units, or open bars...'
                  : 'ስለ ኪችን፣ ቁምሳጥን፣ ቲቪ ዩኒት ወይም ክፍት ባር መልዕክትዎን ይጻፉ...'
              }
              className="w-full border border-[#E2DDD5] dark:border-[#3E3026] bg-white dark:bg-[#1B1410] px-2.5 py-2 text-xs text-[#181818] dark:text-[#F4EDE2] placeholder:text-[#8C877F] focus:outline-none focus:border-[#181818] dark:focus:border-[#C49A6C] resize-none"
            />

            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="submit"
                className="flex-1 inline-flex items-center justify-center gap-1.5 bg-[#181818] dark:bg-[#C49A6C] px-3.5 py-2.5 text-xs font-medium text-[#F7F5F0] dark:text-[#1B1410] hover:bg-[#C49A6C] dark:hover:bg-[#F4EDE2] hover:text-[#181818] transition-colors whitespace-nowrap cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                {lang === 'en' ? 'Send to Telegram' : 'ወደ ቴሌግራም ይላኩ'}
              </button>
              {onBookMeasurement && (
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onBookMeasurement();
                  }}
                  className="border border-[#E2DDD5] dark:border-[#3E3026] bg-[#EFECE6] dark:bg-[#2E231C] px-3 py-2.5 text-xs font-medium text-[#181818] dark:text-[#F4EDE2] hover:border-[#181818] dark:hover:border-[#C49A6C] transition-colors whitespace-nowrap cursor-pointer"
                >
                  {lang === 'en' ? 'Book Visit' : 'ቀጠሮ'}
                </button>
              )}
            </div>

            {sentNotice && (
              <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-[#181818] dark:text-[#F4EDE2]">
                <span>
                  {lang === 'en'
                    ? `Sending to ${TELEGRAM_HANDLE} on Telegram.`
                    : `ወደ ${TELEGRAM_HANDLE} በቴሌግራም በመላክ ላይ...`}
                </span>
                <a
                  href={telegramHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline text-[#C49A6C] shrink-0"
                >
                  {lang === 'en' ? 'Open' : 'ክፈት'}
                </a>
              </div>
            )}
          </form>
        </div>
      )}

      {/* Moveable, Bouncing Icon-Only Contact Textbox Button with Green Active Light */}
      <button
        ref={buttonRef}
        type="button"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => setIsDragging(false)}
        style={
          buttonCoords
            ? { left: `${buttonCoords.x}px`, top: `${buttonCoords.y}px` }
            : undefined
        }
        aria-expanded={open}
        aria-label={lang === 'en' ? 'Contact Us (Drag to move)' : 'ያግኙን (ለማንቀሳቀስ ይጎትቱ)'}
        title={lang === 'en' ? 'Contact Us · Drag to move' : 'ያግኙን · ለማንቀሳቀስ ይጎትቱ'}
        className={`fixed z-50 ${
          buttonCoords
            ? ''
            : 'right-4 bottom-4 sm:right-6 sm:bottom-6 mb-[env(safe-area-inset-bottom,0px)]'
        } group flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-full bg-[#181818] dark:bg-[#2B211A] text-[#F7F5F0] dark:text-[#F4EDE2] border border-[#C49A6C]/70 shadow-2xl hover:bg-[#C49A6C] dark:hover:bg-[#C49A6C] hover:text-[#181818] dark:hover:text-[#1B1410] transition-colors select-none touch-none ${
          isDragging ? 'cursor-grabbing scale-105' : 'cursor-grab'
        } ${!open && !isDragging ? 'masho-float-bounce' : ''}`}
      >
        {open ? (
          <X className="w-5 h-5 sm:w-6 sm:h-6 pointer-events-none" />
        ) : (
          <MessageSquareText className="w-5 h-5 sm:w-6 sm:h-6 text-[#C49A6C] group-hover:text-[#181818] dark:group-hover:text-[#1B1410] transition-colors pointer-events-none" />
        )}

        {/* Green Active Status Light */}
        <span
          className="pointer-events-none absolute -top-0.5 -right-0.5 flex h-3.5 w-3.5 sm:h-4 sm:w-4 items-center justify-center"
          aria-hidden="true"
        >
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#22C55E] opacity-75" />
          <span className="relative inline-flex h-2.5 w-2.5 sm:h-3 sm:w-3 rounded-full bg-[#22C55E] ring-2 ring-[#F7F5F0] dark:ring-[#1B1410]" />
        </span>
      </button>
    </>
  );
};
