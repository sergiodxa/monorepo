/**
 * Tests the about page's layout in a real browser: the rules of the project list keep the same
 * distance to the text on both sides, and a fact's label stays on one line.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, onTestFinished, test } from "vitest";

import { aboutPageFor } from "~/app/services/about-page";
import { openPage } from "~/app/test/page-frame";
import { renderPage } from "~/app/test/stories";
import { AboutView } from "~/resources/views/about";
import stories from "~/resources/views/about.stories";

test("leaves the same room above and under each project", async () => {
	let page = await openPage(stories.english(), 390);
	onTestFinished(page.close);
	let projects = page.document.querySelectorAll('section[aria-labelledby="projects"] li');

	expect(projects.length).toBeGreaterThan(1);
	for (let project of projects) {
		let { paddingTop, paddingBottom } = page.document.defaultView!.getComputedStyle(project);
		expect(paddingTop).toBe(paddingBottom);
	}
});

test("keeps a fact's label on one line when its value wraps", async () => {
	let facts = [
		{ label: "Handle", value: "@ada" },
		{
			label: "How to say it",
			value: "The way it is written, with the stress on the last syllable",
		},
	];
	let model = { page: { ...aboutPageFor("en"), facts } };
	let page = await openPage(renderPage(AboutView, model), 320);
	onTestFinished(page.close);
	let labels = Array.from(page.document.querySelectorAll("header dt"));

	expect(labels).toHaveLength(2);
	expect(new Set(labels.map((label) => label.getBoundingClientRect().height)).size).toBe(1);
});

test("rings each milestone's dot, and fills each invitation, with the page's own ground", async () => {
	let page = await openPage(stories.english(), 1280);
	onTestFinished(page.close);
	let style = (selector: string) =>
		page.document.defaultView!.getComputedStyle(page.document.querySelector(selector)!);
	let probe = page.document.body.appendChild(page.document.createElement("i"));
	probe.style.backgroundColor = "var(--ui-neutral-bg-tint)";
	let ground = style("body > i").backgroundColor;

	expect(ground).not.toBe("rgba(0, 0, 0, 0)");
	expect(style('section[aria-labelledby="connect"] li').backgroundColor).toBe(ground);
	expect(style("ol li > span[aria-hidden]").borderTopColor).toBe(ground);
});
