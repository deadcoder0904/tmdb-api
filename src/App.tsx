import { useEffect, useState } from "react";
import "./index.css";
import { Pagination } from "./ui/components/Pagination";
import { MovieGrid } from "./ui/components/MovieGrid";
import { PAGE_SIZE, TOTAL_PAGES } from "./ui/constants";
import type { MindfuckItem, MindfuckResponse } from "./ui/types";
import { getPageFromUrl } from "./ui/url";

export function App() {
  const [page, setPage] = useState(getPageFromUrl);
  const [items, setItems] = useState<MindfuckItem[]>([]);
  const [totalPages, setTotalPages] = useState(TOTAL_PAGES);
  const [totalItems, setTotalItems] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const normalizeTitle = (value: string) =>
    value
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();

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
    const handlePop = () => setPage(getPageFromUrl());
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
        if (!res.ok) throw new Error(`Request failed (${res.status})`);

        const data = (await res.json()) as MindfuckResponse;
        if (!cancelled) {
          const uniquePageItems = data.items.filter((item, index, list) => {
            const titleKey = normalizeTitle(item.title);
            if (!titleKey) return true;
            return (
              list.findIndex((candidate) => normalizeTitle(candidate.title) === titleKey) === index
            );
          });
          setItems(uniquePageItems);
          setTotalPages(data.totalPages ?? TOTAL_PAGES);
          setTotalItems(data.totalItems ?? data.items.length);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load data.");
        }
      } finally {
        if (!cancelled) setLoading(false);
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

  const displayItems: Array<MindfuckItem | null> = loading
    ? Array.from({ length: PAGE_SIZE }, () => null)
    : items;
  const effectiveTotalItems = totalItems || TOTAL_PAGES * PAGE_SIZE;
  const pageStart = loading ? 0 : (page - 1) * PAGE_SIZE + (items.length > 0 ? 1 : 0);
  const pageEnd = loading ? 0 : Math.min(page * PAGE_SIZE, effectiveTotalItems);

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
            {loading
              ? `Showing ${PAGE_SIZE} of ${effectiveTotalItems} titles`
              : `Showing ${pageStart}-${pageEnd} of ${effectiveTotalItems} titles`}
          </div>
        </div>
        <p className="max-w-2xl text-sm text-white/60">
          Curated, twisted, and time-bending cinema pulled from TMDB. Each page is a hand-seeded
          algorithmic sweep of the best brain-burners.
        </p>
      </header>

      <section className="mx-auto mt-8 w-full max-w-6xl">
        <Pagination page={page} totalPages={totalPages} onChange={setPage} />
      </section>

      <section className="mx-auto mt-8 w-full max-w-6xl">
        {error ? (
          <div className="rounded-3xl border border-red-500/40 bg-red-500/10 p-6 text-red-200">
            {error}
          </div>
        ) : (
          <MovieGrid items={displayItems} loading={loading} />
        )}
      </section>

      <section className="mx-auto mt-8 w-full max-w-6xl pb-10">
        <Pagination page={page} totalPages={totalPages} onChange={setPage} />
      </section>
    </main>
  );
}

export default App;
