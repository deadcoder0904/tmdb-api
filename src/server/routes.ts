import index from "../index.html";
import {
  MIND_FUCK_PER_PAGE,
  MIND_FUCK_TOTAL_PAGES,
  MIND_FUCK_VISIBLE_ITEMS,
  buildTrendingUrl,
  clampNumber,
  fetchTmdb,
  getMindfuckItems,
  getTmdbAuth,
} from "./tmdb";

function missingTmdbCredentials() {
  return Response.json(
    { error: "Missing TMDB credentials. Set TMDB_ACCESS_TOKEN or TMDB_API_KEY." },
    { status: 500 },
  );
}

export const routes = {
  "/*": index,

  "/api/hello": {
    async GET() {
      return new Response("Hello world", {
        headers: {
          "content-type": "text/plain; charset=utf-8",
        },
      });
    },
  },

  "/api/tmdb/mindfuck": {
    async GET(req: Request) {
      const auth = getTmdbAuth();
      if (!auth) return missingTmdbCredentials();

      const requestUrl = new URL(req.url);
      const language = requestUrl.searchParams.get("language") ?? "en-US";
      const pageParam = Number(requestUrl.searchParams.get("page") ?? "1");
      const page = clampNumber(
        Number.isFinite(pageParam) ? pageParam : 1,
        1,
        MIND_FUCK_TOTAL_PAGES,
      );

      const items = await getMindfuckItems(language, auth);
      const visibleItems = items.slice(0, MIND_FUCK_VISIBLE_ITEMS);
      const start = (page - 1) * MIND_FUCK_PER_PAGE;
      const pageItems = visibleItems.slice(start, start + MIND_FUCK_PER_PAGE);

      return Response.json({
        page,
        totalPages: MIND_FUCK_TOTAL_PAGES,
        totalItems: visibleItems.length,
        items: pageItems,
      });
    },
  },

  "/api/tmdb/trending": {
    async GET(req: Request) {
      const auth = getTmdbAuth();
      if (!auth) return missingTmdbCredentials();

      const url = buildTrendingUrl(req, auth);
      const headers: Record<string, string> = {
        accept: "application/json",
        ...auth.headers,
      };

      const response = await fetchTmdb(url, headers);
      const body = await response.text();
      const contentType = response.headers.get("content-type") ?? "application/json";

      return new Response(body, {
        status: response.status,
        headers: {
          "content-type": contentType,
        },
      });
    },
  },
};
