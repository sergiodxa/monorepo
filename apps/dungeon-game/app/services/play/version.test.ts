/**
 * The title tells of an update once: from the first visit after a build changes until the player plays.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { beforeEach, expect, test, vi } from "vitest";

import { nameBuild, Version, VERSION_KEY } from "./version";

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
	let version = new Version(build);
	version.read();
	return version;
}

test("names a build by when it was built, down to the minute", () => {
	expect(nameBuild(OLD)).toBe("2026.12.24.0935");
	expect(nameBuild(NEW)).toBe("2026.12.24.1805");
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
