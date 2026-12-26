/**
 * Uses the sortable table and the map in a real browser, under a Content Security Policy that allows the
 * wiki's script by its published hash: what a press sorts by, and that every marker can be reached and read.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type {} from "@vitest/browser-playwright";

import { renderToString } from "@remix-run/component/server";
import { unwrap } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";

import { WIKI_SCRIPT_HASH, WikiScript } from "../script/wiki-script.js";

import { renderArticle } from "./render-article.js";
import { listedWiki, stubPage } from "./stub.js";

import "@sdxc/ui/reset.css";
import "@sdxc/u/theme.css";
import "@sdxc/ui/theme.css";

/** A small picture, twice as wide as tall. */
const PICTURE = "/map.svg";

afterEach(() => document.body.replaceChildren());

/** Loads a page in a frame, with the wiki's script unless a test turns it off. */
async function open(body: string, language = "en", script = true): Promise<Document> {
	let { context } = listedWiki([
		stubPage("", { slug: "bat", title: "Bat" }),
		stubPage("", { slug: "ghost", title: "The ghost of the north tower" }),
	]);
	let article = unwrap(await renderArticle(stubPage(body, { language }), context));
	let html = await renderToString(
		<html lang={language}>
			<head>
				<meta http-equiv="Content-Security-Policy" content={`script-src '${WIKI_SCRIPT_HASH}'`} />
				{script ? <WikiScript /> : null}
			</head>
			<body>
				<main>{article.content}</main>
			</body>
		</html>,
	);
	let styles = Array.from(document.querySelectorAll("style"), (style) => style.outerHTML).join("");

	let frame = document.createElement("iframe");
	frame.style.cssText = "inline-size: 100%; block-size: 600px; border: 0";
	frame.srcdoc = `<!doctype html>${html.replace("</head>", () => `${styles}</head>`)}`;
	let loaded = new Promise((resolve) => frame.addEventListener("load", resolve, { once: true }));
	document.body.append(frame);
	await loaded;
	return frame.contentDocument!;
}

/** A sortable table of one column, beside the order its rows were written in. */
function column(values: string[]): string {
	let rows = values.map((value, index) => `| ${value} | ${index} |`);
	return ["<sortable>", "", "| Value | Row |", "| - | - |", ...rows, "", "</sortable>"].join("\n");
}

/** The first column, from top to bottom. */
function order(root: Document): string[] {
	return Array.from(root.querySelectorAll("tbody tr"), (row) =>
		(row.querySelector("td, th") as HTMLElement).innerText.trim(),
	);
}

/** Presses the button of a heading. */
function press(root: Document, index = 0): void {
	root.querySelectorAll<HTMLButtonElement>("thead button")[index]!.click();
}

describe("sortable", () => {
	test("sorts one way and then the other, telling which", async () => {
		let root = await open(column(["Bat", "ant", "Cat"]));
		let [first, second] = Array.from(root.querySelectorAll("thead th"));
		expect(first!.querySelector("button")!.title).toBe("Sort by Value");
		expect(first!.hasAttribute("aria-sort")).toBe(false);

		press(root);
		expect(order(root)).toEqual(["ant", "Bat", "Cat"]);
		expect(first!.getAttribute("aria-sort")).toBe("ascending");

		press(root);
		expect(order(root)).toEqual(["Cat", "Bat", "ant"]);
		expect(first!.getAttribute("aria-sort")).toBe("descending");

		press(root, 1);
		expect(order(root)).toEqual(["Bat", "ant", "Cat"]);
		expect(first!.hasAttribute("aria-sort")).toBe(false);
		expect(second!.getAttribute("aria-sort")).toBe("ascending");
	});

	test.each([
		["en", ["3,389.5", "15", "-2", "200"], ["-2", "15", "200", "3,389.5"]],
		["es", ["12.389,5", "15,25", "200"], ["15,25", "200", "12.389,5"]],
		["de", ["1.200", "15,5", "200"], ["15,5", "200", "1.200"]],
		["fr", ["12 389,5", "15,5", "200"], ["15,5", "200", "12 389,5"]],
		["en", ["15%", "7.5%", "100%"], ["7.5%", "15%", "100%"]],
		["en", ["20 kg", "3 kg", "100 kg"], ["3 kg", "20 kg", "100 kg"]],
		["en", ["Level 10", "Level 9", "Level 1"], ["Level 1", "Level 9", "Level 10"]],
		["sv", ["ö", "z", "a"], ["a", "z", "ö"]],
		["de", ["ö", "z", "a"], ["a", "ö", "z"]],
	])("in %s sorts %j", async (language, written, sorted) => {
		let root = await open(column(written), language);
		press(root);
		expect(order(root)).toEqual(sorted);
	});

	test("keeps empty cells and covered spoilers last, both ways", async () => {
		let root = await open(column(["", "<spoiler>1</spoiler>", "5", "3"]));
		press(root);
		expect(order(root).slice(0, 2)).toEqual(["3", "5"]);
		press(root);
		expect(order(root).slice(0, 2)).toEqual(["5", "3"]);
	});

	test("keeps equal rows in the order they were written", async () => {
		let root = await open(column(["same", "same", "first"]));
		press(root);
		let rows = Array.from(root.querySelectorAll("tbody tr"), (row) => row.lastElementChild);
		expect(rows.map((cell) => cell!.textContent)).toEqual(["2", "0", "1"]);
	});

	test("without script is a table with no buttons", async () => {
		let root = await open(column(["b", "a"]), "en", false);
		expect(order(root)).toEqual(["b", "a"]);
		expect(root.querySelector("table button")).toBeNull();
	});
});

describe("map", () => {
	let MAP = [
		`<map src="${PICTURE}" alt="The caves" markers={[`,
		'{ page: "Bat", x: 0, y: 0 },',
		'{ page: "The ghost of the north tower", x: 100, y: 100 }]} />',
	].join(" ");

	test.each([360, 1280])("keeps the name of every marker in view at %i wide", async (width) => {
		await page.viewport(width, 700);
		let root = await open(MAP);
		root.body.style.padding = "24px";
		let image = root.querySelector("img")!;
		image.style.blockSize = "200px";

		for (let marker of root.querySelectorAll<HTMLElement>("[data-wiki-marker]")) {
			let name = marker.querySelector<HTMLElement>("[data-name]")!;
			await page.elementLocator(document.body).unhover();
			marker.blur();
			expect(name.checkVisibility()).toBe(false);
			root.defaultView!.focus();
			await userEvent.keyboard("{Tab}");
			marker.focus({ focusVisible: true } as FocusOptions);
			expect(name.checkVisibility()).toBe(true);
			let box = name.getBoundingClientRect();
			expect(box.left).toBeGreaterThanOrEqual(0);
			expect(box.right).toBeLessThanOrEqual(root.documentElement.clientWidth);
		}
		expect(root.documentElement.scrollWidth).toBe(root.documentElement.clientWidth);
	});

	test("places a marker by percent and gives the keyboard each page once", async () => {
		let root = await open(MAP);
		let image = root.querySelector("img")!;
		image.style.blockSize = "200px";
		let last = root.querySelectorAll("[data-wiki-marker]")[1]!.getBoundingClientRect();
		let picture = image.getBoundingClientRect();
		expect(last.left + last.width / 2).toBeCloseTo(picture.right, 0);
		expect(last.top + last.height / 2).toBeCloseTo(picture.bottom, 0);

		let stops = Array.from(root.querySelectorAll("a")).filter((link) => link.tabIndex >= 0);
		expect(stops.map((link) => link.ariaLabel)).toEqual(["Bat", "The ghost of the north tower"]);
	});
});
