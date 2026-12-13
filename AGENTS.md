# Shelf

A small reading-list app: a Node HTTP server, a JSON file for storage, and a plain HTML/CSS/JS page.

- `src/books.js` holds the rules (validation, progress, sorting, stats) as pure functions. Put logic here, not in the page.
- `src/app.js` maps HTTP routes to those functions. `src/store.js` reads and writes `data/books.json`.
- `public/` is served as is. There is no build step.

Run `npm run dev` to start it and `npm test` to test it. If port 4310 is taken, the server uses the next free one and prints the URL.

- Keep it free of dependencies unless the task asks for one.
- Cover changes to `src/` with a test in `test/`.
- Show user-entered text with `textContent`, never `innerHTML`.
- `data/books.json` is local data and is not committed. Delete it to go back to `data/seed.json`.
