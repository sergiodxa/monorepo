/**
 * The companions on the status: that their row covers nothing on any screen, with every spell, ally and
 * boss there can be, and what the bar of each one tells.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { startGame } from "~/app/test/game";

import type { Area } from "./hud-layout";

import { barOf, companyArea } from "./company-hud";
import { layHud, mapArea, panelsOf } from "./hud-layout";

/** Every screen with the units its status has across. */
const SCREENS = [
	["wide", 320],
	["wide", 480],
	["sideways", 222],
	["sideways", 316],
	["upright", 115],
	["upright", 130],
] as const;

/** Whether two areas share some room. */
function overlap(one: Area, other: Area): boolean {
	return (
		one.left < other.right &&
		one.right > other.left &&
		one.top < other.bottom &&
		one.bottom > other.top
	);
}

describe.each(SCREENS)("on a %s screen of %i units", (shape, width) => {
	let layout = layHud(shape, width);
	let game = startGame(7);

	test.each([true, false])("three faces leave everything in sight, with magic %s", (hasMagic) => {
		let area = companyArea(3, layout, { boss: null, hasMagic })!;
		let map = mapArea(game, layout);
		for (let other of [...panelsOf(game, layout), ...(map === null ? [] : [map])])
			expect(overlap(area, other)).toBe(false);
		expect(area.right).toBeLessThan(width);
		if (hasMagic) expect(area.top).toBeGreaterThanOrEqual(layout.mana + 12);
	});

	test("the row goes under the life of a boss at the left", () => {
		let boss = { left: 4, top: layout.mana + 7, right: 90, bottom: layout.mana + 25 };
		let area = companyArea(2, layout, { boss, hasMagic: true })!;
		expect(overlap(area, boss)).toBe(false);
	});
});

test("alone there is no row", () => {
	expect(companyArea(0, layHud("wide", 320), { boss: null, hasMagic: true })).toBeNull();
});

test("the bar tells life, then the time left on one knee, then the help", () => {
	expect(barOf({ life: 0.6, kneel: null }).share).toBe(0.6);
	expect(barOf({ life: 0, kneel: { left: 5, lasts: 20, help: 0 } }).share).toBe(0.25);
	expect(barOf({ life: 0, kneel: { left: 5, lasts: 20, help: 0.7 } }).share).toBe(0.7);
	expect(barOf({ life: 0.2, kneel: null }).paint).not.toBe(barOf({ life: 1, kneel: null }).paint);
});
