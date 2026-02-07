import { useEffect, useMemo, useState } from "react";
import "./index.css";

const PAGE_SIZE = 20;
const TOTAL_PAGES = 5;
const IMAGE_BASE = "https://image.tmdb.org/t/p/w500";

type MindfuckItem = {
  id: number;
  title: string;
  overview: string;
  year: string | null;
  posterPath: string | null;
  backdropPath: string | null;
  voteAverage: number;
  voteCount: number;
  genreIds: number[];
};

type MindfuckResponse = {
  page: number;
  totalPages: number;
  totalItems: number;
  items: MindfuckItem[];
};

const parsePage = (value: string | null) => {
  const parsed = Number(value ?? "1");
  if (!Number.isFinite(parsed)) return 1;
  return Math.min(Math.max(Math.trunc(parsed), 1), TOTAL_PAGES);
};

const getPageFromUrl = () => {
  if (typeof window === "undefined") return 1;
  const url = new URL(window.location.href);
  return parsePage(url.searchParams.get("page"));
};

function Pagination({
  page,
  totalPages,
  onChange,
}: {
  page: number;
  totalPages: number;
  onChange: (next: number) => void;
}) {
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
        {pages.map(value => (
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

export function App() {
  const [page, setPage] = useState(getPageFromUrl);
  const [items, setItems] = useState<MindfuckItem[]>([]);
  const [totalPages, setTotalPages] = useState(TOTAL_PAGES);
  const [totalItems, setTotalItems] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    if (!url.searchParams.has("page")) {
      url.searchParams.set("page", String(page));
      window.history.replaceState({}, "", url);
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const handlePop = () => {
      setPage(getPageFromUrl());
    };
    window.addEventListener("popstate", handlePop);
    return () => window.removeEventListener("popstate", handlePop);
  }, []);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/tmdb/mindfuck?page=${page}`);
        if (!res.ok) {
          throw new Error(`Request failed (${res.status})`);
        }
        const data = (await res.json()) as MindfuckResponse;
        if (!cancelled) {
          setItems(data.items);
          setTotalPages(data.totalPages ?? TOTAL_PAGES);
          setTotalItems(data.totalItems ?? data.items.length);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load data.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    load();

    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("page", String(page));
      window.history.pushState({}, "", url);
    }

    return () => {
      cancelled = true;
    };
  }, [page]);

  const handlePageChange = (next: number) => {
    setPage(next);
  };

  return (
    <main className="min-h-screen px-6 py-10 lg:px-12">
      <header className="mx-auto flex w-full max-w-6xl flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.4em] text-white/60">
              Mindfuck Cinema Archive
            </p>
            <h1 className="title-font text-5xl text-white sm:text-6xl">Mindfuck Vault</h1>
          </div>
          <div className="rounded-full border border-white/15 bg-white/5 px-5 py-2 text-sm text-white/70">
            Showing {Math.min(PAGE_SIZE, items.length)} of {totalItems || TOTAL_PAGES * PAGE_SIZE} titles
          </div>
        </div>
        <p className="max-w-2xl text-sm text-white/60">
          Curated, twisted, and time-bending cinema pulled from TMDB. Each page is a hand-seeded
          algorithmic sweep of the best brain-burners.
        </p>
      </header>

      <section className="mx-auto mt-8 w-full max-w-6xl">
        <Pagination page={page} totalPages={totalPages} onChange={handlePageChange} />
      </section>

      <section className="mx-auto mt-8 w-full max-w-6xl">
        {error ? (
          <div className="rounded-3xl border border-red-500/40 bg-red-500/10 p-6 text-red-200">
            {error}
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {(loading ? Array.from({ length: PAGE_SIZE }) : items).map((item, index) => {
              if (loading || !item) {
                return (
                  <div
                    key={`skeleton-${index}`}
                    className="animate-pulse overflow-hidden rounded-[2.5rem] border border-white/10 bg-white/5"
                  >
                    <div className="aspect-[2/3] bg-gradient-to-br from-white/5 via-white/0 to-white/10" />
                    <div className="p-5">
                      <div className="mb-3 h-4 w-2/3 rounded-full bg-white/10" />
                      <div className="h-3 w-full rounded-full bg-white/10" />
                      <div className="mt-2 h-3 w-5/6 rounded-full bg-white/10" />
                    </div>
                  </div>
                );
              }

              const imagePath = item.posterPath ?? item.backdropPath;
              const imageUrl = imagePath ? `${IMAGE_BASE}${imagePath}` : null;

              return (
                <article
                  key={item.id}
                  className="group overflow-hidden rounded-[2.5rem] border border-white/10 bg-[#0d0d12] shadow-[0_30px_80px_rgba(0,0,0,0.45)] transition duration-300 hover:-translate-y-1 hover:border-white/30"
                >
                  <div className="relative aspect-[2/3] overflow-hidden">
                    {imageUrl ? (
                      <img
                        src={imageUrl}
                        alt={item.title}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                        loading="lazy"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-white/5 to-black text-center">
                        <span className="text-5xl font-semibold text-white/70">404</span>
                        <span className="text-xs uppercase tracking-[0.4em] text-white/50">
                          Thumbnail Missing
                        </span>
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                    {item.year && (
                      <span className="absolute right-4 top-4 rounded-full bg-white/90 px-4 py-1 text-xs font-semibold text-black">
                        {item.year}
                      </span>
                    )}
                    <div className="absolute left-4 top-4 flex items-center gap-2 text-xs uppercase tracking-[0.3em] text-white/70">
                      <span className="h-2 w-10 rounded-full bg-red-500/80" />
                      <span className="h-2 w-16 rounded-full bg-amber-400/70" />
                      <span className="h-2 w-8 rounded-full bg-emerald-400/70" />
                    </div>
                  </div>
                  <div className="p-5">
                    <h3 className="text-lg font-semibold text-white">{item.title}</h3>
                    <p className="clamp-3 mt-2 text-sm text-white/60">{item.overview || "No summary yet."}</p>
                    <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-white/70">
                      <span className="rounded-full border border-red-500/40 px-3 py-1 text-[0.65rem] uppercase tracking-[0.3em] text-red-300">
                        Mindbend
                      </span>
                      <span className="rounded-full border border-white/15 px-3 py-1 text-[0.65rem] uppercase tracking-[0.3em]">
                        Twist
                      </span>
                      <span className="ml-auto text-sm text-white/70">
                        ★ {item.voteAverage.toFixed(1)}
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="mx-auto mt-8 w-full max-w-6xl pb-10">
        <Pagination page={page} totalPages={totalPages} onChange={handlePageChange} />
      </section>
    </main>
  );
}

export default App;
