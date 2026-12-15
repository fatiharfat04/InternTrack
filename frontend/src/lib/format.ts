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
