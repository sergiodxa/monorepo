/**
 * Checks the portraits: one size for all of them, a color for each pixel, and a face that changes when it
 * speaks and when it blinks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { flatten } from "~/app/test/pixel-art";

import type { PortraitId } from "./portraits";
import type { Expression } from "./portraits/sitter";

import { drawPortrait, PORTRAIT_SIZE } from "./portraits";

const IDS: PortraitId[] = ["forerunner", "keeper-guild", "keeper-smith", "keeper-shop"];
const EXPRESSIONS: Expression[] = ["rest", "speaks", "blinks"];

test.each(IDS)("%s has a face for each expression", (id) => {
	let faces = EXPRESSIONS.map((expression) => flatten(drawPortrait(id, expression)));
	for (let { grid, palette } of faces) {
		expect(grid.map((row) => row.length)).toEqual(
			Array.from({ length: PORTRAIT_SIZE }, () => PORTRAIT_SIZE),
		);
		let missing = [...new Set(grid.join(""))].filter(
			(key) => key !== "." && palette[key] === undefined,
		);
		expect(missing).toEqual([]);
	}
	expect(new Set(faces.map(({ grid }) => grid.join("\n"))).size).toBe(EXPRESSIONS.length);
});
