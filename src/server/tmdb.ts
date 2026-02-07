import {
  getTmdbTitle,
  isUniqueTitle,
  normalizeMovieTitle,
  parseMindfuckSeeds,
  pickTopSeedMatch,
  type MindfuckSeed,
  type TmdbMovieResult,
} from "./mindfuck-logic";

const TMDB_BASE_URL = "https://api.themoviedb.org/3";
const TMDB_RATE_LIMIT_WINDOW_MS = 1000;
const TMDB_RATE_LIMIT_MAX_REQUESTS = 40;
const TMDB_CACHE_TTL_MS = 10 * 60 * 1000;
const MIND_FUCK_TARGET_ITEMS = 120;

export const MIND_FUCK_PER_PAGE = 20;
export const MIND_FUCK_TOTAL_PAGES = 5;
export const MIND_FUCK_VISIBLE_ITEMS = MIND_FUCK_PER_PAGE * MIND_FUCK_TOTAL_PAGES;

type TmdbAuth = {
  headers: Record<string, string>;
  apiKey: string | null;
};

export type MindfuckItem = {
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

type TmdbMovieApiResult = TmdbMovieResult & {
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
};

const tmdbLimiter = {
  timestamps: [] as number[],
};

const rawMindfuckSeeds = (await Bun.file(
  new URL("../mindfuck-seeds.json", import.meta.url),
).json()) as Array<
  | string
  | {
      name?: string;
      rating?: number;
      year?: number;
      genre?: string;
    }
>;

const mindfuckSeeds: MindfuckSeed[] = parseMindfuckSeeds(rawMindfuckSeeds);

const mindfuckCache = new Map<string, { items: MindfuckItem[]; fetchedAt: number }>();

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitForTmdbSlot() {
  while (true) {
    const now = Date.now();
    tmdbLimiter.timestamps = tmdbLimiter.timestamps.filter(
      (timestamp) => now - timestamp < TMDB_RATE_LIMIT_WINDOW_MS,
    );

    if (tmdbLimiter.timestamps.length < TMDB_RATE_LIMIT_MAX_REQUESTS) {
      tmdbLimiter.timestamps.push(now);
      return;
    }

    const oldest = tmdbLimiter.timestamps[0] ?? now;
    const waitMs = Math.max(0, TMDB_RATE_LIMIT_WINDOW_MS - (now - oldest));
    await sleep(waitMs);
  }
}

async function withTmdbRateLimit<T>(fn: () => Promise<T>): Promise<T> {
  await waitForTmdbSlot();
  return fn();
}

async function mapWithConcurrency<T, R>(
  values: T[],
  concurrency: number,
  mapper: (value: T, index: number) => Promise<R>,
) {
  const workers = Math.max(1, Math.min(concurrency, values.length));
  const results: R[] = [];
  let cursor = 0;

  await Promise.all(
    Array.from({ length: workers }, async () => {
      while (true) {
        const index = cursor;
        cursor += 1;
        if (index >= values.length) break;
        results[index] = await mapper(values[index]!, index);
      }
    }),
  );

  return results;
}

export function getTmdbAuth(): TmdbAuth | null {
  const token = process.env.TMDB_ACCESS_TOKEN?.trim();
  if (token) {
    return {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      apiKey: null,
    };
  }

  const apiKey = process.env.TMDB_API_KEY?.trim();
  if (apiKey) {
    return {
      headers: {},
      apiKey,
    };
  }

  return null;
}

export function clampNumber(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

export async function fetchTmdb(url: URL, headers: HeadersInit) {
  return withTmdbRateLimit(async () => {
    const response = await fetch(url, { headers });
    if (response.status !== 429) return response;

    const retryAfter = response.headers.get("retry-after");
    const waitMs = retryAfter ? Number(retryAfter) * 1000 : 1000;
    if (Number.isFinite(waitMs) && waitMs > 0) {
      await sleep(waitMs);
    }

    return fetch(url, { headers });
  });
}

async function fetchMindfuckItems(language: string, auth: TmdbAuth) {
  const items: MindfuckItem[] = [];
  const seenIds = new Set<number>();
  const seenTitles = new Set<string>();
  const headers: Record<string, string> = {
    accept: "application/json",
    ...auth.headers,
  };

  const addItem = (result: TmdbMovieApiResult) => {
    if (items.length >= MIND_FUCK_TARGET_ITEMS) return false;
    if (!result || typeof result.id !== "number") return false;
    if (!result.poster_path && !result.backdrop_path) return false;
    if (seenIds.has(result.id)) return false;
    if (!isUniqueTitle(result, seenTitles)) return false;

    const title = getTmdbTitle(result);
    const titleKey = normalizeMovieTitle(title);

    seenIds.add(result.id);
    seenTitles.add(titleKey);
    items.push({
      id: result.id,
      title,
      overview: result.overview ?? "",
      year: result.release_date ? result.release_date.slice(0, 4) : null,
      posterPath: result.poster_path ?? null,
      backdropPath: result.backdrop_path ?? null,
      voteAverage: result.vote_average ?? 0,
      voteCount: result.vote_count ?? 0,
      genreIds: result.genre_ids ?? [],
    });
    return true;
  };

  const addResults = (results: TmdbMovieApiResult[]) => {
    for (const result of results) {
      if (items.length >= MIND_FUCK_TARGET_ITEMS) break;
      addItem(result);
    }
  };

  const topSeedMatches = await mapWithConcurrency(mindfuckSeeds, 8, async (seed) => {
    const url = new URL(`${TMDB_BASE_URL}/search/movie`);
    url.searchParams.set("query", seed.name);
    url.searchParams.set("include_adult", "false");
    url.searchParams.set("page", "1");
    url.searchParams.set("language", language);
    if (auth.apiKey) url.searchParams.set("api_key", auth.apiKey);

    const response = await fetchTmdb(url, headers);
    if (!response.ok) return null;

    const data = (await response.json()) as { results?: TmdbMovieApiResult[] };
    const results = data.results ?? [];
    return pickTopSeedMatch(seed, results) ?? null;
  });

  for (const topMatch of topSeedMatches) {
    if (items.length >= MIND_FUCK_TARGET_ITEMS) break;
    if (topMatch) addItem(topMatch);
  }

  if (items.length < MIND_FUCK_TARGET_ITEMS) {
    let page = 1;
    while (items.length < MIND_FUCK_TARGET_ITEMS && page <= 5) {
      const url = new URL(`${TMDB_BASE_URL}/trending/movie/day`);
      url.searchParams.set("language", language);
      url.searchParams.set("page", String(page));
      if (auth.apiKey) url.searchParams.set("api_key", auth.apiKey);

      const response = await fetchTmdb(url, headers);
      if (response.ok) {
        const data = (await response.json()) as { results?: TmdbMovieApiResult[] };
        addResults(data.results ?? []);
      }

      page += 1;
    }
  }

  return items;
}

export async function getMindfuckItems(language: string, auth: TmdbAuth) {
  const cached = mindfuckCache.get(language);
  const now = Date.now();
  if (cached && now - cached.fetchedAt < TMDB_CACHE_TTL_MS) {
    return cached.items;
  }

  const items = await fetchMindfuckItems(language, auth);
  mindfuckCache.set(language, { items, fetchedAt: now });
  return items;
}

export function buildTrendingUrl(req: Request, auth: TmdbAuth) {
  const requestUrl = new URL(req.url);
  const url = new URL(`${TMDB_BASE_URL}/trending/movie/day`);
  url.searchParams.set("language", requestUrl.searchParams.get("language") ?? "en-US");
  const page = requestUrl.searchParams.get("page");
  if (page) url.searchParams.set("page", page);
  if (auth.apiKey) url.searchParams.set("api_key", auth.apiKey);
  return url;
}
