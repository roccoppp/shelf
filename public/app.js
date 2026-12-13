const $ = (selector, root = document) => root.querySelector(selector);

const view = { status: "", search: "", sort: "added" };

async function api(path, { method = "GET", body } = {}) {
  const response = await fetch(`/api${path}`, {
    method,
    headers: body ? { "content-type": "application/json" } : {},
    body: body && JSON.stringify(body),
  });
  if (response.status === 204) return null;
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  return data;
}

async function mutate(path, options) {
  let error = "";
  try {
    await api(path, options);
  } catch (cause) {
    error = cause.message;
  }
  await refresh();
  if (error) $("#message").textContent = error;
  return error === "";
}

function renderStats(stats) {
  const entries = [
    ["Books", stats.total],
    ["Reading", stats.reading],
    ["Finished", stats.done],
    ["Pages read", stats.pagesRead.toLocaleString()],
    ["Average rating", stats.averageRating ?? "–"],
  ];
  $("#stats").replaceChildren(
    ...entries.map(([label, value]) => {
      const group = document.createElement("div");
      const term = document.createElement("dt");
      const detail = document.createElement("dd");
      term.textContent = label;
      detail.textContent = value;
      group.append(term, detail);
      return group;
    }),
  );
}

function renderBook(book) {
  const item = $("#book-template").content.cloneNode(true).firstElementChild;
  const update = (body) => mutate(`/books/${book.id}`, { method: "PATCH", body });

  $("h2", item).textContent = book.title;
  $(".author", item).textContent = book.author;
  $(".bar-fill", item).style.width = `${book.progress}%`;
  $(".pages-total", item).textContent = `of ${book.pages} pages · ${book.progress}%`;

  const pagesRead = $(".pages-read", item);
  pagesRead.value = book.pagesRead;
  pagesRead.setAttribute("aria-label", `Pages read of ${book.title}`);
  pagesRead.addEventListener("change", () => update({ pagesRead: pagesRead.valueAsNumber }));

  const status = $(".status", item);
  status.value = book.status;
  status.addEventListener("change", () => update({ status: status.value }));

  const rating = $(".rating", item);
  rating.value = book.rating ?? "";
  rating.addEventListener("change", () =>
    update({ rating: rating.value === "" ? null : Number(rating.value) }),
  );

  $(".remove", item).addEventListener("click", () =>
    mutate(`/books/${book.id}`, { method: "DELETE" }),
  );
  return item;
}

let latestRefresh = 0;

async function refresh() {
  const current = ++latestRefresh;
  const params = new URLSearchParams(Object.entries(view).filter(([, value]) => value));
  const [{ books }, stats] = await Promise.all([api(`/books?${params}`), api("/stats")]);
  if (current !== latestRefresh) return;
  renderStats(stats);
  $("#books").replaceChildren(...books.map(renderBook));
  $("#message").textContent = books.length === 0 ? "No books here yet." : "";
}

$("#add-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const { title, author, pages } = Object.fromEntries(new FormData(form));
  const added = await mutate("/books", {
    method: "POST",
    body: { title, author, pages: Number(pages) },
  });
  if (added) form.reset();
});

$("#filters").addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  view.status = button.dataset.status;
  for (const other of $("#filters").children) other.ariaPressed = String(other === button);
  refresh();
});

$("#search").addEventListener("input", (event) => {
  view.search = event.target.value;
  refresh();
});

$("#sort").addEventListener("change", (event) => {
  view.sort = event.target.value;
  refresh();
});

refresh();
