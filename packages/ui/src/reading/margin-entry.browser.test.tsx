/**
 * Renders `MarginEntry` in a real browser: the margin sits beside the body on a wide entry and
 * above it on a narrow one, the date is a `<time>` written in the entry's locale in UTC, and
 * the entry is ruled underneath.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "@remix-run/component";
import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { MarginEntry } from "./margin-entry.js";

import "../reset.css";
import "@sdxc/u/theme.css";
import "../theme.css";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

/** Mounts `node` `width` pixels wide and returns the entry. */
function mount(node: RemixNode, width: number): HTMLElement {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	document.body.appendChild(host);
	mounted = render(node, { container: host });
	return host.querySelector<HTMLElement>("article")!;
}

/** An overheard line dated the 2nd of November. */
function entry(locale?: string) {
	return (
		<MarginEntry locale={locale}>
			<MarginEntry.Margin>
				<MarginEntry.Label>Overheard</MarginEntry.Label>
				<MarginEntry.Date date="2026-11-02" />
			</MarginEntry.Margin>
			<MarginEntry.Body>
				<p>The ferry waits for nobody but the tide.</p>
			</MarginEntry.Body>
		</MarginEntry>
	);
}

/** The margin's and the body's boxes. */
function boxes(article: HTMLElement) {
	return {
		margin: article.querySelector("[data-slot=margin-entry-margin]")!.getBoundingClientRect(),
		body: article.querySelector("[data-slot=margin-entry-body]")!.getBoundingClientRect(),
	};
}

describe("MarginEntry", () => {
	test("sets the margin beside the body on a wide entry", () => {
		let { body, margin } = boxes(mount(entry(), 640));
		expect(margin.width).toBe(136);
		expect(body.left - margin.right).toBe(32);
		expect(Math.round(body.top)).toBe(Math.round(margin.top));
	});

	test("stacks the margin above the body on a narrow entry", () => {
		let { body, margin } = boxes(mount(entry(), 320));
		expect(body.top).toBeGreaterThan(margin.bottom);
		expect(Math.round(body.left)).toBe(Math.round(margin.left));
	});

	test("writes the date in the entry's locale as a calendar day", () => {
		let time = mount(entry("en-GB"), 640).querySelector("time")!;
		expect(time.getAttribute("datetime")).toBe("2026-11-02");
		expect(time.textContent).toBe("2 Nov 2026");
		let us = mount(entry(), 640).querySelector("time")!;
		expect(us.textContent).toBe("Nov 2, 2026");
	});

	test("rules the entry underneath and sets the label in small capitals", () => {
		let article = mount(entry(), 640);
		article.style.setProperty("--ui-margin-entry-rule-color", "rgb(1, 2, 3)");
		expect(getComputedStyle(article).borderBottomStyle).toBe("solid");
		expect(getComputedStyle(article).borderBottomColor).toBe("rgb(1, 2, 3)");
		let label = article.querySelector("[data-slot=margin-entry-label]")!;
		expect(getComputedStyle(label).fontVariantCaps).toBe("all-small-caps");
	});
});
