import { describe, expect, it } from 'vitest';
import { toWibDateTimeInput, wibDateTimeInputToIso } from './format';

describe('konversi waktu wawancara WIB', () => {
  it('toWibDateTimeInput mengubah ISO UTC menjadi nilai datetime-local Asia/Jakarta', () => {
    expect(toWibDateTimeInput('2026-12-25T03:00:00.000000Z')).toBe('2026-12-25T10:00');
    expect(toWibDateTimeInput('2026-12-31T17:30:00.000000Z')).toBe('2027-01-01T00:30');
    expect(toWibDateTimeInput(null)).toBe('');
    expect(toWibDateTimeInput('bukan-tanggal')).toBe('');
  });

  it('wibDateTimeInputToIso mengubah nilai datetime-local WIB menjadi ISO UTC', () => {
    expect(wibDateTimeInputToIso('2026-12-25T10:00')).toBe('2026-12-25T03:00:00.000Z');
    expect(wibDateTimeInputToIso('2027-01-01T00:30')).toBe('2026-12-31T17:30:00.000Z');
    expect(wibDateTimeInputToIso('2026-12-25T10:00:30')).toBe('2026-12-25T03:00:30.000Z');
    expect(wibDateTimeInputToIso('')).toBe('');
    expect(wibDateTimeInputToIso('25/12/2026 10:00')).toBe('');
  });
});
