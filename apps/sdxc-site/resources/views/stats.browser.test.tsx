/**
 * Lays the stats page out on a phone, where a long package name shares its row with the range
 * links and a dated version shares one with the day it was published.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type {} from "@vitest/browser-playwright";

import { render } from "remix/component/test";
import { afterEach, beforeEach, expect, test } from "vitest";
import { page } from "vitest/browser";

import { collectionDaily, summarizePackage } from "~/app/services/npm-stats";
import { STORY_NPM, storyPackage } from "~/app/test/stats-stories";
import StatsPage from "~/resources/views/stats";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";

/** The page with one package in focus, mounted in the document. */
function mount(directory: string): HTMLElement {
	let stats = storyPackage(directory, 900);
	let host = document.createElement("div");
	document.body.appendChild(host);
	render(
		<StatsPage
			snapshot={STORY_NPM}
			rows={STORY_NPM.packages.map(summarizePackage)}
			collection={collectionDaily(STORY_NPM)}
			focus={summarizePackage(stats)}
			query={{ range: "30", sort: "week", package: directory }}
			current={5}
			published={5}
		/>,
		{ container: host },
	);
	return host;
}

beforeEach(async () => {
	await page.viewport(344, 800);
});

afterEach(() => {
	document.body.replaceChildren();
});

test("every range link stays on one line beside a long package name", () => {
	let host = mount("web-push-notifications");
	let lines = Array.from(host.querySelectorAll('nav[aria-label="Range"] > *'), (link) => {
		let range = document.createRange();
		range.selectNodeContents(link);
		return new Set(Array.from(range.getClientRects(), (rect) => rect.top)).size;
	});

	expect(lines).toEqual([1, 1, 1]);
});

test("the latest version fits in its half of the strip", () => {
	let host = mount("result");
	let cells = Array.from(host.querySelectorAll('[data-slot="stat-strip"] > div > *'));
	let latest = cells.find((cell) => cell.textContent?.startsWith("2026.12.19"));
	let published = latest?.nextElementSibling;
	if (!latest || !published) throw new Error("missing the latest version");

	let text = document.createRange();
	text.selectNodeContents(latest);
	expect(text.getBoundingClientRect().right).toBeLessThan(published.getBoundingClientRect().left);
});
