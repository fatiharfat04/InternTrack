const dateTimeFormatter = new Intl.DateTimeFormat('id-ID', {
  dateStyle: 'long',
  timeStyle: 'short',
  timeZone: 'Asia/Jakarta',
});

/** Format ISO-8601 ke tanggal dan waktu Indonesia (Asia/Jakarta). */
export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '-';

  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '-';

  return dateTimeFormatter.format(date);
}
