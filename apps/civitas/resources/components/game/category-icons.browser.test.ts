/**
 * Every building category has a map icon that draws inside its box, so no building is marked by an
 * empty badge or an icon spilling onto its neighbours.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { BuildingCategory } from "~/app/services/simulation/catalog";

import { drawCategoryIcon } from "./category-icons";

const CATEGORIES: ReadonlyArray<BuildingCategory> = [
	"residential",
	"commercial",
	"industrial",
	"mixed",
	"education",
	"health",
	"power",
	"water",
	"park",
	"port",
	"waste",
	"transport",
];

/** The opaque pixels inside and outside a 40 px box after drawing `category` 32 px across in it. */
function inked(category: BuildingCategory) {
	let canvas = document.createElement("canvas");
	canvas.width = 80;
	canvas.height = 80;
	let context = canvas.getContext("2d")!;
	drawCategoryIcon(context, category, 40, 40, 32, "#ffffff");
	let pixels = context.getImageData(0, 0, 80, 80).data;
	let inside = 0;
	let outside = 0;
	for (let y = 0; y < 80; y++) {
		for (let x = 0; x < 80; x++) {
			if ((pixels[(y * 80 + x) * 4 + 3] ?? 0) < 128) continue;
			if (x >= 20 && x < 60 && y >= 20 && y < 60) inside++;
			else outside++;
		}
	}
	return { inside, outside };
}

describe("drawCategoryIcon", () => {
	test.each(CATEGORIES)("draws %s as a picture inside its box", (category) => {
		let { inside, outside } = inked(category);

		expect(inside).toBeGreaterThan(80);
		expect(outside).toBe(0);
	});
});
