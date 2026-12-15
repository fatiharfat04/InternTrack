import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  currentPage: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
}

export const Pagination: React.FC<PaginationProps> = ({
  currentPage,
  totalItems,
  pageSize,
  onPageChange,
}) => {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalItems === 0) return null;

  const startItem = (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(totalItems, currentPage * pageSize);

  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-[#D8D0BB] pt-4 sm:flex-row">
      <p className="text-xs text-[#59616B] tabular-nums">
        Menampilkan <span className="font-semibold text-[#181D31]">{startItem}</span>–
        <span className="font-semibold text-[#181D31]">{endItem}</span> dari{' '}
        <span className="font-semibold text-[#181D31]">{totalItems}</span> data
      </p>
      <div className="flex flex-wrap items-center justify-center gap-1.5 sm:justify-end">
        <button
          type="button"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
          aria-label="Halaman sebelumnya"
          className="inline-flex items-center gap-1 rounded-lg border border-[#D8D0BB] bg-white px-3 py-1.5 text-xs font-medium text-[#181D31] transition-colors hover:bg-[#E6DDC4]/50 disabled:cursor-not-allowed disabled:opacity-45"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          <span>Sebelumnya</span>
        </button>

        {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((page) => (
          <button
            key={page}
            type="button"
            onClick={() => onPageChange(page)}
            aria-current={page === currentPage ? 'page' : undefined}
            className={`min-w-[34px] rounded-lg px-2.5 py-1.5 text-xs font-medium tabular-nums transition-colors ${
              page === currentPage
                ? 'bg-[#181D31] text-white'
                : 'border border-[#D8D0BB] bg-white text-[#181D31] hover:bg-[#E6DDC4]/50'
            }`}
          >
            {page}
          </button>
        ))}

        <button
          type="button"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          aria-label="Halaman berikutnya"
          className="inline-flex items-center gap-1 rounded-lg border border-[#D8D0BB] bg-white px-3 py-1.5 text-xs font-medium text-[#181D31] transition-colors hover:bg-[#E6DDC4]/50 disabled:cursor-not-allowed disabled:opacity-45"
        >
          <span>Berikutnya</span>
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};
