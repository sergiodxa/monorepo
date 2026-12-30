/**
 * The color of the warnings: each keeps its own until the player picks one, which then has two moments that
 * can be told apart.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { warningPaint } from "./warning-paint";

test("a warning keeps its own paint until a color is picked", () => {
	expect(warningPaint(undefined, "#ff6048")).toBe("#ff6048");
	expect(warningPaint("usual", "#ff6048", false)).toBe("#ff6048");
});

test.each(["blue", "white"] as const)(
	"in %s, a late one is told from one that is coming",
	(color) => {
		let [late, coming] = [warningPaint(color, "#ff6048"), warningPaint(color, "#ff6048", false)];

		expect(late).not.toBe("#ff6048");
		expect(coming).not.toBe(late);
	},
);
