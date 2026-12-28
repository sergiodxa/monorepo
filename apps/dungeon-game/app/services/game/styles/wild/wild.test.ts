/**
 * The mimics: where they wait, that no real chest is ever in doubt, and what they leave.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { createFight, firstFoe, wound } from "../../../../test/foes";
import { readyProgress } from "../../../../test/game";
import { furnishFloor } from "../../floors";
import { mindOf } from "../../foes/mind";

import { placeMimic } from "./false-chest";
import { MIMICS } from "./mimic";

/** The floors of some days of a playthrough, with their mimics, as they were before them. */
function floors(): { floor: number; before: string; rooms: ReturnType<typeof furnishFloor> }[] {
	let days = Array.from({ length: 12 }, (_, day) => day + 1);
	return days.flatMap((day) =>
		[1, 2, 3, 7, 12, 14, 15, 22, 33, 48, 62, 75, 80].map((floor) => {
			let progress = { ...readyProgress(), day };
			let rooms = furnishFloor(5, progress, floor);
			let before = JSON.stringify(rooms);
			placeMimic(5, progress, { floor, rooms });
			return { floor, before, rooms };
		}),
	);
}

test("they wait on some floors from the third on, away from where a chest would be", () => {
	let met = 0;
	for (let { floor, rooms } of floors()) {
		for (let { fixtures, foes, world } of rooms) {
			for (let mimic of foes.filter(({ species }) => species === "mimic")) {
				met++;
				expect(floor).toBeGreaterThanOrEqual(MIMICS.from);
				expect([14, 15, 75]).not.toContain(floor);
				expect(mindOf(mimic).hidden).toBe(true);
				expect(fixtures.some(({ kind }) => kind === "chest")).toBe(false);
				expect(world?.shut).toBe(false);
				expect(Math.hypot(mimic.x - 152, mimic.y - 124)).toBeGreaterThanOrEqual(MIMICS.chest);
			}
		}
	}
	expect(met).toBeGreaterThan(3);
});

test("nothing else of a floor changes because of them", () => {
	for (let { before, rooms } of floors()) {
		for (let room of rooms) room.foes = room.foes.filter(({ species }) => species !== "mimic");
		expect(JSON.stringify(rooms)).toBe(before);
	}
});

test("one always leaves a piece of equipment", () => {
	for (let seed = 1; seed <= 10; seed++) {
		let game = createFight(["mimic"], { floor: 8, seed });
		while (game.room.foes.length > 0) wound(game, firstFoe(game));
		let kinds = game.room.fixtures.flatMap((one) => (one.kind === "loot" ? [one.item?.type] : []));
		expect(
			kinds.some((kind) =>
				["weapon", "shield", "armor", "accessory", "focus"].includes(kind ?? ""),
			),
		).toBe(true);
	}
});
