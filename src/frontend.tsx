/**
 * This file is the entry point for the React app, it sets up the root
 * element and renders the App component to the DOM.
 *
 * It is included in `src/index.html`.
 */

import { createRoot } from "react-dom/client";
import type { Root } from "react-dom/client";
import { App } from "./App";

declare global {
  var __APP_ROOT__: Root | undefined;
}

function start() {
  const container = document.getElementById("root");
  if (!container) return;

  const root = globalThis.__APP_ROOT__ ?? createRoot(container);
  globalThis.__APP_ROOT__ = root;
  root.render(<App />);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", start);
} else {
  start();
}
