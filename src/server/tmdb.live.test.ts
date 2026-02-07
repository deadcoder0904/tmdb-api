import { describe, expect, test } from "bun:test";
import { routes } from "./routes";
import { startServer } from "./startServer";

type MindfuckItem = {
  id: number;
  title: string;
  posterPath: string | null;
  backdropPath: string | null;
};

type MindfuckResponse = {
  page: number;
  totalPages: number;
  totalItems: number;
  items: MindfuckItem[];
};

type SeedEntry = {
  name?: string;
};

const runLive = process.env.RUN_LIVE_TMDB_TESTS === "1";
const liveTest = runLive ? test : test.skip;

function normalizeTitle(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

describe("tmdb live integration", () => {
  liveTest(
    "calls live TMDB using real seeds through server route",
    async () => {
      if (!process.env.TMDB_ACCESS_TOKEN?.trim() && !process.env.TMDB_API_KEY?.trim()) {
        throw new Error("Missing TMDB credentials. Set TMDB_ACCESS_TOKEN or TMDB_API_KEY.");
      }

      const rawSeeds = (await Bun.file(
        new URL("../mindfuck-seeds.json", import.meta.url),
      ).json()) as SeedEntry[];
      const seedSet = new Set(
        rawSeeds
          .map((seed) => (typeof seed.name === "string" ? normalizeTitle(seed.name) : ""))
          .filter(Boolean),
      );

      const server = startServer(routes);

      try {
        const response = await fetch(`${server.url}api/tmdb/mindfuck?page=1&language=en-US`);
        expect(response.status).toBe(200);
        expect(response.headers.get("content-type")).toContain("application/json");
        const pageResponse = (await response.json()) as MindfuckResponse;

        const allItems = pageResponse.items;
        expect(allItems.length).toBeGreaterThan(0);
        expect(allItems.length).toBeLessThanOrEqual(20);
        expect(allItems.every((item) => typeof item.id === "number")).toBe(true);
        expect(
          allItems.every((item) => typeof item.title === "string" && item.title.length > 0),
        ).toBe(true);
        expect(allItems.every((item) => Boolean(item.posterPath ?? item.backdropPath))).toBe(true);

        const matchedSeedTitles = allItems.reduce((count, item) => {
          return count + (seedSet.has(normalizeTitle(item.title)) ? 1 : 0);
        }, 0);

        expect(matchedSeedTitles).toBeGreaterThanOrEqual(5);
      } finally {
        server.stop(true);
      }
    },
    180_000,
  );
});
