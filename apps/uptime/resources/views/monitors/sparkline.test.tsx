/**
 * Tests for the response-time sparkline: every point it draws, the only one of a new monitor
 * included, lands whole inside the picture.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { renderToString } from "remix/component/server";
import { describe, expect, test } from "vitest";

import sparklines from "~/resources/views/monitors/sparkline.stories";

/** Every point of the line drawn, as x and y. */
async function drawnPoints(story: keyof typeof sparklines): Promise<number[][]> {
	let markup = await renderToString(sparklines[story]());
	let [, points = ""] = /points="([^"]*)"/.exec(markup) ?? [];
	return points.split(" ").map((point) => point.split(",").map(Number));
}

describe("the response-time sparkline", () => {
	test("draws a single check as a level line across the picture", async () => {
		let drawn = await drawnPoints("oneCheck");
		expect(drawn.map(([x]) => x)).toEqual([0, 240]);
		expect(new Set(drawn.map(([, y]) => y)).size).toBe(1);
	});

	test("keeps the whole stroke inside the picture", async () => {
		for (let [, y] of [...(await drawnPoints("flat")), ...(await drawnPoints("spike"))]) {
			expect(y).toBeGreaterThanOrEqual(1);
			expect(y).toBeLessThanOrEqual(31);
		}
	});
});
