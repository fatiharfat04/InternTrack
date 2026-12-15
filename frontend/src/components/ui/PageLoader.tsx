import type { ReactNode } from 'react';

export function PageLoader({ label = 'Memuat…' }: { label?: string }) {
  return (
    <div className="flex min-h-[50vh] items-center justify-center px-4">
      <div className="flex flex-col items-center gap-3 text-[#59616B]">
        <span
          className="h-8 w-8 animate-spin rounded-full border-2 border-[#D8D0BB] border-t-[#678983]"
          aria-hidden="true"
        />
        <p className="text-sm" role="status">
          {label}
        </p>
      </div>
    </div>
  );
}

export function FullPageLoader({ label = 'Memuat…' }: { label?: string }) {
  return (
    <div className="flex min-h-screen flex-col bg-[#F0E9D2]">
      <main className="flex flex-1 items-center justify-center">
        <PageLoader label={label} />
      </main>
    </div>
  );
}

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-[#F0E9D2]">
      <header className="border-b border-[#D8D0BB] bg-[#F0E9D2]/90">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <span className="text-lg font-bold tracking-tight text-[#181D31]">
            Intern<span className="text-[#4F6E68]">Track</span>
          </span>
          <span className="text-xs font-medium text-[#59616B]">
            Platform Magang & Rekrutmen
          </span>
        </div>
      </header>
      <main className="flex flex-1 items-start justify-center px-4 py-10 sm:px-6 lg:px-8">
        {children}
      </main>
      <footer className="border-t border-[#D8D0BB] px-4 py-4 text-center text-xs text-[#59616B]">
        InternTrack — sistem manajemen magang dan rekrutmen.
      </footer>
    </div>
  );
}
