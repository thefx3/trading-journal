/**
 * Offline reading. The network always comes first: a saved copy is shown only
 * when it fails or the server is in error. Nothing is written offline. See
 * docs/ARCHITECTURE.md.
 */
const STATIC = "risknote-static-v1";
const PAGES = "risknote-pages-v1";
const IMAGES = "risknote-images-v1";
/** What the user chose to keep: never removed to make room. */
const SAVED = "risknote-saved-v1";
const OFFLINE_PAGE = "/offline.html";

const LIMITS = {
  [STATIC]: 300,
  [PAGES]: 60,
  [IMAGES]: 400,
  [SAVED]: Infinity,
};
/** Images downloaded at the same time when the user saves a chapter. */
const PARALLEL = 4;
/** Pages to read. Forms and settings are never saved. */
const READABLE =
  /^\/(journal(\/calendar|\/\d{4}-\d{2}-\d{2})?|trades(\/[0-9a-f-]{36})?|playbook(\/[0-9a-f-]{36})?|profile)$/;
/** A page is not fetched again for its copy before this delay. */
const FRESH_MS = 5 * 60 * 1000;
/** With a very slow network, show the copy after this delay. */
const PATIENCE_MS = 8000;
/** Pages whose images are all saved, seen or not. */
const WITH_IMAGES =
  /^\/(journal(\/\d{4}-\d{2}-\d{2})?|(trades|playbook)\/[0-9a-f-]{36})$/;
/** Width of the images saved ahead of time: sharp on a phone. */
const SAVED_WIDTH = "1080";
const SAVED_AT = "x-risknote-saved-at";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC)
      .then((cache) => cache.add(OFFLINE_PAGE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter((name) => name.startsWith("risknote-") && !LIMITS[name])
            .map((name) => caches.delete(name)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (request.mode === "navigate") event.respondWith(openPage(event, url));
  else if (url.pathname.startsWith("/_next/static/"))
    event.respondWith(openStatic(event, url));
  else if (url.pathname === "/_next/image")
    event.respondWith(openImage(event, url));
});

/** The app sends the pages to keep: the main ones, then those being read. */
self.addEventListener("message", (event) => {
  if (event.data?.type === "save-pages")
    event.waitUntil(savePages(event.data.paths));
  if (event.data?.type === "save-slides")
    event.waitUntil(saveSlides(event.data, event.ports[0]));
});

async function put(name, key, response) {
  try {
    const cache = await caches.open(name);
    await cache.put(key, response);
    // Oldest entries first.
    const keys = await cache.keys();
    const extra = keys.length - LIMITS[name];
    if (extra <= 0) return;
    for (const old of keys.slice(0, extra + 1))
      if (!old.url.endsWith(OFFLINE_PAGE)) await cache.delete(old);
  } catch {
    // The device has no space left: the app still works online.
  }
}

async function match(name, key) {
  const cache = await caches.open(name);
  return cache.match(key, { ignoreVary: true });
}

/* Pages */

async function openPage(event, url) {
  const network = fetch(event.request);
  // A redirect to the sign-in page is not a page to keep.
  if (READABLE.test(url.pathname))
    event.waitUntil(
      network
        .then((response) => keepPage(url.pathname, response.clone()))
        .catch(() => {}),
    );
  const copy = await latestPage(url.pathname);
  try {
    if (!copy) return await network;
    const response = await Promise.race([network, giveUp()]);
    return response.status < 500 ? response : copy;
  } catch {
    if (url.pathname === "/") return Response.redirect("/journal");
    return copy ?? (await match(STATIC, OFFLINE_PAGE)) ?? Response.error();
  }
}

/** A saved chapter can be older or newer than its last visit. */
async function latestPage(path) {
  const copies = await Promise.all([match(PAGES, path), match(SAVED, path)]);
  const savedAt = (copy) => Number(copy.headers.get(SAVED_AT));
  return copies.filter(Boolean).sort((a, b) => savedAt(b) - savedAt(a))[0];
}

function giveUp() {
  return new Promise((_, reject) =>
    setTimeout(() => reject(new Error("Too slow")), PATIENCE_MS),
  );
}

async function keepPage(path, response, name = PAGES) {
  if (
    !response.ok ||
    response.redirected ||
    !response.headers.get("content-type")?.includes("text/html")
  )
    return;
  const html = await response.text();
  const headers = {
    "content-type": "text/html; charset=utf-8",
    [SAVED_AT]: String(Date.now()),
  };
  await put(name, path, new Response(html, { headers }));
  return html;
}

async function savePages(paths) {
  // One at a time: the page on screen keeps the network.
  for (const path of paths) {
    if (!READABLE.test(path)) continue;
    try {
      const copy = await match(PAGES, path);
      const age = Date.now() - Number(copy?.headers.get(SAVED_AT) ?? 0);
      let html;
      if (copy && age < FRESH_MS) html = await copy.text();
      else {
        const response = await fetch(path, {
          headers: { accept: "text/html" },
        });
        // Signed out: stop here.
        if (response.redirected) return;
        html = await keepPage(path, response);
      }
      if (html) await saveAssets(html, WITH_IMAGES.test(path));
    } catch {
      return;
    }
  }
}

/** The scripts of a page and, if asked, its images. */
async function saveAssets(html, withImages, name = STATIC) {
  const files = new Set(
    html.match(
      /\/_next\/static\/[\w./~%@()-]+\.(?:js|css|woff2)(?:\?dpl=[\w-]+)?/g,
    ),
  );
  for (const file of files) {
    if (await match(name, file)) continue;
    const response = (await match(STATIC, file)) ?? (await fetch(file));
    if (response.ok) await put(name, file, response);
  }
  if (!withImages) return;
  const sources = new Set(
    html.replaceAll("&amp;", "&").match(/\/_next\/image\?[^\s"'\\]+/g),
  );
  // A chapter draws one section at a time: the other slides are in its data.
  for (const slide of html.match(
    /https?:\/\/[^\s"'\\]+\/object\/sign\/playbook-media\/[^\s"'\\]+/g,
  ) ?? [])
    sources.add(
      `/_next/image?url=${encodeURIComponent(slide)}&w=${SAVED_WIDTH}&q=75`,
    );
  for (const source of sources) {
    const url = new URL(source, self.location.origin);
    if (url.searchParams.get("w") !== SAVED_WIDTH) continue;
    // Requested once: the token changes, the file does not.
    const key = imageKey(url);
    if ((await match(IMAGES, key)) || (await match(SAVED, key))) continue;
    const response = await fetch(url);
    if (response.ok) await put(IMAGES, key, response);
  }
}

/**
 * Slides chosen in the playbook, with their chapter page. Each one is answered
 * on `port`, then `{ ok }`: here a failure must be told.
 */
async function saveSlides({ path, slides }, port) {
  try {
    const page = await fetch(path, { headers: { accept: "text/html" } });
    const html = await keepPage(path, page, SAVED);
    if (!html) throw new Error("No page");
    await saveAssets(html, false, SAVED);
    const cache = await caches.open(SAVED);
    const queue = [...slides];
    const work = async () => {
      for (let slide = queue.shift(); slide; slide = queue.shift()) {
        const url = new URL(
          `/_next/image?url=${encodeURIComponent(slide)}&w=${SAVED_WIDTH}&q=75`,
          self.location.origin,
        );
        const key = imageKey(url);
        const response = (await match(IMAGES, key)) ?? (await fetch(url));
        if (!response.ok) throw new Error("No image");
        await cache.put(key, response);
        port.postMessage({ saved: slide });
      }
    };
    await Promise.all(Array.from({ length: PARALLEL }, work));
    // `put` hides a full device.
    port.postMessage({ ok: Boolean(await match(SAVED, path)) });
  } catch {
    port.postMessage({ ok: false });
  }
}

/* Files of the app: their name changes with their content. */

async function openStatic(event, url) {
  const copy = await match(STATIC, url.href);
  if (copy) return copy;
  try {
    const response = await fetch(event.request);
    if (response.ok) event.waitUntil(put(STATIC, url.href, response.clone()));
    return response;
  } catch (error) {
    const saved = await match(SAVED, url.href);
    if (saved) return saved;
    throw error;
  }
}

/* Images */

/** The signed token changes on each visit: the file and the width identify it. */
function imageKey(url) {
  const source = url.searchParams.get("url") ?? "";
  const file = encodeURIComponent(source.split("?")[0]);
  return `/_next/image?file=${file}&w=${url.searchParams.get("w")}`;
}

/** The same width or, failing that, the largest one. */
async function findImage(url) {
  const key = imageKey(url);
  const exact = (await match(IMAGES, key)) ?? (await match(SAVED, key));
  if (exact) return exact;
  const prefix = new URL(key.replace(/&w=\d+$/, "&w="), self.location.origin)
    .href;
  const width = (entry) => Number(new URL(entry.url).searchParams.get("w"));
  let best;
  for (const name of [IMAGES, SAVED])
    for (const entry of await (await caches.open(name)).keys())
      if (
        entry.url.startsWith(prefix) &&
        (!best || width(entry) > width(best.entry))
      )
        best = { name, entry };
  return best && match(best.name, best.entry);
}

async function openImage(event, url) {
  try {
    const response = await fetch(event.request);
    if (response.ok)
      event.waitUntil(put(IMAGES, imageKey(url), response.clone()));
    return response;
  } catch (error) {
    const copy = await findImage(url);
    if (copy) return copy;
    throw error;
  }
}
