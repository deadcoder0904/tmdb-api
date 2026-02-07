import { afterEach, describe, expect, mock, test } from "bun:test";

type RouteHandlers = {
  "/api/tmdb/mindfuck": {
    GET: (req: Request) => Promise<Response>;
  };
  "/api/tmdb/trending": {
    GET: (req: Request) => Promise<Response>;
  };
};

function createItems(count: number) {
  return Array.from({ length: count }, (_, index) => ({
    id: index + 1,
    title: `Movie ${index + 1}`,
    overview: `Overview ${index + 1}`,
    year: "2010",
    posterPath: `/poster-${index + 1}.jpg`,
    backdropPath: `/backdrop-${index + 1}.jpg`,
    voteAverage: 7.5,
    voteCount: 100 + index,
    genreIds: [53],
  }));
}

async function loadRoutes(tmdbModule: Record<string, unknown>) {
  mock.module("./tmdb", () => tmdbModule);
  const module = (await import(`./routes.ts?test=${Math.random()}`)) as {
    routes: RouteHandlers;
  };
  return module.routes;
}

afterEach(() => {
  mock.restore();
});

describe("tmdb routes", () => {
  test("returns 500 when TMDB credentials are missing", async () => {
    const routes = await loadRoutes({
      MIND_FUCK_PER_PAGE: 20,
      MIND_FUCK_TOTAL_PAGES: 5,
      MIND_FUCK_VISIBLE_ITEMS: 100,
      buildTrendingUrl: () => new URL("https://api.themoviedb.org/3/trending/movie/day"),
      clampNumber: (value: number) => value,
      fetchTmdb: async () => new Response("{}"),
      getMindfuckItems: async () => [],
      getTmdbAuth: () => null,
    });

    const response = await routes["/api/tmdb/mindfuck"].GET(
      new Request("http://localhost:3001/api/tmdb/mindfuck"),
    );
    const payload = (await response.json()) as { error: string };

    expect(response.status).toBe(500);
    expect(payload.error).toContain("Missing TMDB credentials");
  });

  test("returns paginated mindfuck payload with expected values", async () => {
    const routes = await loadRoutes({
      MIND_FUCK_PER_PAGE: 20,
      MIND_FUCK_TOTAL_PAGES: 5,
      MIND_FUCK_VISIBLE_ITEMS: 100,
      buildTrendingUrl: () => new URL("https://api.themoviedb.org/3/trending/movie/day"),
      clampNumber: (value: number, min: number, max: number) => Math.min(Math.max(value, min), max),
      fetchTmdb: async () => new Response("{}"),
      getMindfuckItems: async () => createItems(100),
      getTmdbAuth: () => ({ headers: {}, apiKey: "test-key" }),
    });

    const response = await routes["/api/tmdb/mindfuck"].GET(
      new Request("http://localhost:3001/api/tmdb/mindfuck?page=999&language=en-US"),
    );
    const payload = (await response.json()) as {
      page: number;
      totalPages: number;
      totalItems: number;
      items: Array<{
        id: number;
        title: string;
        year: string | null;
        posterPath: string | null;
        backdropPath: string | null;
      }>;
    };

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("application/json");
    expect(payload.page).toBe(5);
    expect(payload.totalPages).toBe(5);
    expect(payload.totalItems).toBe(100);
    expect(payload.items).toHaveLength(20);
    expect(payload.items[0]).toMatchObject({
      id: 81,
      title: "Movie 81",
      year: "2010",
    });
    expect(payload.items[0]).toHaveProperty("posterPath");
    expect(payload.items[0]).toHaveProperty("backdropPath");
    expect(payload.items.every((item) => Boolean(item.posterPath ?? item.backdropPath))).toBe(true);
  });

  test("proxies TMDB trending response and forwards status/body/content-type", async () => {
    const fetchTmdbMock = mock(async () => {
      return new Response(JSON.stringify({ results: [{ id: 1, title: "Inception" }] }), {
        status: 202,
        headers: {
          "content-type": "application/json; charset=utf-8",
        },
      });
    });

    const buildTrendingUrlMock = mock((req: Request, auth: { apiKey: string }) => {
      const requestUrl = new URL(req.url);
      const url = new URL("https://api.themoviedb.org/3/trending/movie/day");
      url.searchParams.set("language", requestUrl.searchParams.get("language") ?? "en-US");
      const page = requestUrl.searchParams.get("page");
      if (page) url.searchParams.set("page", page);
      url.searchParams.set("api_key", auth.apiKey);
      return url;
    });

    const routes = await loadRoutes({
      MIND_FUCK_PER_PAGE: 20,
      MIND_FUCK_TOTAL_PAGES: 5,
      MIND_FUCK_VISIBLE_ITEMS: 100,
      buildTrendingUrl: buildTrendingUrlMock,
      clampNumber: (value: number) => value,
      fetchTmdb: fetchTmdbMock,
      getMindfuckItems: async () => [],
      getTmdbAuth: () => ({ headers: {}, apiKey: "test-key" }),
    });

    const response = await routes["/api/tmdb/trending"].GET(
      new Request("http://localhost:3001/api/tmdb/trending?page=2&language=fr-FR"),
    );
    const payload = (await response.json()) as { results: Array<{ id: number; title: string }> };

    expect(buildTrendingUrlMock).toHaveBeenCalledTimes(1);
    expect(fetchTmdbMock).toHaveBeenCalledTimes(1);
    const firstFetchTmdbCall = fetchTmdbMock.mock.calls[0];
    if (!firstFetchTmdbCall) throw new Error("Expected fetchTmdb to be called");
    const [forwardedUrl] = firstFetchTmdbCall as unknown as [URL, HeadersInit];
    expect(forwardedUrl.searchParams.get("page")).toBe("2");
    expect(forwardedUrl.searchParams.get("language")).toBe("fr-FR");
    expect(forwardedUrl.searchParams.get("api_key")).toBe("test-key");
    expect(response.status).toBe(202);
    expect(response.headers.get("content-type")).toContain("application/json");
    expect(payload.results[0]).toEqual({ id: 1, title: "Inception" });
  });

  test("defaults trending content-type to application/json when upstream header is missing", async () => {
    const routes = await loadRoutes({
      MIND_FUCK_PER_PAGE: 20,
      MIND_FUCK_TOTAL_PAGES: 5,
      MIND_FUCK_VISIBLE_ITEMS: 100,
      buildTrendingUrl: () => new URL("https://api.themoviedb.org/3/trending/movie/day"),
      clampNumber: (value: number) => value,
      fetchTmdb: async () => new Response('{"ok":true}', { status: 200 }),
      getMindfuckItems: async () => [],
      getTmdbAuth: () => ({ headers: {}, apiKey: "test-key" }),
    });

    const response = await routes["/api/tmdb/trending"].GET(
      new Request("http://localhost:3001/api/tmdb/trending"),
    );

    expect(response.headers.get("content-type")).toBe("application/json");
  });
});
