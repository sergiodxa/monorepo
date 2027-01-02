/**
 * Holds the personal sites' pages to what their drawings and lists promise: a sleeve's title and a
 * map's names stay inside what they are printed on, dates keep to one line, wrapped filters stay
 * centered, and a list set with room for markers shows them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { DemoPersonalSite } from "~/resources/views/demo-personal";

import { demoPersonalPages } from "~/app/test/demo-stories";
import { LAPTOP, openDemo, PHONE } from "~/app/test/demo-window";
import curio from "~/resources/views/demo-personal/curio/index";
import fennelLane from "~/resources/views/demo-personal/fennel-lane/index";
import hesperVane from "~/resources/views/demo-personal/hesper-vane/index";

import "@sdxc/ui/reset.css";
import "@sdxc/ui/theme.css";

/** Opens one page of a site at a width. */
async function open(
	site: DemoPersonalSite,
	slug: string,
	path: string,
	width = PHONE,
): Promise<Document> {
	return openDemo(await demoPersonalPages(site, slug, [path]), path, width);
}

/** The marker the list holding `text` draws before each of its items. */
function markerOf(screen: Document, text: string): string {
	let item = [...screen.querySelectorAll("li")].find((li) => li.textContent?.includes(text))!;
	return getComputedStyle(item).listStyleType;
}

describe("Curio", () => {
	test("a record's long title ends inside its sleeve", async () => {
		let screen = await open(curio, "curio", "records");
		let sleeves = [...screen.querySelectorAll('svg[aria-label^="Sleeve of"]')];

		expect(sleeves.length).toBeGreaterThan(5);
		for (let sleeve of sleeves) {
			for (let line of sleeve.querySelectorAll("text")) {
				expect(line.getBoundingClientRect().right).toBeLessThanOrEqual(
					sleeve.getBoundingClientRect().right,
				);
			}
		}
	});

	test("the plotting sheet holds the names of every journey", async () => {
		let screen = await open(curio, "curio", "journeys", LAPTOP);
		let sheet = screen.querySelector('svg[aria-label^="Plotting sheet"]')!;
		let edges = sheet.querySelector("[data-slot=plotting-chart-sheet]")!.getBoundingClientRect();
		let names = [...sheet.querySelectorAll("[data-slot=plotting-chart-pin] text")];

		expect(names.length).toBeGreaterThan(3);
		for (let name of names) {
			expect(name.getBoundingClientRect().left).toBeGreaterThan(edges.left);
			expect(name.getBoundingClientRect().right).toBeLessThan(edges.right);
		}
	});

	test("its lists show their markers", async () => {
		expect(markerOf(await open(curio, "curio", "about"), "catalogue number")).toBe("disc");
		expect(markerOf(await open(curio, "curio", ""), "Long bows on the cello")).toBe("disc");
	});
});

describe("Fennel Lane", () => {
	test("the house rules are numbered", async () => {
		let screen = await open(fennelLane, "fennel-lane", "porch");

		expect(markerOf(screen, "Every room keeps its things")).toBe("decimal");
	});
});

describe("Hesper Vane", () => {
	test("an essay's date keeps to one line", async () => {
		let screen = await open(hesperVane, "hesper-vane", "essays", LAPTOP);
		let dates = [...screen.querySelectorAll<HTMLElement>("ol > li > p")];

		expect(dates.length).toBeGreaterThan(2);
		for (let date of dates) expect(getComputedStyle(date).whiteSpace).toBe("nowrap");
	});

	test("the library's filters stay centered when they wrap", async () => {
		let screen = await open(hesperVane, "hesper-vane", "library");
		let filters = screen.querySelectorAll("[data-slot=hesper-vane-filters] ul");

		expect(filters).toHaveLength(2);
		for (let list of filters) {
			let edges = list.getBoundingClientRect();
			let items = [...list.children].map((child) => child.getBoundingClientRect());
			let lastTop = Math.round(items[items.length - 1]!.top);
			let lastRow = items.filter((item) => Math.round(item.top) === lastTop);

			expect(lastRow[0]!.left - edges.left).toBeCloseTo(
				edges.right - lastRow[lastRow.length - 1]!.right,
				0,
			);
		}
	});
});
