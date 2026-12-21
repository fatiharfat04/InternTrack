const dateTimeFormatter = new Intl.DateTimeFormat('id-ID', {
  dateStyle: 'long',
  timeStyle: 'short',
  timeZone: 'Asia/Jakarta',
});

const dateFormatter = new Intl.DateTimeFormat('id-ID', {
  dateStyle: 'long',
  timeZone: 'Asia/Jakarta',
});

/** Format ISO-8601 ke tanggal dan waktu Indonesia (Asia/Jakarta). */
export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '-';

  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '-';

  return dateTimeFormatter.format(date);
}

/** Format tanggal YYYY-MM-DD (mis. deadline lowongan) ke Bahasa Indonesia. */
export function formatDate(date: string | null | undefined): string {
  if (!date) return '-';

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const parsed = match
    ? new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12))
    : new Date(date);

  if (Number.isNaN(parsed.getTime())) return '-';

  return dateFormatter.format(parsed);
}

const jakartaInputFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Jakarta',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/**
 * Format ISO-8601 menjadi nilai input `datetime-local` pada zona Asia/Jakarta
 * (WIB), mis. `2026-12-25T10:00`.
 */
export function toWibDateTimeInput(iso: string | null | undefined): string {
  if (!iso) return '';

  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';

  const parts = jakartaInputFormatter.formatToParts(date);
  const valueOf = (type: Intl.DateTimeFormatPartTypes): string =>
    parts.find((part) => part.type === type)?.value ?? '';

  return `${valueOf('year')}-${valueOf('month')}-${valueOf('day')}T${valueOf('hour')}:${valueOf('minute')}`;
}

/**
 * Konversi nilai input `datetime-local` yang dianggap WIB (UTC+7) menjadi
 * ISO-8601 UTC untuk dikirim ke API. Mengembalikan string kosong bila tidak
 * valid atau kosong.
 */
export function wibDateTimeInputToIso(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(value.trim());
  if (!match) return '';

  const [, year, month, day, hour, minute, second = '00'] = match;
  const date = new Date(`${year}-${month}-${day}T${hour}:${minute}:${second}+07:00`);

  return Number.isNaN(date.getTime()) ? '' : date.toISOString();
}
