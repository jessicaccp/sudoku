import type { Locale } from "./locale";

export function formatNumber(locale: Locale, value: number): string {
  return new Intl.NumberFormat(locale).format(value);
}

export function formatTime(locale: Locale, elapsedMs: number): string {
  const totalSeconds = Math.max(0, Math.floor(elapsedMs / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const twoDigits = new Intl.NumberFormat(locale, { minimumIntegerDigits: 2, useGrouping: false });
  if (hours > 0) {
    return `${formatNumber(locale, hours)}:${twoDigits.format(minutes)}:${twoDigits.format(seconds)}`;
  }
  return `${twoDigits.format(minutes)}:${twoDigits.format(seconds)}`;
}
