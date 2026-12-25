/**
 * The game's service worker. It serves the copy of the game the page keeps on the device when there is no
 * connection, or when the connection takes too long. With a good one the page always comes from the
 * server, so opening the game is all it takes to have the latest version.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** What the name of every copy starts with; the rest is the build, which grows with time. */
const COPY_PREFIX = "dungeon-game:";

/** How long the server has to answer before a kept page opens in its place, in milliseconds. */
const PATIENCE_MS = 4000;

/** Starts working at once, since a new worker serves the same copies as the one before. */
self.addEventListener("install", () => {
	void self.skipWaiting();
});

/** Serves the page that registered it too, so its first visit already works without a connection. */
self.addEventListener("activate", (event) => {
	event.waitUntil(self.clients.claim());
});

/** Answers for the game's page and its files; the wiki and `/version` go to the server as usual. */
self.addEventListener("fetch", (event) => {
	let { request } = event;
	let url = new URL(request.url);
	if (request.method !== "GET" || url.origin !== self.location.origin) return;
	if (request.mode === "navigate") {
		if (url.pathname === "/") event.respondWith(openPage(request));
	} else if (url.pathname.startsWith("/assets/")) {
		event.respondWith(serveFile(request));
	}
});

/** The page of the latest copy, or undefined when the device has none that is whole. */
async function keptPage() {
	let names = (await caches.keys()).filter((name) => name.startsWith(COPY_PREFIX));
	let builtAt = (name) => Number.parseInt(name.slice(COPY_PREFIX.length), 36);
	for (let name of names.sort((a, b) => builtAt(b) - builtAt(a))) {
		let page = await (await caches.open(name)).match("/");
		if (page !== undefined) return page;
	}
	return undefined;
}

/** The server's page, or the kept one when the server fails or is slow. */
async function openPage(request) {
	let fresh = fetch(request);
	let kept = await keptPage();
	if (kept === undefined) return fresh;
	let answer = fresh.then(
		(response) => (response.ok ? response : kept),
		() => kept,
	);
	let slow = new Promise((resolve) => setTimeout(() => resolve(kept), PATIENCE_MS));
	return Promise.race([answer, slow]);
}

/**
 * A file of the game, whose name changes with its content, so a kept one is always right, also when the
 * server says that its answer varies with the headers a script and a page ask with.
 */
async function serveFile(request) {
	return (await caches.match(request, { ignoreVary: true })) ?? fetch(request);
}
