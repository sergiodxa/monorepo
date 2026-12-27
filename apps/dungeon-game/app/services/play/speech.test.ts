/**
 * Where words go on the map: over whoever says them, always inside the window, and never over the status
 * or a place an attack is about to land on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Area } from "./bubbles";
import type { Surroundings } from "./speech";

import { widthOf } from "./lettering";
import { boxOf, linesOf, placeWords, WORDS } from "./speech";

const SCREEN = { left: 0, top: 0, right: 320, bottom: 180 };

const BOX = boxOf(linesOf("Behind you! That one has a shield, so go around it while I hold on."));

/** An empty window, with some changes. */
function around(change: Partial<Surroundings> = {}): Surroundings {
	return { screen: SCREEN, never: [], better: [], last: null, ...change };
}

/** Whether the words at a spot touch an area. */
function isOver({ x, y }: { x: number; y: number }, area: Area): boolean {
	return (
		x < area.right && x + BOX.width > area.left && y < area.bottom && y + BOX.height > area.top
	);
}

test("a text is split between words, in lines that fit", () => {
	let text = "One two three four five six seven eight nine ten eleven twelve";
	let lines = linesOf(text);
	expect(lines.join(" ")).toBe(text);
	for (let line of lines) expect(widthOf(line)).toBeLessThanOrEqual(WORDS.width);
});

test("words go over the head of whoever says them", () => {
	let spot = placeWords({ x: 160, y: 120 }, BOX, around())!;
	expect(spot.x + BOX.width / 2).toBeCloseTo(160, -1);
	expect(spot.y + BOX.height).toBeLessThan(120 - 24);
});

describe.each([
	[-60, 90],
	[400, 90],
	[160, -40],
	[160, 300],
	[2, 2],
	[318, 178],
])("said from %i, %i", (x, y) => {
	test("they stay whole inside the window", () => {
		let spot = placeWords({ x, y }, BOX, around())!;
		expect(spot.x).toBeGreaterThanOrEqual(0);
		expect(spot.y).toBeGreaterThanOrEqual(0);
		expect(spot.x + BOX.width).toBeLessThanOrEqual(SCREEN.right);
		expect(spot.y + BOX.height + WORDS.tail).toBeLessThanOrEqual(SCREEN.bottom);
	});
});

test("they leave the status and the attacks on their way in sight", () => {
	let never = [
		{ left: 0, top: 0, right: 150, bottom: 40 },
		{ left: 130, top: 60, right: 190, bottom: 110 },
	];
	for (let x = 10; x < 320; x += 10) {
		let spot = placeWords({ x, y: 120 }, BOX, around({ never }))!;
		expect(never.some((area) => isOver(spot, area))).toBe(false);
	}
});

test("with an attack over the whole window they wait", () => {
	expect(placeWords({ x: 160, y: 120 }, BOX, around({ never: [SCREEN] }))).toBeNull();
});

test("they leave the character in sight while there is another place", () => {
	let hero = { left: 150, top: 60, right: 170, bottom: 90 };
	let spot = placeWords({ x: 160, y: 120 }, BOX, around({ better: [hero] }))!;
	expect(isOver(spot, hero)).toBe(false);
});

test("they keep the place they had while it is still good", () => {
	let last = { x: 24, y: -16 };
	let spot = placeWords({ x: 160, y: 120 }, BOX, around({ last }))!;
	expect(spot.step).toEqual(last);
});

test("among crowded places words hide as few people as they can", () => {
	let screen = { left: 0, top: 0, right: 100, bottom: 50 };
	let whole = { left: 0, top: 0, right: 100, bottom: 50 };
	let right = { left: 60, top: 0, right: 100, bottom: 50 };
	let box = { width: 40, height: 20 };
	let spot = placeWords({ x: 80, y: 45 }, box, around({ screen, better: [whole, right] }))!;
	expect(spot.x + box.width).toBeLessThanOrEqual(60);
});
