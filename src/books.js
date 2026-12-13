import { randomUUID } from "node:crypto";

export const STATUSES = ["want", "reading", "done"];

export class ValidationError extends Error {}

function requireText(value, field) {
  if (typeof value !== "string" || value.trim() === "") {
    throw new ValidationError(`${field} is required`);
  }
  return value.trim();
}

function requireInteger(value, field, min) {
  if (!Number.isInteger(value) || value < min) {
    throw new ValidationError(`${field} must be a whole number of at least ${min}`);
  }
  return value;
}

export function createBook(input, now = new Date()) {
  return {
    id: randomUUID(),
    title: requireText(input.title, "title"),
    author: requireText(input.author, "author"),
    pages: requireInteger(input.pages, "pages", 1),
    pagesRead: 0,
    status: "want",
    rating: null,
    addedAt: now.toISOString(),
  };
}

export function updateBook(book, patch) {
  const next = { ...book };

  if (patch.pagesRead !== undefined) {
    next.pagesRead = requireInteger(patch.pagesRead, "pagesRead", 0);
  }
  if (patch.rating !== undefined) {
    if (patch.rating !== null && (!Number.isInteger(patch.rating) || patch.rating < 1 || patch.rating > 5)) {
      throw new ValidationError("rating must be between 1 and 5");
    }
    next.rating = patch.rating;
  }
  if (patch.status !== undefined) {
    if (!STATUSES.includes(patch.status)) {
      throw new ValidationError(`status must be one of ${STATUSES.join(", ")}`);
    }
    next.status = patch.status;
    if (patch.status === "done") next.pagesRead = next.pages;
    if (patch.status === "want") next.pagesRead = 0;
  }

  return next;
}

export function progressPercent(book) {
  return Math.round((book.pagesRead / book.pages) * 100);
}

const SORTS = {
  added: (a, b) => b.addedAt.localeCompare(a.addedAt),
  title: (a, b) => (a.title < b.title ? -1 : a.title > b.title ? 1 : 0),
  progress: (a, b) => progressPercent(b) - progressPercent(a),
};

export function queryBooks(books, { status, search = "", sort = "added" } = {}) {
  const needle = search.trim().toLowerCase();
  return books
    .filter((book) => !status || book.status === status)
    .filter((book) => `${book.title} ${book.author}`.toLowerCase().includes(needle))
    .toSorted(SORTS[sort] ?? SORTS.added);
}

export function getStats(books) {
  const done = books.filter((book) => book.status === "done");
  const ratingTotal = done.reduce((sum, book) => sum + (book.rating ?? 0), 0);
  return {
    total: books.length,
    reading: books.filter((book) => book.status === "reading").length,
    done: done.length,
    pagesRead: books.reduce((sum, book) => sum + book.pagesRead, 0),
    averageRating: done.length === 0 ? null : Math.round((ratingTotal / done.length) * 10) / 10,
  };
}
