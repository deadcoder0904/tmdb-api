import { IMAGE_BASE } from "../constants";
import type { MindfuckItem } from "../types";

function SkeletonCard({ index }: { index: number }) {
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

function MovieCard({ item }: { item: MindfuckItem }) {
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
          <span className="ml-auto text-sm text-white/70">★ {item.voteAverage.toFixed(1)}</span>
        </div>
      </div>
    </article>
  );
}

type MovieGridProps = {
  items: Array<MindfuckItem | null>;
  loading: boolean;
};

export function MovieGrid({ items, loading }: MovieGridProps) {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((item, index) =>
        loading || !item ? (
          <SkeletonCard key={`skeleton-${index}`} index={index} />
        ) : (
          <MovieCard key={item.id} item={item} />
        ),
      )}
    </div>
  );
}
