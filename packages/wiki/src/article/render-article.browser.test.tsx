/**
 * Opens server-rendered articles in a real browser. Most run in a frame where scripts are turned off,
 * which is what proves that spoilers, tabs and collapsible sections need none; the reader's choice to
 * see every spoiler runs under a Content Security Policy that allows one nonce.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type {} from "@vitest/browser-playwright";

import { renderToString } from "@remix-run/component/server";
import { unwrap } from "@sdxc/result";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { page } from "vitest/browser";

import { WIKI_SCRIPT_HASH, WikiScript } from "../script/wiki-script.js";

import { renderArticle } from "./render-article.js";
import { SPOILER_STORAGE_KEY, SpoilerToggle } from "./spoiler-setting.js";
import { stubPage, stubWiki } from "./stub.js";

import "@sdxc/ui/reset.css";
import "@sdxc/u/theme.css";
import "@sdxc/ui/theme.css";

/** The nonce the policy of a page with scripts allows. */
const NONCE = "abc123";

/** A page with a spoiler in a sentence, one among blocks, and one the infobox hides. */
const SPOILERS = [
	"The king is <spoiler>your **father**</spoiler>.",
	'<spoiler title="Ending">\n\nThe castle falls.\n\n</spoiler>',
	'<infobox groups={[{ rows: [{ label: "Fate", value: "Dies", spoiler: true }] }]} />',
].join("\n\n");

beforeEach(async () => {
	localStorage.clear();
	await page.viewport(900, 700);
});

afterEach(() => {
	localStorage.clear();
	document.body.replaceChildren();
});

/** Loads a page's HTML in a frame, with its scripts off unless a test asks for them. */
async function open(body: string, options: { scripts?: "nonce" | "hash" } = {}): Promise<Document> {
	let { context } = stubWiki();
	let article = unwrap(await renderArticle(stubPage(body), context));
	let html = await renderToString(
		<html lang="en">
			<head>
				{options.scripts ? (
					<meta
						http-equiv="Content-Security-Policy"
						content={`script-src '${options.scripts === "hash" ? WIKI_SCRIPT_HASH : `nonce-${NONCE}`}'`}
					/>
				) : null}
				{options.scripts ? (
					<WikiScript nonce={options.scripts === "nonce" ? NONCE : undefined} />
				) : null}
			</head>
			<body>
				<SpoilerToggle translate={context.translate} />
				<main>{article.content}</main>
			</body>
		</html>,
	);
	let styles = Array.from(document.querySelectorAll("style"), (style) => style.outerHTML).join("");

	let frame = document.createElement("iframe");
	frame.setAttribute(
		"sandbox",
		options.scripts ? "allow-same-origin allow-scripts" : "allow-same-origin",
	);
	frame.style.cssText = "inline-size: 100%; block-size: 600px; border: 0";
	frame.srcdoc = `<!doctype html>${html.replace("</head>", () => `${styles}</head>`)}`;
	let loaded = new Promise((resolve) => frame.addEventListener("load", resolve, { once: true }));
	document.body.append(frame);
	await loaded;
	return frame.contentDocument!;
}

/** The first element a selector matches, which the test needs to exist. */
function get(root: ParentNode, selector: string): HTMLElement {
	let found = root.querySelector<HTMLElement>(selector);
	if (!found) throw new Error(`Nothing matches ${selector}`);
	return found;
}

/** The `<details>` whose title holds a text. */
function section(root: Document, title: string): HTMLDetailsElement {
	let found = Array.from(root.querySelectorAll("details")).find((details) =>
		details.querySelector("summary")?.textContent?.includes(title),
	);
	if (!found) throw new Error(`No section is titled ${title}`);
	return found;
}

/** Whether a reader sees the element holding exactly a text. */
function sees(root: Document, text: string): boolean {
	let found = Array.from(root.querySelectorAll<HTMLElement>("main *")).find(
		(element) => element.localName !== "style" && element.textContent?.trim() === text,
	);
	if (!found) throw new Error(`The page has no ${text}`);
	return found.checkVisibility({ visibilityProperty: true, contentVisibilityAuto: true });
}

/** Whether every spoiler of a page is open. */
function opened(root: Document): boolean[] {
	return Array.from(root.querySelectorAll<HTMLElement>("[data-wiki-spoiler]"), (element) =>
		element.localName === "input"
			? (element as HTMLInputElement).checked
			: (element as HTMLDetailsElement).open,
	);
}

describe("spoilers without script", () => {
	test("a spoiler in a sentence covers its text until pressed, and again after", async () => {
		let root = await open(SPOILERS);
		let label = get(root, "p label");
		let style = getComputedStyle(label);

		expect(sees(root, "father")).toBe(false);
		expect(style.backgroundColor).toBe(style.color);

		label.click();
		await expect.poll(() => sees(root, "father")).toBe(true);
		expect(style.backgroundColor).not.toBe(style.color);

		label.click();
		await expect.poll(() => sees(root, "father")).toBe(false);
	});

	test("a cover keeps the text's room, so revealing it moves nothing", async () => {
		let root = await open(SPOILERS);
		let label = get(root, "p label");
		let before = label.getBoundingClientRect();
		label.click();
		expect(label.getBoundingClientRect()).toEqual(before);
	});

	test("the checkbox of a spoiler takes focus and shows it", async () => {
		let root = await open(SPOILERS);
		let input = get(root, "p label input");
		input.focus({ focusVisible: true } as FocusOptions);
		expect(root.activeElement).toBe(input);
		expect(getComputedStyle(get(root, "p label")).outlineStyle).toBe("solid");
	});

	test("a spoiler among blocks opens from its title", async () => {
		let root = await open(SPOILERS);
		expect(sees(root, "The castle falls.")).toBe(false);
		get(section(root, "Ending"), "summary").click();
		await expect.poll(() => sees(root, "The castle falls.")).toBe(true);
	});

	test("offers no button that would do nothing", async () => {
		let root = await open(SPOILERS);
		expect(get(root, "[data-wiki-spoiler-toggle]").checkVisibility()).toBe(false);
	});
});

describe("showing every spoiler", () => {
	test("the button shows them all, remembers it, and hides them again", async () => {
		let root = await open(SPOILERS, { scripts: "nonce" });
		let button = get(root, "[data-wiki-spoiler-toggle]");
		expect(button.checkVisibility()).toBe(true);
		expect(button.innerText.trim()).toBe("Show all spoilers");
		expect(opened(root)).toEqual([false, false, false]);

		button.click();
		expect(opened(root)).toEqual([true, true, true]);
		expect(button.innerText.trim()).toBe("Hide all spoilers");
		expect(localStorage.getItem(SPOILER_STORAGE_KEY)).toBe("shown");

		button.click();
		expect(opened(root)).toEqual([false, false, false]);
		expect(localStorage.getItem(SPOILER_STORAGE_KEY)).toBeNull();
	});

	test("a page loaded after the choice arrives open", async () => {
		localStorage.setItem(SPOILER_STORAGE_KEY, "shown");
		let root = await open(SPOILERS, { scripts: "nonce" });
		expect(opened(root)).toEqual([true, true, true]);
		expect(sees(root, "father")).toBe(true);
	});

	test("a policy may allow the script by its hash, which a cached page needs", async () => {
		localStorage.setItem(SPOILER_STORAGE_KEY, "shown");
		let root = await open(SPOILERS, { scripts: "hash" });
		expect(opened(root)).toEqual([true, true, true]);
	});

	test("content added to a page later follows the choice", async () => {
		localStorage.setItem(SPOILER_STORAGE_KEY, "shown");
		let root = await open(SPOILERS, { scripts: "nonce" });
		let added = root.createElement("div");
		added.innerHTML = "<details data-wiki-spoiler><summary>More</summary>x</details>";
		root.body.append(added);
		await expect.poll(() => opened(root)).toEqual([true, true, true, true]);
	});

	test("a page already open follows a choice made in another tab", async () => {
		let root = await open(SPOILERS, { scripts: "nonce" });
		localStorage.setItem(SPOILER_STORAGE_KEY, "shown");
		await expect.poll(() => opened(root)).toEqual([true, true, true]);
	});
});

describe("tabs without script", () => {
	let body = [
		"<tabs>",
		'<tab title="Easy">\n\nTen health\n\n</tab>',
		'<tab title="Normal">\n\nTwenty health\n\n</tab>',
		'<tab title="Hard">\n\nForty health\n\n</tab>',
		"</tabs>",
	].join("\n");

	test("shows the first, then only the one pressed", async () => {
		let root = await open(body);
		let shown = () =>
			["Ten health", "Twenty health", "Forty health"].filter((text) => sees(root, text));
		await expect.poll(shown).toEqual(["Ten health"]);

		get(section(root, "Hard"), "summary").click();
		await expect.poll(shown).toEqual(["Forty health"]);

		get(section(root, "Easy"), "summary").click();
		await expect.poll(shown).toEqual(["Ten health"]);
	});

	test("keeps the titles in one row and the content below them all", async () => {
		let root = await open(body);
		let tops = () =>
			Array.from(root.querySelectorAll("[data-wiki-tabs] summary"), (summary) =>
				Math.round(summary.getBoundingClientRect().top),
			);
		let row = tops();
		expect(new Set(row).size).toBe(1);

		for (let title of ["Normal", "Hard"]) {
			let tab = section(root, title);
			get(tab, "summary").click();
			expect(tops()).toEqual(row);
			let titles = get(tab, "summary").getBoundingClientRect();
			let content = get(tab, "summary + div").getBoundingClientRect();
			let set = get(root, "[data-wiki-tabs]").getBoundingClientRect();
			expect(content.top).toBeGreaterThanOrEqual(titles.bottom - 1);
			expect(content.width).toBeCloseTo(set.width, 0);
		}
	});

	test("two sets on a page open on their own", async () => {
		let root = await open(`${body}\n\n${body.replaceAll("health", "gold")}`);
		get(section(root, "Hard"), "summary").click();
		await expect.poll(() => sees(root, "Forty health")).toBe(true);
		expect(sees(root, "Ten gold")).toBe(true);
	});
});

describe("collapsible sections without script", () => {
	test("starts closed and opens from its title", async () => {
		let root = await open('<collapsible title="Drops">\n\nA rusty key\n\n</collapsible>');
		expect(sees(root, "A rusty key")).toBe(false);
		get(section(root, "Drops"), "summary").click();
		await expect.poll(() => sees(root, "A rusty key")).toBe(true);
	});

	test("an infobox group that starts closed opens from its title", async () => {
		let root = await open(
			'<infobox groups={[{ title: "Stats", collapsed: true, rows: [{ label: "Health", value: "Ninety" }] }]} />',
		);
		expect(sees(root, "Ninety")).toBe(false);
		get(section(root, "Stats"), "summary").click();
		await expect.poll(() => sees(root, "Ninety")).toBe(true);
	});
});

describe("on a phone", () => {
	test("nothing is wider than the screen", async () => {
		await page.viewport(375, 700);
		let root = await open(
			[
				SPOILERS,
				'<tabs>\n<tab title="A long title for a tab">\n\nx\n\n</tab>\n<tab title="Another long title">\n\ny\n\n</tab>\n</tabs>',
				"<gallery>\n\n![One](/a.png) ![Two](/b.png) ![Three](/c.png)\n\n</gallery>",
			].join("\n\n"),
		);
		expect(root.documentElement.scrollWidth).toBeLessThanOrEqual(root.documentElement.clientWidth);
	});
});
