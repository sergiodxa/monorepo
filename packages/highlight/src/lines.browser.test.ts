/**
 * Lays out a block painted line by line with the stylesheet in a real browser, so the
 * rows are proven to sit one text line tall each, with the newlines between them drawn
 * as nothing, and the marks are proven to paint their rows.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Markdown } from "@sdxc/markdown";
import { toHTML } from "@sdxc/markdown/html";
import { afterEach, beforeAll, describe, expect, test } from "vitest";

import { highlight } from "./markdown.js";

beforeAll(async () => {
	let link = document.createElement("link");
	link.rel = "stylesheet";
	link.href = new URL("../styles.css", import.meta.url).href;
	let loaded = new Promise((resolve) => link.addEventListener("load", resolve, { once: true }));
	document.head.appendChild(link);
	await loaded;
});

/** Hosts mounted by a test, removed after it. */
let hosts: HTMLElement[] = [];

afterEach(() => {
	for (let host of hosts) host.remove();
	hosts = [];
});

/**
 * @param source - A markdown document holding one fence
 * @returns The rows `toHTML` drew for it, mounted with the stylesheet
 */
function mount(source: string): HTMLElement[] {
	let parsed = Markdown.parse(source);
	if (parsed.status === "failure") throw parsed.error;
	let painted = Markdown.walk(parsed.data.document, highlight);
	if (painted.status === "failure") throw painted.error;
	let host = document.createElement("div");
	host.style.colorScheme = "light";
	host.style.lineHeight = "20px";
	host.innerHTML = toHTML(painted.data);
	document.body.appendChild(host);
	hosts.push(host);
	return [...host.querySelectorAll<HTMLElement>(".md-code-line")];
}

describe("painted lines", () => {
	test("draws each line as one row a text line tall", () => {
		let rows = mount('```ts {% numbers highlight="2" %}\nlet a = 1;\nlet b = 2;\nlet c = 3;\n```');

		expect(rows).toHaveLength(3);
		for (let row of rows) expect(row.getBoundingClientRect().height).toBe(20);
		expect(rows[1]!.getBoundingClientRect().top - rows[0]!.getBoundingClientRect().top).toBe(20);
	});

	test("paints marked rows and leaves the rest clear", () => {
		let rows = mount('```ts {% highlight="1" diff %}\n+let a = 1;\n-let b = 2;\nlet c;\n```');

		let backgrounds = rows.map((row) => getComputedStyle(row).backgroundColor);
		expect(new Set(backgrounds).size).toBe(3);
		expect(backgrounds[2]).toBe("rgba(0, 0, 0, 0)");
	});

	test("draws the number beside the code and keeps it out of the text", () => {
		let [row] = mount("```ts {% numbers={7} %}\nlet a;\n```");

		expect(getComputedStyle(row!, "::before").content).toBe('"7"');
		expect(row!.textContent).toBe("let a;");
	});
});
