import { describe, expect, test } from "bun:test";
import {
  isUniqueTitle,
  normalizeMovieTitle,
  parseMindfuckSeeds,
  pickTopSeedMatch,
  type MindfuckSeed,
  type TmdbMovieResult,
} from "./mindfuck-logic";

describe("mindfuck logic", () => {
  test("normalizes titles consistently", () => {
    expect(normalizeMovieTitle("  Coherence (2013)! ")).toBe("coherence 2013");
  });

  test("parses mixed seed formats and drops invalid seeds", () => {
    const seeds = parseMindfuckSeeds([
      "Coherence",
      { name: "Triangle", year: 2009, rating: 6.9, genre: "Thriller" },
      { name: "   " },
      { year: 2014 },
    ]);
    expect(seeds).toEqual([
      { name: "Coherence", rating: null, year: null, genre: null },
      { name: "Triangle", year: 2009, rating: 6.9, genre: "Thriller" },
    ]);
  });

  test("matches by seed title and prefers year/genre-aligned candidate", () => {
    const seed: MindfuckSeed = {
      name: "Coherence",
      rating: 7.0,
      year: 2013,
      genre: "Thriller",
    };
    const results: TmdbMovieResult[] = [
      {
        id: 1,
        title: "Coherence",
        release_date: "2014-01-01",
        vote_average: 7.8,
        vote_count: 400,
        genre_ids: [18],
      },
      {
        id: 2,
        title: "Coherence",
        release_date: "2013-09-19",
        vote_average: 7.2,
        vote_count: 300,
        genre_ids: [53],
      },
    ];

    const top = pickTopSeedMatch(seed, results);
    expect(top?.id).toBe(2);
  });

  test("treats repeated normalized titles as duplicates", () => {
    const seenTitles = new Set<string>(["coherence"]);
    expect(
      isUniqueTitle(
        {
          id: 2,
          title: "Coherence!",
        },
        seenTitles,
      ),
    ).toBe(false);
  });
});
