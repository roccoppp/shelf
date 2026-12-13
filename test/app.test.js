import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { createApp } from "../src/app.js";
import { createStore } from "../src/store.js";

async function startApp(t) {
  const dir = mkdtempSync(join(tmpdir(), "shelf-"));
  const files = { file: join(dir, "books.json"), seedFile: join(dir, "seed.json") };
  writeFileSync(files.seedFile, "[]");
  const app = createApp({ store: createStore(files) });
  app.listen(0, "127.0.0.1");
  await once(app, "listening");
  t.after(() => {
    app.close();
    rmSync(dir, { recursive: true });
  });

  const send = (path, method = "GET", body) =>
    fetch(`http://127.0.0.1:${app.address().port}${path}`, { method, body: body && JSON.stringify(body) });
  return { send, reopenStore: () => createStore(files) };
}

test("a book can be added, updated, saved and removed", async (t) => {
  const { send, reopenStore } = await startApp(t);

  const created = await send("/api/books", "POST", { title: "Emma", author: "Jane Austen", pages: 400 });
  assert.equal(created.status, 201);
  const { id } = await created.json();

  const updated = await send(`/api/books/${id}`, "PATCH", { pagesRead: 100, status: "reading" });
  assert.equal((await updated.json()).progress, 25);
  assert.equal(reopenStore().get(id).pagesRead, 100);

  assert.equal((await send(`/api/books/${id}`, "DELETE")).status, 204);
  assert.deepEqual(await (await send("/api/books")).json(), { books: [] });
});

test("bad requests get a useful status", async (t) => {
  const { send } = await startApp(t);
  assert.equal((await send("/api/books", "POST", { title: "No author" })).status, 400);
  assert.equal((await send("/api/books/missing", "PATCH", {})).status, 404);
});

test("only files inside public are served", async (t) => {
  const { send } = await startApp(t);
  assert.equal((await send("/")).status, 200);
  assert.equal((await send("/..%2fpackage.json")).status, 404);
  assert.equal((await send("/nope.js")).status, 404);
});
