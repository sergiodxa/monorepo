/**
 * Checks that a text written on the canvas takes the width it is measured with, since whoever centers a
 * word trusts that measure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { widthOf, write } from "./lettering";

test("a text ends where its width says", () => {
	for (let text of ["Débil", "Weak", "Talos"]) {
		let columns: number[] = [];
		let context = { fillRect: (x: number) => columns.push(x) };
		write(context as unknown as CanvasRenderingContext2D, text, 0, 10);
		expect(Math.max(...columns), text).toBeLessThan(widthOf(text));
		expect(Math.max(...columns), text).toBeGreaterThan(widthOf(text) - 4);
	}
});
