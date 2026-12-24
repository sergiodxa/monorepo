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

import type {
	ArticleScreen,
	ContentsEntry,
	ListScreen,
	NotFoundScreen,
	ThemeSettings,
} from "../contracts.js";

import { wikiTranslate } from "../localization/define.js";
import { en } from "../localization/index.js";

import type { ThemeFactory } from "./theme.js";

import { banner } from "./banner.js";
import { bestiary } from "./bestiary.js";
import { classic } from "./classic.js";

import { renderScreen, stylesheet } from "./index.js";

const LOOKS = { classic, banner, bestiary };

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
		menu: ["Caves", "Forest", "Ruins", "Forge", "Underworld"].map((label) => ({
			label,
			href: `/${label}`,
			current: false,
		})),
		language: "en",
		languages: [
			{ label: "English", href: "/skeleton", current: true, language: "en" },
			{ label: "Español", href: "/es/skeleton", current: false, language: "es" },
		],
		tools: { search: "/-/search", index: "/-/index", random: "/-/random" },
		license: null,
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
			navBoxes: null,
			facts: [{ id: "life", label: "Life", value: "3" }],
			contents: SECTIONS.map((name): ContentsEntry => ({ id: name, text: name, children: [] })),
			description: "",
		},
		categories: [],
		linksHere: "/-/links/skeleton",
		siblings: {
			title: "Caves",
			href: "/Caves",
			items: Array.from({ length: 9 }, (_, index) => ({
				label: `Creature ${index}`,
				href: `/${index}`,
				current: index === 3,
				icon: null,
				language: "en",
			})),
		},
	};
}

/** Shows the article at a size. */
async function show(
	size: [number, number],
	settings: ThemeSettings = {},
	look: ThemeFactory = classic,
): Promise<void> {
	await page.viewport(...size);
	let theme = look(settings);
	style.textContent = stylesheet(theme);
	let host = document.createElement("div");
	document.body.append(host);
	mounted = render(unwrap(renderScreen(screen(), theme, {})), { container: host });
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

/** Every page of a wiki with long names and enough of them for several columns. */
function index(): ListScreen {
	let { page: _page, siblings: _siblings, linksHere: _linksHere, ...frame } = screen();
	return {
		...frame,
		template: "index",
		title: "All pages",
		article: null,
		articleLanguage: null,
		query: null,
		subject: null,
		groups: Array.from("ABCDEFGH", (title) => ({
			title,
			entries: [1, 2, 3].map((number) => ({
				label: `${title} ${number === 3 ? "guardian".repeat(8) : "guardian of the frozen underworld"}`,
				href: "/x",
				icon: null,
				language: "en",
				excerpt: null,
			})),
		})),
		categories: ["Enemies", "Bone".repeat(20)].map((label) => ({ label, href: "/x", count: 3 })),
		next: "/more",
	};
}

/** Shows the index at a size. */
async function showIndex(size: [number, number], look: ThemeFactory): Promise<void> {
	await page.viewport(...size);
	let theme = look();
	style.textContent = stylesheet(theme);
	let host = document.createElement("div");
	document.body.append(host);
	mounted = render(unwrap(renderScreen(index(), theme, {})), { container: host });
}

describe.each(Object.entries(LOOKS))("the list of pages in the %s look", (_, look) => {
	test("uses one column on a phone and several on a desktop, with no sideways scroll", async () => {
		let columns = () =>
			new Set(
				Array.from(document.querySelectorAll(".wiki-letter"), (each) =>
					Math.round(each.getBoundingClientRect().left),
				),
			).size;

		await showIndex(PHONE, look);
		expect(columns()).toBe(1);
		expect(document.documentElement.scrollWidth).toBe(PHONE[0]);
		for (let target of document.querySelectorAll(
			".wiki-entry, .wiki-tally a, .wiki-letters a, .wiki-more, .wiki-find-button, .wiki-body button",
		)) {
			expect(target.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
		}
		mounted?.cleanup();
		document.body.replaceChildren();

		await showIndex(DESKTOP, look);
		expect(columns()).toBeGreaterThan(1);
		expect(document.documentElement.scrollWidth).toBe(DESKTOP[0]);
	});

	test("keeps the search behind one button on a phone and in the bar on a desktop", async () => {
		await showIndex(PHONE, look);
		let field = find(".wiki-find input");
		expect(field.checkVisibility()).toBe(false);

		await userEvent.click(find(".wiki-find-button"));
		expect(field.checkVisibility()).toBe(true);
		expect(find('.wiki-find a[href="/-/index"]').checkVisibility()).toBe(true);
		let panel = box(".wiki-find");
		expect(panel.left).toBeGreaterThanOrEqual(0);
		expect(panel.right).toBeLessThanOrEqual(PHONE[0]);

		await userEvent.keyboard("{Escape}");
		expect(field.checkVisibility()).toBe(false);

		await page.viewport(...DESKTOP);
		expect(field.checkVisibility()).toBe(true);
		expect(find(".wiki-find-button").checkVisibility()).toBe(false);
		expect(find(".wiki-menu .wiki-browse").checkVisibility()).toBe(true);
	});
});

describe("an address with no page", () => {
	test.each(Object.entries(LOOKS))(
		"leaves room over its button in the %s look",
		async (_, look) => {
			await page.viewport(...PHONE);
			let theme = look();
			style.textContent = stylesheet(theme);
			let host = document.createElement("div");
			document.body.append(host);
			let missing: NotFoundScreen = { ...screen(), template: "not-found", available: [] };
			mounted = render(unwrap(renderScreen(missing, theme, {})), { container: host });

			let text = box(".wiki-missing p");
			expect(box(".wiki-action").top - text.bottom).toBeGreaterThanOrEqual(20);
		},
	);
});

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

	expect(box(".wiki-infobox").left).toBeGreaterThan(box(".wiki-content > p").left + 400);
	expect(box(".wiki-contents-button").height).toBeGreaterThan(0);
	expect(document.documentElement.scrollWidth).toBe(TABLET[0]);
});

describe("on a desktop", () => {
	beforeEach(() => show(DESKTOP));

	test("puts the contents beside the sheet and the infobox beside the text", () => {
		expect(box(".wiki-contents").right).toBeLessThan(box(".wiki-sheet").left);
		expect(box(".wiki-infobox").left).toBeGreaterThan(box(".wiki-content > p").left + 400);
		expect(box(".wiki-title").left).toBe(box(".wiki-content > p").left);
	});

	test("keeps the contents in view to the last section", () => {
		find("#History").scrollIntoView({ behavior: "instant" });

		expect(box(".wiki-contents").top).toBeGreaterThanOrEqual(0);
		expect(box(".wiki-contents").top).toBeLessThan(40);
		expect(getComputedStyle(find(".wiki-contents-button")).display).toBe("none");
	});
});

describe.each(Object.entries(LOOKS))("the %s look", (name, look) => {
	test("keeps a wide logo clear of the tools on a phone", async () => {
		let wide =
			"data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='336' height='112'/>";
		await show(PHONE, { logo: wide }, look);
		await (find(".wiki-logo") as HTMLImageElement).decode();

		let [logo, tools] = [box(".wiki-logo"), box(".wiki-tools")];
		expect(logo.width).toBeGreaterThan(100);
		expect(logo.right <= tools.left || logo.bottom <= tools.top).toBe(true);
		for (let tool of find(".wiki-tools").children) {
			let { left, right, width } = tool.getBoundingClientRect();
			if (width === 0) continue;
			expect(left >= logo.right || logo.bottom <= tools.top).toBe(true);
			expect(right).toBeLessThanOrEqual(PHONE[0]);
		}
	});

	test("shows the title first on a phone, and its menus as wide as the screen", async () => {
		await show(PHONE, {}, look);

		expect(box(".wiki-title").bottom).toBeLessThanOrEqual(box(".wiki-infobox").top);
		expect(box(".wiki-menu").width).toBeGreaterThan(260);
	});

	for (let size of [PHONE, TABLET, DESKTOP]) {
		test(`scrolls nothing sideways at ${size[0]} pixels`, async () => {
			await show(size, {}, look);

			expect(document.documentElement.scrollWidth).toBe(size[0]);
		});
	}

	test("gives every link and button of its menus a size to press on a phone", async () => {
		await show(PHONE, {}, look);

		for (let target of document.querySelectorAll(
			".wiki-menu li:not(.wiki-browse) a, .wiki-siblings li a, .wiki-bar button",
		)) {
			if (!target.checkVisibility()) continue;
			expect(target.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
		}
	});

	for (let accent of ["#1d7a68", "#ffe600", "#0000ff", "#ff0044", "#ffffff", "#000000"]) {
		for (let scheme of ["light", "dark"]) {
			test(`is readable in ${scheme} with the accent ${accent}`, async () => {
				await show(DESKTOP, { accent }, look);
				document.documentElement.style.colorScheme = scheme;

				let surfaces = ["--wiki-page", "--wiki-panel"];
				if (name === "bestiary") surfaces.push("--wiki-column", "--wiki-stage");
				for (let text of ["--wiki-ink", "--wiki-muted", "--wiki-link", "--wiki-missing"]) {
					for (let surface of surfaces) {
						expect(contrast(text, surface), `${text} on ${surface}`).toBeGreaterThanOrEqual(4.5);
					}
				}
				expect(contrast("--wiki-on-fill", "--wiki-fill")).toBeGreaterThanOrEqual(4.5);
			});
		}
	}
});
