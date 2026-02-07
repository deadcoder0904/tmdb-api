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

export type MindfuckResponse = {
  page: number;
  totalPages: number;
  totalItems: number;
  items: MindfuckItem[];
};
