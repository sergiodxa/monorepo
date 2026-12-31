/**
 * Tests how the browsing UI's state is read from its URL and written back to it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { readView, storyHref, viewHref } from "./view.js";

const FILES = [
	{ id: "views/broken", stories: [] },
	{ id: "views/list", stories: [{ id: "views/list/empty" }] },
];

const VIEWPORTS = { md: 768 };

/** The view a query string opens. */
function read(query: string) {
	return readView(new URLSearchParams(query), FILES, VIEWPORTS);
}

describe("readView", () => {
	test("opens the first story there is", () => {
		expect(read("").story).toBe("views/list/empty");
		expect(readView(new URLSearchParams(), FILES.slice(0, 1), VIEWPORTS).story).toBe(
			"views/broken",
		);
		expect(readView(new URLSearchParams(), [], VIEWPORTS).story).toBeUndefined();
	});

	test("drops a width, scheme, direction or grid it does not offer", () => {
		expect(read("width=md&scheme=dark&dir=rtl&grid=8")).toMatchObject({
			width: "md",
			scheme: "dark",
			dir: "rtl",
			grid: 8,
		});
		for (let size of ["", "2", "8.5", "9000", "eight"]) {
			expect(read(`grid=${size}`).grid, size).toBeUndefined();
		}
		expect(read("width=toString&scheme=sepia&dir=up")).toMatchObject({
			dir: undefined,
			width: undefined,
			scheme: undefined,
		});
	});
});

test("a view survives the trip through its URL", () => {
	let view = {
		story: "views/a b&c/empty",
		width: "md",
		scheme: "light",
		dir: "rtl",
		grid: 8,
	} as const;
	expect(read(viewHref(view).slice(2))).toEqual(view);
	expect(viewHref({})).toBe("/");
	expect(storyHref("views/a b/empty")).toBe("/stories/views/a%20b/empty");
	expect(storyHref("views/list/empty", "rtl")).toBe("/stories/views/list/empty?dir=rtl");
});
