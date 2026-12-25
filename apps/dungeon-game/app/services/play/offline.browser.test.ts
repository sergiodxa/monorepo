/**
 * The copy of the game on the device, against the browser's own cache with the server mocked by MSW: a copy
 * is whole or is never opened, a later build takes the place of an earlier one, and the service worker
 * opens the latest whole copy when the server fails.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { http, HttpResponse } from "msw";
import { setupWorker } from "msw/browser";
import { afterAll, afterEach, beforeAll, expect, test } from "vitest";

import { COPY_PREFIX, keepCopy } from "./offline";

import "../../../public/service-worker.js";

const OLD = Date.UTC(2026, 11, 24, 9).toString(36);
const NEW = Date.UTC(2026, 11, 24, 18).toString(36);

/** What the server has: the build it lists, the one its page is of, and whether its files arrive. */
let served = { listed: OLD, page: OLD, hasFiles: true, isDown: false };

const SERVER = setupWorker(
	http.get("/offline.json", () =>
		HttpResponse.json({ files: [`/assets/game-${served.listed}.js`] }),
	),
	http.get("/assets/:file", ({ params }) =>
		served.hasFiles
			? HttpResponse.text(`code of ${String(params.file)}`, { headers: { vary: "x-asked-by" } })
			: new HttpResponse(null, { status: 404 }),
	),
	http.get("/", () =>
		served.isDown
			? HttpResponse.error()
			: HttpResponse.html(
					`<html data-version="${served.page}"><head><link rel="stylesheet" href="/assets/look.css"><link rel="modulepreload" href="/assets/game-${served.page}.js"></head></html>`,
				),
	),
);

beforeAll(() => SERVER.start({ onUnhandledRequest: "bypass", quiet: true }));
afterAll(() => SERVER.stop());

afterEach(async () => {
	served = { listed: OLD, page: OLD, hasFiles: true, isDown: false };
	for (let name of await caches.keys()) await caches.delete(name);
});

/** Puts a build on the server. */
function deploy(build: string): void {
	served = { ...served, listed: build, page: build };
}

/** The builds with a copy whose page can be opened. */
async function wholeCopies(): Promise<string[]> {
	let whole: string[] = [];
	for (let name of await caches.keys()) {
		let page = await (await caches.open(name)).match("/");
		if (page !== undefined) whole.push(name.slice(COPY_PREFIX.length));
	}
	return whole;
}

/**
 * Asks the service worker for an address, answering null when it leaves the request alone. Its code runs on
 * this page, so it hears a `fetch` event sent here; only a browser can make a request to navigate, so the
 * mode is written over a plain one.
 */
async function ask(path: string, mode: string): Promise<string | null> {
	let headers = { "x-asked-by": "a script" };
	let request = new Request(new URL(path, location.origin), { headers });
	Object.defineProperty(request, "mode", { value: mode });
	let answers: Promise<Response>[] = [];
	let event = Object.assign(new Event("fetch"), {
		request,
		respondWith: (answer: Promise<Response>) => void answers.push(answer),
	});
	self.dispatchEvent(event);
	let [answer] = answers;
	return answer === undefined ? null : await (await answer).text();
}

test("keeps the page and every file of the build", async () => {
	await keepCopy(OLD);
	expect(await wholeCopies()).toEqual([OLD]);
	expect(await caches.match(`/assets/game-${OLD}.js`)).toBeDefined();
	expect(await caches.match("/assets/look.css")).toBeDefined();
});

test("a copy missing a file is never opened, and the next visit completes it", async () => {
	served.hasFiles = false;
	await expect(keepCopy(OLD)).rejects.toThrow();
	expect(await wholeCopies()).toEqual([]);
	served.hasFiles = true;
	await keepCopy(OLD);
	expect(await wholeCopies()).toEqual([OLD]);
});

test("a page of another build, as a deploy may serve, is left out", async () => {
	served.page = NEW;
	await keepCopy(OLD);
	expect(await wholeCopies()).toEqual([]);
});

test("a later build stays beside the one being played, and alone once it is the one played", async () => {
	await keepCopy(OLD);
	deploy(NEW);
	await keepCopy(OLD);
	expect(await wholeCopies()).toEqual([OLD, NEW]);
	await keepCopy(NEW);
	expect(await wholeCopies()).toEqual([NEW]);
});

test("the server's page opens while there is a connection", async () => {
	await keepCopy(OLD);
	deploy(NEW);
	expect(await ask("/", "navigate")).toContain(NEW);
});

test("the latest whole copy opens without a connection", async () => {
	await keepCopy(OLD);
	deploy(NEW);
	await keepCopy(OLD);
	served.isDown = true;
	expect(await ask("/", "navigate")).toContain(NEW);
});

test("a kept file needs no server, and the rest of the site is left to it", async () => {
	await keepCopy(OLD);
	served.hasFiles = false;
	expect(await ask(`/assets/game-${OLD}.js`, "cors")).toBe(`code of game-${OLD}.js`);
	expect(await ask("/wiki", "navigate")).toBeNull();
	expect(await ask("/version", "cors")).toBeNull();
});
