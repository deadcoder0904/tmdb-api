import { routes } from "./server/routes";
import { startServer } from "./server/startServer";

const server = startServer(routes);
console.log(`🚀 Server running at ${server.url}`);
