import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, resolve, sep } from "node:path";
import {
  ValidationError,
  createBook,
  getStats,
  progressPercent,
  queryBooks,
  updateBook,
} from "./books.js";

const PUBLIC_DIR = resolve(import.meta.dirname, "../public");
const MAX_BODY_BYTES = 64 * 1024;
const CONTENT_TYPES = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
};

const withProgress = (book) => ({ ...book, progress: progressPercent(book) });

function sendJson(response, status, body) {
  response.writeHead(status, { "content-type": "application/json; charset=utf-8" });
  response.end(JSON.stringify(body));
}

async function readJson(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) throw new ValidationError("request body is too large");
    chunks.push(chunk);
  }
  let body;
  try {
    body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new ValidationError("request body must be valid JSON");
  }
  if (body === null || typeof body !== "object" || Array.isArray(body)) {
    throw new ValidationError("request body must be a JSON object");
  }
  return body;
}

async function handleApi(request, response, url, store) {
  const route = `${request.method} ${url.pathname}`;

  if (route === "GET /api/books") {
    const books = queryBooks(store.list(), Object.fromEntries(url.searchParams));
    return sendJson(response, 200, { books: books.map(withProgress) });
  }
  if (route === "GET /api/stats") {
    return sendJson(response, 200, getStats(store.list()));
  }
  if (route === "POST /api/books") {
    const book = createBook(await readJson(request));
    store.add(book);
    return sendJson(response, 201, withProgress(book));
  }

  const id = url.pathname.match(/^\/api\/books\/([\w-]+)$/)?.[1];
  const book = id && store.get(id);
  if (!book) return sendJson(response, 404, { error: "not found" });

  if (request.method === "PATCH") {
    const updated = updateBook(book, await readJson(request));
    store.replace(updated);
    return sendJson(response, 200, withProgress(updated));
  }
  if (request.method === "DELETE") {
    store.remove(id);
    response.writeHead(204);
    return response.end();
  }
  return sendJson(response, 405, { error: "method not allowed" });
}

async function handleStatic(response, url) {
  const file = resolve(join(PUBLIC_DIR, url.pathname === "/" ? "index.html" : url.pathname));
  const body = file.startsWith(PUBLIC_DIR + sep) ? await readFile(file).catch(() => null) : null;
  if (body === null) {
    response.writeHead(404, { "content-type": "text/plain" });
    return response.end("Not found");
  }
  response.writeHead(200, {
    "content-type": CONTENT_TYPES[extname(file)] ?? "application/octet-stream",
    "cache-control": "no-store",
  });
  response.end(body);
}

export function createApp({ store }) {
  return createServer(async (request, response) => {
    try {
      const url = new URL(request.url, "http://localhost");
      if (url.pathname.startsWith("/api/")) await handleApi(request, response, url, store);
      else await handleStatic(response, url);
    } catch (error) {
      if (error instanceof ValidationError) return sendJson(response, 400, { error: error.message });
      console.error(error);
      sendJson(response, 500, { error: "something went wrong" });
    }
  });
}
