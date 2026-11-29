export const TELEGRAM_USERNAME = 'Nahiilil';
export const TELEGRAM_HANDLE = `@${TELEGRAM_USERNAME}`;
export const TELEGRAM_BASE_URL = `https://t.me/${TELEGRAM_USERNAME}`;
export const TELEGRAM_CHANNEL_USERNAME = 'mashoFurniture';
export const TELEGRAM_CHANNEL_URL = `https://t.me/${TELEGRAM_CHANNEL_USERNAME}`;

export function buildTelegramUrl(message?: string): string {
  if (!message || !message.trim()) return TELEGRAM_BASE_URL;
  return `${TELEGRAM_BASE_URL}?text=${encodeURIComponent(message)}`;
}

export function triggerTelegramSend(message: string): string {
  const url = buildTelegramUrl(message);
  if (typeof document !== 'undefined') {
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
  return url;
}
