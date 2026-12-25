import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import App from '../../App';
import {
  ForbiddenPage,
  NotFoundPage,
  ServerErrorPage,
  SessionExpiredPage,
  TooManyRequestsPage,
} from './ForbiddenPage';

describe('halaman galat UI-19', () => {
  it('menampilkan 403 dengan tautan beranda dan login', () => {
    render(
      <MemoryRouter>
        <ForbiddenPage />
      </MemoryRouter>
    );

    expect(screen.getByText('403')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Akses Ditolak' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Kembali ke Beranda' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: 'Halaman Login' })).toHaveAttribute('href', '/login');
  });

  it('menampilkan 404', () => {
    render(
      <MemoryRouter>
        <NotFoundPage />
      </MemoryRouter>
    );

    expect(screen.getByText('404')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Halaman Tidak Ditemukan' })).toBeInTheDocument();
  });

  it('menampilkan 419 dengan tombol muat ulang dan tautan masuk kembali', () => {
    render(
      <MemoryRouter>
        <SessionExpiredPage />
      </MemoryRouter>
    );

    expect(screen.getByText('419')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Sesi Formulir Berakhir' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Muat Ulang Halaman' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Masuk Kembali' })).toHaveAttribute('href', '/login');
  });

  it('menampilkan 429 dengan tombol coba lagi', () => {
    render(
      <MemoryRouter>
        <TooManyRequestsPage />
      </MemoryRouter>
    );

    expect(screen.getByText('429')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Terlalu Banyak Permintaan' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Coba Lagi' })).toBeInTheDocument();
  });

  it('menampilkan 500 dengan tombol muat ulang', () => {
    render(
      <MemoryRouter>
        <ServerErrorPage />
      </MemoryRouter>
    );

    expect(screen.getByText('500')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Terjadi Kesalahan Server' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Muat Ulang Halaman' })).toBeInTheDocument();
  });

  it.each([
    ['/403', 'Akses Ditolak'],
    ['/404', 'Halaman Tidak Ditemukan'],
    ['/419', 'Sesi Formulir Berakhir'],
    ['/429', 'Terlalu Banyak Permintaan'],
    ['/500', 'Terjadi Kesalahan Server'],
  ])('route %s dapat diakses publik', (path, heading) => {
    render(
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: heading })).toBeInTheDocument();
  });
});
