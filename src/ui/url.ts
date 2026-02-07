import { TOTAL_PAGES } from "./constants";

const parsePage = (value: string | null) => {
  const parsed = Number(value ?? "1");
  if (!Number.isFinite(parsed)) return 1;
  return Math.min(Math.max(Math.trunc(parsed), 1), TOTAL_PAGES);
};

export const getPageFromUrl = () => {
  if (typeof window === "undefined") return 1;
  const url = new URL(window.location.href);
  return parsePage(url.searchParams.get("page"));
};
