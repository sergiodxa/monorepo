/**
 * The title tells of an update once: from the first visit after a build changes until the player plays. A page left open
 * learns from the server that a later build is out, and stays quiet about anything else it answers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";

import { slugsIn } from "~/app/services/wiki/texts";
import { UPDATES_PAGE } from "~/config/constants";

import { CHECK_EVERY, nameBuild, updatesHref, Version, VERSION_KEY } from "./version";

const EARLIER = Date.UTC(2026, 11, 23, 22, 0).toString(36);
const OLD = Date.UTC(2026, 11, 24, 9, 35).toString(36);
const NEW = Date.UTC(2026, 11, 24, 18, 5).toString(36);

let kept = new Map<string, string>();

beforeEach(() => {
	kept = new Map();
	vi.stubGlobal("localStorage", {
		getItem: (key: string) => kept.get(key) ?? null,
		setItem: (key: string, value: string) => void kept.set(key, value),
	});
});

/** The version of a page just opened on a build. */
function visit(build: string | null): Version {
	let dataset = { version: build ?? undefined };
	vi.stubGlobal("document", { cookie: "", documentElement: { dataset } });
	let version = new Version();
	version.read();
	return version;
}

test("names a build by when it was built, down to the minute", () => {
	expect(nameBuild(OLD)).toBe("2026.12.24.0935");
	expect(nameBuild(NEW)).toBe("2026.12.24.1805");
});

test("the news lead to a page the wiki has in each language", () => {
	expect(updatesHref("en")).toBe("/wiki/guides/updates");
	expect(updatesHref("es")).toBe("/wiki/es/guides/updates");
	expect(slugsIn("guides")).toContain(UPDATES_PAGE);
	expect(slugsIn("es/guides")).toContain(`es/${UPDATES_PAGE}`);
});

test("a first visit has no news", () => {
	expect(visit(NEW).isNews(false)).toBe(false);
});

test("a playthrough from before builds were kept has news", () => {
	expect(visit(NEW).isNews(true)).toBe(true);
});

test("the build played last has no news", () => {
	visit(NEW).play();

	expect(visit(NEW).isNews(true)).toBe(false);
});

test("another build has news on every visit until the player plays", () => {
	visit(OLD).play();

	expect(visit(NEW).isNews(true)).toBe(true);
	let version = visit(NEW);
	expect(version.isNews(true)).toBe(true);

	version.play();
	expect(version.isNews(true)).toBe(false);
	expect(kept.get(VERSION_KEY)).toBe(NEW);
});

test("a page of no build names none, tells nothing and keeps nothing", () => {
	let version = visit(null);
	version.play();

	expect(version.name).toBeNull();
	expect(version.isNews(true)).toBe(false);
	expect(kept.size).toBe(0);
});

test("a browser that keeps nothing still ends the news of the page", () => {
	vi.stubGlobal("localStorage", {
		getItem: () => null,
		setItem: () => {
			throw new Error("full");
		},
	});
	let version = visit(NEW);
	version.play();

	expect(version.isNews(true)).toBe(false);
});

describe("asking the server", () => {
	let server = setupServer();
	let url = "http://localhost/version";

	beforeAll(() => {
		vi.stubGlobal("location", { href: "http://localhost/", origin: "http://localhost" });
		server.listen({ onUnhandledRequest: "error" });
	});
	afterEach(() => server.resetHandlers());
	afterAll(() => server.close());

	test.each([
		["a later build", { build: NEW }, true],
		["the same build", { build: OLD }, false],
		["an earlier build, still served during a deploy", { build: EARLIER }, false],
		["no build", { build: null }, false],
		["something else", { hello: 1 }, false],
	])("%s", async (_, body, isBehind) => {
		server.use(http.get(url, () => HttpResponse.json(body)));
		let version = visit(OLD);

		expect(await version.check()).toBe(isBehind);
		expect(version.isBehind).toBe(isBehind);
	});

	test("an error or no connection changes nothing, and the next time can still tell", async () => {
		let version = visit(OLD);
		server.use(http.get(url, () => new HttpResponse("Oops", { status: 500 })));
		expect(await version.check()).toBe(false);
		server.use(http.get(url, () => HttpResponse.error()));
		expect(await version.check()).toBe(false);

		server.use(http.get(url, () => HttpResponse.json({ build: NEW })));
		expect(await version.check()).toBe(true);
	});

	test("tells once that the page is behind", async () => {
		server.use(http.get(url, () => HttpResponse.json({ build: NEW })));
		let version = visit(OLD);
		await version.check();

		expect(await version.check()).toBe(false);
		expect(version.isBehind).toBe(true);
	});
});

test("asks every half hour, and at once on coming back after longer than that", async () => {
	vi.useFakeTimers();
	let version = visit(OLD);
	let page = Object.assign(new EventTarget(), { hidden: false });
	vi.stubGlobal("document", page);
	let check = vi.spyOn(version, "check").mockResolvedValue(false);
	let closed = new AbortController();
	let onBehind = vi.fn();
	version.watch(closed.signal, onBehind);

	await vi.advanceTimersByTimeAsync(CHECK_EVERY - 1);
	page.dispatchEvent(new Event("visibilitychange"));
	expect(check).not.toHaveBeenCalled();
	await vi.advanceTimersByTimeAsync(1);
	expect(check).toHaveBeenCalledTimes(1);

	page.hidden = true;
	await vi.advanceTimersByTimeAsync(CHECK_EVERY * 4);
	expect(check).toHaveBeenCalledTimes(1);
	expect(onBehind).not.toHaveBeenCalled();

	check.mockResolvedValue(true);
	page.hidden = false;
	page.dispatchEvent(new Event("visibilitychange"));
	await vi.advanceTimersByTimeAsync(0);
	expect(check).toHaveBeenCalledTimes(2);
	expect(onBehind).toHaveBeenCalledOnce();

	closed.abort();
	await vi.advanceTimersByTimeAsync(CHECK_EVERY * 2);
	expect(check).toHaveBeenCalledTimes(2);
	vi.useRealTimers();
});
