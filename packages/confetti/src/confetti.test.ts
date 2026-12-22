/**
 * Tests `confetti()` where there is no page: a bad option fails with what it needs, and a good
 * one resolves at once, so a module shared with the server can call it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { describe, expect, test } from "vitest";

import { confetti, MAX_COUNT } from "./confetti.js";

describe("confetti", () => {
	test.each([-1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, MAX_COUNT + 1])(
		"refuses a count of %d",
		(count) => {
			expect(() => confetti({ count })).toThrow(RangeError);
			expect(() => confetti({ count })).toThrow(`from 0 to ${MAX_COUNT}, received ${count}`);
		},
	);

	test.each([
		[{ spread: 361 }, "spread needs a number from 0 to 360, received 361"],
		[{ angle: Number.NaN }, "angle needs a number from -360 to 360, received NaN"],
		[{ speed: -1 }, "speed needs a number from 0 to 10, received -1"],
		[{ gravity: 11 }, "gravity needs a number from -10 to 10, received 11"],
		[{ drag: -0.1 }, "drag needs a number from 0 to 10, received -0.1"],
		[{ drift: 1001 }, "drift needs a number from -1000 to 1000, received 1001"],
		[{ size: 11 }, "size needs a number from 0 to 10, received 11"],
		[{ life: Number.POSITIVE_INFINITY }, "life needs a number from 0 to 10, received Infinity"],
	])("refuses %o", (options, message) => {
		expect(() => confetti(options)).toThrow(RangeError);
		expect(() => confetti(options)).toThrow(message);
	});

	test("refuses an empty list of colors or shapes", () => {
		expect(() => confetti({ colors: [] })).toThrow("colors needs at least one");
		expect(() => confetti({ shapes: [] })).toThrow("shapes needs at least one");
	});

	test.each([0, MAX_COUNT])("accepts a count of %d and resolves on a server", async (count) => {
		await expect(confetti({ count })).resolves.toBeUndefined();
	});
});
