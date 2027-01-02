/**
 * The landing page repeats Remix style tags inside the search frame. A later copy of a
 * base padding rule overrides the container query that opens the gutter, so the page
 * has to ship each rule once.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { fetchApp } from "~/app/test/router";

import { dropRepeatedRemixStyles } from "./remix-styles";

describe("dropRepeatedRemixStyles", () => {
	test("keeps the first copy of a rule and drops the later one", () => {
		let html =
			'<style data-rmx-style="base">.base{padding:1rem}</style>' +
			'<style data-rmx-style="wide">.wide{padding:3rem}</style>' +
			'<style data-rmx-style="base">.base{padding:1rem}</style>';

		expect(dropRepeatedRemixStyles(html)).toBe(
			'<style data-rmx-style="base">.base{padding:1rem}</style>' +
				'<style data-rmx-style="wide">.wide{padding:3rem}</style>',
		);
	});
});

describe("remixStyles", () => {
	test("ships each Remix rule once on the landing page", async () => {
		let body = await (await fetchApp("/")).text();
		let ids = [...body.matchAll(/\sdata-rmx-style="([^"]+)"/g)].map((match) => match[1]);

		expect(ids.length).toBeGreaterThan(0);
		expect(ids.filter((id, index) => ids.indexOf(id) !== index)).toEqual([]);
	});

	test("leaves a frame response with the style tags it rendered", async () => {
		let response = await fetchApp("/frames/search?q=dialog", {
			headers: { "X-Remix-Frame": "true" },
		});
		let body = await response.text();

		expect(body).toContain("data-rmx-style=");
	});
});
