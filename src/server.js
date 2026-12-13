import { resolve } from "node:path";
import { createApp } from "./app.js";
import { createStore } from "./store.js";

const DATA_DIR = resolve(import.meta.dirname, "../data");
const FIRST_PORT = Number(process.env.PORT ?? 4310);
const LAST_PORT = FIRST_PORT + 20;

const app = createApp({
  store: createStore({ file: `${DATA_DIR}/books.json`, seedFile: `${DATA_DIR}/seed.json` }),
});

let port = FIRST_PORT;
app.on("error", (error) => {
  // Another worktree's server usually holds the first port, so move along.
  if (error.code !== "EADDRINUSE" || port >= LAST_PORT) throw error;
  port += 1;
  app.listen(port, "127.0.0.1");
});
app.on("listening", () => console.log(`Shelf is running at http://localhost:${port}`));
app.listen(port, "127.0.0.1");
