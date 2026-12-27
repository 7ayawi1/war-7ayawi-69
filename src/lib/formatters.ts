export function formatCompactNumber(value: number): string {
  if (!Number.isFinite(value)) return '0';
  const abs = Math.abs(value);
  if (abs >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(2)}B`;
  if (abs >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`;
  if (abs >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
  return Math.round(value).toLocaleString('en-US');
}

export function formatExactNumber(value: number): string {
  if (!Number.isFinite(value)) return '0';
  return Math.round(value).toLocaleString('en-US');
}

export function formatTimeArabic(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'الآن';
  return date.toLocaleTimeString('ar-IQ', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function countryCodeToFlag(code: string | undefined): string {
  if (!code || code.length !== 2 || code.toLowerCase() === 'xx') return '🏳️';
  const upper = code.toUpperCase();
  const points = [...upper].map((ch) => 127397 + ch.charCodeAt(0));
  return String.fromCodePoint(...points);
}
