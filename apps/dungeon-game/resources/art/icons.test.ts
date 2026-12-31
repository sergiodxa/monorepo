/**
 * An armor's icon takes the color it is painted in, and everything else looks the same under any
 * paint.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import type { Art } from "./bitmap";

import { flatOf } from "./bitmap";
import { drawingOf } from "./icons";

/** The drawing without its colors. */
function shapeOf(art: Art) {
	return flatOf(art).silhouette("#ffffff").toImage();
}

test.each(["armor-leather", "armor-iron", "armor-steel"] as const)("%s is painted", (armor) => {
	let plain = drawingOf(armor, null);
	let painted = drawingOf(armor, "pink");

	expect(shapeOf(painted)).toEqual(shapeOf(plain));
	expect(flatOf(painted).toImage()).not.toEqual(flatOf(plain).toImage());
});

test.each(["sword-iron", "shield-wood", "coin", "hammer"] as const)(
	"%s keeps its colors",
	(item) => {
		expect(drawingOf(item, "pink")).toBe(drawingOf(item, null));
	},
);
