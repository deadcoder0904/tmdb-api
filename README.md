# Mindfuck Vault

A Bun + React app for discovering curated mind-bending movies using TMDB.

![Mindfuck Vault](./mindfuck-vault.jpg)

## Overview

- Backend: Bun server that proxies TMDB and builds a curated catalog from seed titles.
- Frontend: React UI with movie cards and URL-based pagination.
- Curation: Seed-driven ranking + deduplication to avoid repeated titles.

## Key Features

- Curated endpoint: `GET /api/tmdb/mindfuck?page=1&language=en-US`
- Trending proxy: `GET /api/tmdb/trending?page=1&language=en-US`
- Title-level dedupe before pagination
- Configurable seed list in `src/mindfuck-seeds.json`

## Tech Stack

- Bun
- React 19
- TypeScript
- Tailwind CSS 4

## Requirements

- Bun `1.3.8+`
- One TMDB credential:
  - `TMDB_ACCESS_TOKEN` (recommended), or
  - `TMDB_API_KEY`

## Setup

```bash
bun install
```

Set environment variables:

```bash
export TMDB_ACCESS_TOKEN="your_tmdb_access_token"
# or
export TMDB_API_KEY="your_tmdb_api_key"
```

## Run

```bash
bun dev
```

Production:

```bash
bun start
```

## Scripts

- `bun dev` - Start dev server with hot reload
- `bun start` - Start production server
- `bun test` - Run tests
- `bun run test:live` - Run live TMDB integration test (requires network + creds)
- `bun run build` - Build frontend assets
- `bun run typecheck` - TypeScript checks
- `bun run lint` - Lint with oxlint
- `bun run format` - Format with oxfmt

## Project Structure

- `src/index.ts` - App entrypoint
- `src/server/startServer.ts` - Server bootstrap
- `src/server/routes.ts` - API routes
- `src/server/tmdb.ts` - TMDB client, ranking, dedupe, pagination
- `src/mindfuck-seeds.json` - Curated seed dataset
- `src/App.tsx` - Main frontend app
