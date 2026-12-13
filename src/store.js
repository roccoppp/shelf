import { copyFileSync, existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";

export function createStore({ file, seedFile }) {
  if (!existsSync(file)) copyFileSync(seedFile, file);
  let books = JSON.parse(readFileSync(file, "utf8"));

  function save(next) {
    writeFileSync(`${file}.tmp`, `${JSON.stringify(next, null, 2)}\n`);
    renameSync(`${file}.tmp`, file);
    books = next;
  }

  return {
    list: () => books,
    get: (id) => books.find((book) => book.id === id),
    add: (book) => save([...books, book]),
    replace: (book) => save(books.map((existing) => (existing.id === book.id ? book : existing))),
    remove: (id) => save(books.filter((book) => book.id !== id)),
  };
}
