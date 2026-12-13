import assert from "node:assert/strict";
import { test } from "node:test";
import { createBook, getStats, progressPercent, queryBooks, updateBook } from "../src/books.js";

const book = (overrides = {}) => ({
  ...createBook({ title: "Kindred", author: "Octavia E. Butler", pages: 200 }),
  ...overrides,
});

test("a new book starts unread and trimmed", () => {
  const created = createBook({ title: "  Piranesi ", author: "Susanna Clarke", pages: 272 });
  assert.equal(created.title, "Piranesi");
  assert.equal(created.status, "want");
  assert.equal(created.pagesRead, 0);
});

test("invalid input is rejected", () => {
  assert.throws(() => createBook({ title: "", author: "x", pages: 1 }), /title is required/);
  assert.throws(() => createBook({ title: "x", author: "x", pages: 0 }), /pages must be/);
  assert.throws(() => updateBook(book(), { rating: 6 }), /rating must be/);
  assert.throws(() => updateBook(book(), { status: "lost" }), /status must be/);
});

test("finishing a book marks every page as read", () => {
  assert.equal(updateBook(book({ pagesRead: 50 }), { status: "done" }).pagesRead, 200);
});

test("progress is a whole percentage", () => {
  assert.equal(progressPercent(book({ pagesRead: 67 })), 34);
});

test("books can be filtered, searched and sorted", () => {
  const books = [
    book({ title: "Kindred", status: "want", addedAt: "2026-01-01" }),
    book({ title: "Ficciones", author: "Borges", status: "reading", addedAt: "2026-02-01" }),
  ];
  const titles = (query) => queryBooks(books, query).map(({ title }) => title);

  assert.deepEqual(titles(), ["Ficciones", "Kindred"]);
  assert.deepEqual(titles({ status: "want" }), ["Kindred"]);
  assert.deepEqual(titles({ search: "BORGES" }), ["Ficciones"]);
  assert.deepEqual(titles({ sort: "title" }), ["Ficciones", "Kindred"]);
});

test("stats summarise the shelf", () => {
  const stats = getStats([
    book({ status: "done", pagesRead: 200, rating: 5 }),
    book({ status: "done", pagesRead: 200, rating: 4 }),
    book({ status: "reading", pagesRead: 20 }),
  ]);
  assert.deepEqual(stats, { total: 3, reading: 1, done: 2, pagesRead: 420, averageRating: 4.5 });
});
