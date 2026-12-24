/**
 * Proves the default theme's layout where readers meet it: the infobox above the text on a phone and
 * beside it on a desktop, contents within reach at both, and colors that stay readable in light and
 * dark for any accent.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { unwrap } from "@sdxc/result";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";

import type { ArticleScreen, ContentsEntry, ThemeSettings } from "../contracts.js";

import { wikiTranslate } from "../localization/define.js";
import { en } from "../localization/index.js";

import { renderScreen, stylesheet, theme } from "./index.js";

const PHONE: [number, number] = [320, 700];
const TABLET: [number, number] = [820, 1000];
const DESKTOP: [number, number] = [1440, 900];

const SECTIONS = ["Behavior", "Combat", "Drops", "History"];

let mounted: RenderResult | undefined;
let style: HTMLStyleElement;

beforeEach(() => {
	style = document.createElement("style");
	document.head.append(style);
});

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	style.remove();
	document.documentElement.style.colorScheme = "";
	document.body.replaceChildren();
});

/** A long article with a wide table, an unbroken word and an infobox. */
function screen(): ArticleScreen {
	return {
		name: "Dungeon Wiki",
		home: "/",
		language: "en",
		languages: [
			{ label: "English", href: "/skeleton", current: true, language: "en" },
			{ label: "Español", href: "/es/skeleton", current: false, language: "es" },
		],
		translate: wikiTranslate(en),
		template: "article",
		page: {
			slug: "skeleton",
			language: "en",
			title: "Skeleton",
			body: "",
			categories: [],
			aliases: [],
			spoiler: false,
		},
		article: {
			content: [
				<p>{"It guards the caves. ".repeat(20)}</p>,
				<p>{"Bone".repeat(60)}</p>,
				<table>
					<tbody>
						<tr>
							{Array.from({ length: 12 }, () => (
								<td>Value</td>
							))}
						</tr>
					</tbody>
				</table>,
				...SECTIONS.flatMap((name) => [
					<h2 id={name}>{name}</h2>,
					<p>{"It walks towards the reader. ".repeat(60)}</p>,
				]),
			],
			infobox: <div style={{ blockSize: "300px" }}>Facts</div>,
			see: null,
			contents: SECTIONS.map((name): ContentsEntry => ({ id: name, text: name, children: [] })),
			description: "",
		},
	};
}

/** Shows the article at a size. */
async function show(size: [number, number], settings: ThemeSettings = {}): Promise<void> {
	await page.viewport(...size);
	let look = theme({}, settings);
	style.textContent = stylesheet(look);
	let host = document.createElement("div");
	document.body.append(host);
	mounted = render(unwrap(renderScreen(screen(), look, {})), { container: host });
}

/** Finds one element of the page. */
function find(selector: string): HTMLElement {
	return document.querySelector(selector) as HTMLElement;
}

/** Where an element is on the screen. */
function box(selector: string): DOMRect {
	return find(selector).getBoundingClientRect();
}

/** The luminance of a computed color as the screen shows it. */
function luminance(color: string): number {
	let canvas = document.createElement("canvas");
	canvas.width = canvas.height = 1;
	let context = canvas.getContext("2d") as CanvasRenderingContext2D;
	context.fillStyle = color;
	context.fillRect(0, 0, 1, 1);
	let [red, green, blue] = Array.from(context.getImageData(0, 0, 1, 1).data, (value) => {
		let channel = value / 255;
		return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
	}) as [number, number, number];
	return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

/** The contrast between two custom properties of the theme. */
function contrast(text: string, surface: string): number {
	let probe = document.createElement("i");
	find(".wiki").append(probe);
	probe.style.color = `var(${text})`;
	probe.style.backgroundColor = `var(${surface})`;
	let computed = getComputedStyle(probe);
	let [light, dark] = [luminance(computed.color), luminance(computed.backgroundColor)].sort(
		(a, b) => b - a,
	) as [number, number];
	probe.remove();
	return (light + 0.05) / (dark + 0.05);
}

describe("on a phone", () => {
	beforeEach(() => show(PHONE));

	test("shows the infobox above the text and scrolls nothing sideways", () => {
		expect(box(".wiki-infobox").bottom).toBeLessThanOrEqual(box(".wiki-text").top);
		expect(box(".wiki-infobox").top).toBeGreaterThanOrEqual(box(".wiki-header").bottom);
		expect(document.documentElement.scrollWidth).toBe(PHONE[0]);
	});

	test("opens the contents from anywhere in the page, without a script", async () => {
		find("#History").scrollIntoView({ behavior: "instant" });
		let button = box(".wiki-contents-button");
		expect(button.bottom).toBeLessThanOrEqual(PHONE[1]);
		expect(button.height).toBeGreaterThanOrEqual(44);
		expect(getComputedStyle(find(".wiki-contents")).display).toBe("none");

		await userEvent.click(find(".wiki-contents-button"));

		let list = box(".wiki-contents");
		expect(find(".wiki-contents").matches(":popover-open")).toBe(true);
		expect(list.top).toBeGreaterThan(0);
		expect(list.bottom).toBeLessThanOrEqual(button.top);
	});

	test("opens the languages under their button", async () => {
		await userEvent.click(find(".wiki-language"));

		let menu = box(".wiki-languages");
		expect(menu.top).toBeGreaterThanOrEqual(box(".wiki-language").bottom);
		expect(menu.right).toBeLessThanOrEqual(PHONE[0]);
		expect(find(".wiki-languages [aria-current]").textContent).toBe("English");
	});
});

test("on a tablet, puts the infobox beside the text and keeps the contents button", async () => {
	await show(TABLET);

	expect(box(".wiki-infobox").left).toBeGreaterThan(box(".wiki-text").right);
	expect(box(".wiki-contents-button").height).toBeGreaterThan(0);
	expect(document.documentElement.scrollWidth).toBe(TABLET[0]);
});

describe("on a desktop", () => {
	beforeEach(() => show(DESKTOP));

	test("puts the contents, the text and the infobox side by side", () => {
		let text = box(".wiki-text");
		expect(box(".wiki-contents").right).toBeLessThan(text.left);
		expect(box(".wiki-infobox").left).toBeGreaterThan(text.right);
		expect(box(".wiki-infobox").top).toBe(text.top);
		expect(box(".wiki-title").left).toBe(text.left);
		expect(text.width).toBeLessThanOrEqual(42 * 16);
	});

	test("keeps the contents in view to the last section", () => {
		find("#History").scrollIntoView({ behavior: "instant" });

		expect(box(".wiki-contents").top).toBeGreaterThanOrEqual(0);
		expect(box(".wiki-contents").top).toBeLessThan(40);
		expect(getComputedStyle(find(".wiki-contents-button")).display).toBe("none");
	});
});

describe("colors", () => {
	for (let accent of ["#1d7a68", "#ffe600", "#0000ff", "#ff0044", "#ffffff", "#000000"]) {
		for (let scheme of ["light", "dark"]) {
			test(`are readable in ${scheme} with the accent ${accent}`, async () => {
				await show(DESKTOP, { accent });
				document.documentElement.style.colorScheme = scheme;

				for (let text of ["--wiki-ink", "--wiki-muted", "--wiki-link", "--wiki-missing"]) {
					for (let surface of ["--wiki-page", "--wiki-panel"]) {
						expect(contrast(text, surface), `${text} on ${surface}`).toBeGreaterThanOrEqual(4.5);
					}
				}
			});
		}
	}
});
