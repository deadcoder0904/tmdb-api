export type MindfuckSeed = {
  name: string;
  rating: number | null;
  year: number | null;
  genre: string | null;
};

export type TmdbMovieResult = {
  id: number;
  title?: string;
  original_title?: string;
  release_date?: string;
  vote_average?: number;
  vote_count?: number;
  genre_ids?: number[];
};

export const TMDB_MOVIE_GENRE_IDS: Record<string, number> = {
  action: 28,
  adventure: 12,
  animation: 16,
  comedy: 35,
  crime: 80,
  documentary: 99,
  drama: 18,
  family: 10751,
  fantasy: 14,
  history: 36,
  horror: 27,
  music: 10402,
  mystery: 9648,
  romance: 10749,
  "science fiction": 878,
  thriller: 53,
  tvmovie: 10770,
  war: 10752,
  western: 37,
};

export function normalizeMovieTitle(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function getTmdbTitle(result: TmdbMovieResult) {
  return result.title ?? result.original_title ?? "Untitled";
}

function toMindfuckSeed(
  seed:
    | string
    | {
        name?: string;
        rating?: number;
        year?: number;
        genre?: string;
      },
): MindfuckSeed | null {
  if (typeof seed === "string") {
    const name = seed.trim();
    if (!name) return null;
    return { name, rating: null, year: null, genre: null };
  }

  const name = typeof seed.name === "string" ? seed.name.trim() : "";
  if (!name) return null;
  return {
    name,
    rating: typeof seed.rating === "number" ? seed.rating : null,
    year: typeof seed.year === "number" ? seed.year : null,
    genre: typeof seed.genre === "string" ? seed.genre : null,
  };
}

export function parseMindfuckSeeds(
  rawSeeds: Array<
    | string
    | {
        name?: string;
        rating?: number;
        year?: number;
        genre?: string;
      }
  >,
) {
  return rawSeeds.map(toMindfuckSeed).filter((seed): seed is MindfuckSeed => seed !== null);
}

export function isUniqueTitle(result: TmdbMovieResult, seenTitles: Set<string>) {
  const titleKey = normalizeMovieTitle(getTmdbTitle(result));
  return Boolean(titleKey) && !seenTitles.has(titleKey);
}

export function pickTopSeedMatch(seed: MindfuckSeed, results: TmdbMovieResult[]) {
  const seedTitleKey = normalizeMovieTitle(seed.name);
  const seedGenreId =
    seed.genre === null ? null : (TMDB_MOVIE_GENRE_IDS[seed.genre.trim().toLowerCase()] ?? null);

  const scored = results
    .filter((result) => {
      if (!result || typeof result.id !== "number") return false;
      const title = normalizeMovieTitle(getTmdbTitle(result));
      if (!title) return false;
      return title === seedTitleKey || title.includes(seedTitleKey) || seedTitleKey.includes(title);
    })
    .map((result) => {
      let score = 0;
      const title = normalizeMovieTitle(getTmdbTitle(result));
      if (title === seedTitleKey) score += 5;
      else if (title.includes(seedTitleKey) || seedTitleKey.includes(title)) score += 2;

      const year = result.release_date
        ? Number.parseInt(result.release_date.slice(0, 4), 10)
        : null;
      if (seed.year !== null && year === seed.year) score += 3;

      const rating = result.vote_average ?? 0;
      if (seed.rating !== null && rating >= seed.rating) score += 1;

      if (
        seedGenreId !== null &&
        Array.isArray(result.genre_ids) &&
        result.genre_ids.includes(seedGenreId)
      ) {
        score += 2;
      }

      return { result, score };
    })
    .sort((a, b) => b.score - a.score || (b.result.vote_count ?? 0) - (a.result.vote_count ?? 0));

  return scored[0]?.result ?? null;
}
