/**
 * Renders `Fence` with painted lines in a real browser, so the rows are proven to sit one
 * text line tall each with the newlines between them drawn as nothing, the marks to paint
 * their rows, and the numbers to stay out of the code's text.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { Fence } from "./fence.js";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

/** Mounts a fence drawing `lines` and returns its rows. */
function mount(lines: Fence.Line[]): HTMLElement[] {
	let host = document.createElement("div");
	host.style.lineHeight = "20px";
	host.style.fontSize = "16px";
	document.body.appendChild(host);
	mounted = render(<Fence tokens={[]} lines={lines} content="" language="ts" />, {
		container: host,
	});
	return [...host.querySelectorAll<HTMLElement>("code > span")];
}

describe("Fence lines", () => {
	test("draws each line as one row a text line tall", () => {
		let rows = mount([
			{ tokens: [{ type: "plain", value: "a" }], number: 1 },
			{ tokens: [{ type: "plain", value: "b" }], number: 2 },
			{ tokens: [{ type: "plain", value: "c" }], number: 3 },
		]);

		expect(rows).toHaveLength(3);
		for (let row of rows) expect(row.getBoundingClientRect().height).toBe(20);
		expect(rows[2]!.getBoundingClientRect().top - rows[0]!.getBoundingClientRect().top).toBe(40);
	});

	test("paints marked rows and leaves the rest clear", () => {
		let rows = mount([
			{ tokens: [{ type: "plain", value: "a" }], highlighted: true },
			{ tokens: [{ type: "plain", value: "b" }], diff: "added" },
			{ tokens: [{ type: "plain", value: "c" }], diff: "removed" },
			{ tokens: [{ type: "plain", value: "d" }] },
		]);

		let backgrounds = rows.map((row) => getComputedStyle(row).backgroundColor);
		expect(new Set(backgrounds.slice(0, 3)).size).toBe(3);
		expect(backgrounds[3]).toBe("rgba(0, 0, 0, 0)");
	});

	test("keeps the number out of the code's text and the newlines in it", () => {
		let rows = mount([
			{ tokens: [{ type: "plain", value: "a" }], number: 7 },
			{ tokens: [{ type: "plain", value: "b" }], number: 8 },
		]);

		expect(getComputedStyle(rows[0]!, "::before").content).toBe('"7"');
		expect(rows[0]!.parentElement!.textContent).toBe("a\nb");
	});
});
