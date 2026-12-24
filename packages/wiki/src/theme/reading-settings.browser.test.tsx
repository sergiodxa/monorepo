/**
 * The colors and the width a reader chooses, in documents of their own: that a choice shows before the page
 * is painted, wins over the app's styles, reaches other tabs, and offers nothing where no script runs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { renderToString } from "@remix-run/component/server";
import { unwrap } from "@sdxc/result";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";

import type { ArticleScreen } from "../contracts.js";

import { stubPage } from "../article/stub.js";
import { wikiTranslate } from "../localization/define.js";
import { en } from "../localization/index.js";
import { WIKI_SCRIPT_HASH, WikiScript } from "../script/wiki-script.js";

import type { ThemeFactory } from "./theme.js";

import { banner } from "./banner.js";
import { bestiary } from "./bestiary.js";
import { classic } from "./classic.js";
import { COLORS_STORAGE_KEY, WIDTH_STORAGE_KEY } from "./reading-settings.js";

import { renderScreen, stylesheet } from "./index.js";

beforeEach(async () => {
	localStorage.clear();
	await page.viewport(1700, 900);
});

afterEach(() => {
	localStorage.clear();
	document.body.replaceChildren();
});

/** An article wide enough for its measure to show. */
function screen(): ArticleScreen {
	return {
		name: "Dungeon Wiki",
		home: "/",
		menu: [],
		language: "en",
		languages: [],
		tools: { search: "/-/search", index: "/-/index", random: "/-/random" },
		license: null,
		translate: wikiTranslate(en),
		template: "article",
		page: stubPage(""),
		article: {
			content: <p>{"It guards the caves. ".repeat(60)}</p>,
			infobox: <div>Facts</div>,
			see: null,
			facts: [],
			contents: [],
			navBoxes: null,
			description: "",
		},
		siblings: null,
		categories: [],
		linksHere: "/-/links/skeleton",
	};
}

/** What a test changes of the document. */
interface Options {
	look?: ThemeFactory;
	/** The app's own styles, after the wiki's. */
	styles?: string;
	/** The class of the root. */
	root?: string;
	scripts?: boolean;
}

/** Loads the article in a frame as wide as the window, under a policy that lists only the script's hash. */
async function open(options: Options = {}): Promise<Document> {
	let { look = classic, root = "", scripts = true, styles = "" } = options;
	let theme = look();
	let html = await renderToString(
		<html lang="en" class={root}>
			<head>
				<meta
					http-equiv="Content-Security-Policy"
					content={`script-src '${scripts ? WIKI_SCRIPT_HASH : "none"}'`}
				/>
				<WikiScript />
			</head>
			<body>{unwrap(renderScreen(screen(), theme, {}))}</body>
		</html>,
	);
	let head = `<style>${stylesheet(theme)}</style><style>${styles}</style>`;

	let frame = document.createElement("iframe");
	frame.style.cssText = "display: block; inline-size: 1640px; block-size: 860px; border: 0";
	frame.srcdoc = `<!doctype html>${html.replace("<head>", () => `<head>${head}`)}`;
	let loaded = new Promise((resolve) => frame.addEventListener("load", resolve, { once: true }));
	document.body.append(frame);
	await loaded;
	return frame.contentDocument!;
}

/** The first element a selector matches, which the test needs to exist. */
function get(root: Document, selector: string): HTMLElement {
	let found = root.querySelector<HTMLElement>(selector);
	if (!found) throw new Error(`Nothing matches ${selector}`);
	return found;
}

/** The option of each group in use, as the popover shows it. */
function chosen(root: Document): string[] {
	return Array.from(root.querySelectorAll<HTMLInputElement>("input:checked"), ({ value }) => value);
}

/** The color behind the page. */
function background(root: Document): string {
	return getComputedStyle(get(root, ".wiki-sheet")).backgroundColor;
}

const WHITE = "rgb(255, 255, 255)";
const DARK = "rgb(22, 24, 28)";

test("offers no settings without script", async () => {
	let root = await open({ scripts: false });
	expect(get(root, ".wiki-reading").checkVisibility()).toBe(false);
	expect(get(root, "#wiki-reading-settings").checkVisibility()).toBe(false);
});

describe("choosing", () => {
	test("changes the colors at once and remembers them", async () => {
		let root = await open();
		get(root, ".wiki-reading").click();
		expect(chosen(root)).toEqual(["system", "standard"]);

		get(root, 'input[value="dark"]').click();
		expect(background(root)).toBe(DARK);
		expect(localStorage.getItem(COLORS_STORAGE_KEY)).toBe("dark");

		get(root, 'input[value="light"]').click();
		expect(background(root)).toBe(WHITE);
		expect(chosen(root)).toEqual(["light", "standard"]);
	});

	test("works from the keyboard, with the focus in sight", async () => {
		let root = await open();
		let button = get(root, ".wiki-reading");
		button.focus();
		await userEvent.keyboard("{Enter}");
		await userEvent.keyboard("{Tab}");
		expect(root.activeElement?.getAttribute("value")).toBe("system");

		await userEvent.keyboard("{ArrowDown}{ArrowDown}");
		expect(root.activeElement?.getAttribute("value")).toBe("dark");
		expect(background(root)).toBe(DARK);
		expect(getComputedStyle(root.activeElement!.closest("label")!).outlineStyle).toBe("solid");

		await userEvent.keyboard("{Escape}");
		expect(get(root, "#wiki-reading-settings").matches(":popover-open")).toBe(false);
	});

	test.each(Object.entries({ classic, banner, bestiary }))(
		"makes the text of the %s look wider",
		async (_name, look) => {
			let root = await open({ look });
			let width = () => get(root, ".wiki-content").getBoundingClientRect().width;
			let standard = width();
			get(root, ".wiki-reading").click();
			let wide = get(root, 'input[value="wide"]');
			expect(wide.closest("fieldset")!.checkVisibility()).toBe(true);

			wide.click();
			expect(width()).toBeGreaterThan(standard + 100);
			expect(root.documentElement.scrollWidth).toBe(root.documentElement.clientWidth);
		},
	);
});

describe("a choice made before", () => {
	test("is on the root before the body exists", async () => {
		localStorage.setItem(COLORS_STORAGE_KEY, "dark");
		localStorage.setItem(WIDTH_STORAGE_KEY, "wide");
		let root = await open();
		expect(root.documentElement.dataset.wikiColors).toBe("dark");
		expect(root.documentElement.dataset.wikiWidth).toBe("wide");
		expect(root.querySelector("head script")).not.toBeNull();
		expect(background(root)).toBe(DARK);

		get(root, ".wiki-reading").click();
		expect(chosen(root)).toEqual(["dark", "wide"]);
	});

	test("is ignored when it is none of the options", async () => {
		localStorage.setItem(COLORS_STORAGE_KEY, "sepia");
		let root = await open();
		get(root, ".wiki-reading").click();
		expect(chosen(root)).toEqual(["system", "standard"]);
	});

	test("in another tab reaches this one", async () => {
		let root = await open();
		localStorage.setItem(COLORS_STORAGE_KEY, "dark");
		await expect.poll(() => background(root)).toBe(DARK);
		localStorage.clear();
		await expect.poll(() => root.documentElement.dataset.wikiColors).toBe("");
	});
});

describe("a page with colors of its own", () => {
	test("keeps them until the reader chooses, whose choice wins", async () => {
		let root = await open({ styles: "html, body { color-scheme: dark }" });
		expect(background(root)).toBe(DARK);
		get(root, ".wiki-reading").click();
		expect(chosen(root)).toEqual(["dark", "standard"]);

		get(root, 'input[value="light"]').click();
		expect(background(root)).toBe(WHITE);
	});

	test("changes the class the components of @sdxc/ui follow", async () => {
		let root = await open({ root: "system app" });
		get(root, ".wiki-reading").click();
		get(root, 'input[value="dark"]').click();
		expect(root.documentElement.className).toBe("app dark");
		get(root, 'input[value="light"]').click();
		expect(root.documentElement.className).toBe("app");
		get(root, 'input[value="system"]').click();
		expect(root.documentElement.className).toBe("app system");
	});

	test("without that class gains none, since its colors follow the scheme", async () => {
		let root = await open();
		get(root, ".wiki-reading").click();
		get(root, 'input[value="dark"]').click();
		expect(root.documentElement.className).toBe("");
	});
});
