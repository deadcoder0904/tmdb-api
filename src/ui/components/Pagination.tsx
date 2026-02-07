import { useMemo } from "react";

type PaginationProps = {
  page: number;
  totalPages: number;
  onChange: (next: number) => void;
};

export function Pagination({ page, totalPages, onChange }: PaginationProps) {
  const pages = useMemo(
    () => Array.from({ length: totalPages }, (_, index) => index + 1),
    [totalPages],
  );

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <button
        type="button"
        onClick={() => onChange(Math.max(1, page - 1))}
        disabled={page === 1}
        className="rounded-full border border-white/15 px-4 py-2 text-sm uppercase tracking-[0.2em] transition hover:border-white/40 disabled:cursor-not-allowed disabled:opacity-40"
      >
        Prev
      </button>
      <div className="flex flex-wrap items-center justify-center gap-2">
        {pages.map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => onChange(value)}
            className={`h-10 w-10 rounded-full text-sm font-semibold transition ${
              value === page
                ? "bg-white text-black shadow-[0_10px_30px_rgba(255,255,255,0.2)]"
                : "border border-white/15 text-white/80 hover:border-white/40"
            }`}
          >
            {value}
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={() => onChange(Math.min(totalPages, page + 1))}
        disabled={page === totalPages}
        className="rounded-full border border-white/15 px-4 py-2 text-sm uppercase tracking-[0.2em] transition hover:border-white/40 disabled:cursor-not-allowed disabled:opacity-40"
      >
        Next
      </button>
    </div>
  );
}
