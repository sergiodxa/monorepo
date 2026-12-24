/**
 * Proves how a folder of files becomes a theme and what the document's styles are made of.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { stylesheet, theme } from "./index.js";

describe("theme", () => {
	test("takes templates and styles by file name", () => {
		let look = theme(
			{
				"../../wiki/theme/article.boss.liquid": "boss",
				"../../wiki/theme/theme.css": "p{}",
				"../../wiki/theme/README.md": "notes",
			},
			{ width: "wide" },
		);

		expect(look).toEqual({
			templates: { "article.boss.liquid": "boss" },
			stylesheet: "p{}",
			settings: { width: "wide" },
		});
	});
});

describe("stylesheet", () => {
	test("puts the settings after the package's styles and theme.css last", () => {
		let css = stylesheet(theme({ "theme.css": ".mine{}" }, { accent: "#b45309", width: "wide" }));

		expect(css.indexOf("--wiki-accent: #b45309")).toBeGreaterThan(css.indexOf(".wiki-title"));
		expect(css).toContain("--wiki-measure: 50rem");
		expect(css.endsWith(".mine{}")).toBe(true);
	});

	test("cannot close the element it is written in", () => {
		let css = stylesheet(theme({ "theme.css": `a::after{content:"</style><script>"}` }));

		expect(css).not.toMatch(/<\/style/i);
	});
});
