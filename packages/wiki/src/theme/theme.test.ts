/**
 * Proves how a folder of files becomes a theme and what the document's styles are made of.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { classic } from "./classic.js";
import { safeColor } from "./color.js";

import { defineTheme, stylesheet } from "./index.js";

describe("defineTheme", () => {
	let look = defineTheme({ "./look/article.liquid": "look", "./look/theme.css": ".look{}" });

	test("replaces files by name and puts theme.css last", () => {
		let theme = look(
			{ accent: "#b45309", width: "wide" },
			{
				"../../wiki/theme/article.boss.liquid": "boss",
				"../../wiki/theme/theme.css": ".mine{}",
				"../../wiki/theme/README.md": "notes",
			},
		);

		expect(theme.templates).toEqual({ "article.liquid": "look", "article.boss.liquid": "boss" });
		expect(theme.stylesheet.indexOf("--wiki-accent: #b45309")).toBeGreaterThan(
			theme.stylesheet.indexOf(".look{}"),
		);
		expect(theme.stylesheet).toContain("--wiki-measure: 50rem");
		expect(theme.stylesheet.endsWith(".mine{}")).toBe(true);
	});

	test("sharpens pictures of pixel art", () => {
		expect(look({ pixelated: true }).stylesheet).toContain("--wiki-image-rendering: pixelated");
	});
});

describe("stylesheet", () => {
	test("gives a page its own color", () => {
		expect(stylesheet(classic(), "#62b6c4")).toMatch(/--wiki-accent: #62b6c4; }$/);
		expect(stylesheet(classic(), "red; } body { display: none")).toBe(classic().stylesheet);
	});

	test("cannot close the element it is written in", () => {
		let css = stylesheet(classic({}, { "theme.css": `a::after{content:"</style><script>"}` }));

		expect(css).not.toMatch(/<\/style/i);
	});
});

test.each(["#fff", "teal", "oklch(0.7 0.1 200)", "rgb(1, 2, 3)"])(
	"accepts the color %s",
	(color) => {
		expect(safeColor(color)).toBe(color);
	},
);

test.each(["", "red;", "url(//a.com)", "var(--x)", "rgb(url(x))"])("refuses %j", (color) => {
	expect(safeColor(color)).toBeUndefined();
});
