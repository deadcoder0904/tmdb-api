import { serve } from "bun";

export function startServer(routes: NonNullable<Parameters<typeof serve>[0]["routes"]>) {
  const development =
    process.env.NODE_ENV !== "production"
      ? {
          hmr: true,
          console: true,
        }
      : undefined;

  const preferredPort = Number(process.env.PORT ?? 3000);
  const basePort = Number.isFinite(preferredPort) && preferredPort > 0 ? preferredPort : 3000;
  const maxPortAttempts = 20;
  let server: ReturnType<typeof serve> | null = null;

  for (let attempt = 0; attempt < maxPortAttempts; attempt += 1) {
    const port = basePort + attempt;
    try {
      const serveOptions = {
        port,
        routes,
        idleTimeout: 120,
      };

      if (development) {
        Object.assign(serveOptions, { development });
      }

      server = serve(serveOptions as Parameters<typeof serve>[0]);
      break;
    } catch (error) {
      if (typeof error === "object" && error && "code" in error && error.code === "EADDRINUSE") {
        continue;
      }
      throw error;
    }
  }

  if (!server) {
    throw new Error(`Unable to bind to ports ${basePort}-${basePort + maxPortAttempts - 1}.`);
  }

  return server;
}
