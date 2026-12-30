/**
 * The inn grows with the adventurers brought home and never goes back, stays shut to the character at every
 * stage, and has people at its door once it is open.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { inStreets, talkTo, useAt } from "../../test/streets";

import { TILE } from "./floor";
import { INN_STAGES, innStage, thankInn } from "./inn";
import { INN_GUESTS } from "./neighborhood/balance";
import { BUILDINGS } from "./town";

/** The building of the inn. */
const INN = BUILDINGS.find(({ id }) => id === "inn")!;

test("grows with each adventurer brought home, one stage after another", () => {
	let progress = { inn: 0 };
	let stages = [innStage(progress)];
	for (let i = 0; i < 9; i++) {
		thankInn(progress);
		stages.push(innStage(progress));
	}
	expect([...new Set(stages)]).toEqual(INN_STAGES);
	expect(progress.inn).toBe(9);
	expect(stages.at(-1)).toBe("lit");
});

describe("in the street", () => {
	test.each(INN_STAGES)("its door stays shut while it is %s, and says which one it is", (stage) => {
		let game = inStreets({ inn: INN_GUESTS[stage] });
		let door = game.room.fixtures.find(({ building }) => building === "inn")!;
		game.takeEvents();
		useAt(game, door);
		expect(game.takeEvents()).toContainEqual(
			expect.objectContaining({ kind: "closed", building: "inn" }),
		);
		expect(game.place).toBe("town");
	});

	test.each([
		["closed", 0],
		["repairs", 0],
		["open", 2],
		["lit", 4],
	] as const)("while it is %s, %i people wait at its door", (stage, count) => {
		let game = inStreets({ inn: INN_GUESTS[stage] });
		let at = { x: INN.door * TILE, y: (INN.row + 3) * TILE };
		let near = game.people.filter(({ x, y }) => Math.hypot(x - at.x, y - at.y) < 96);
		expect(near.length).toBeGreaterThanOrEqual(count);
		if (count > 0) expect(near.map(({ id }) => id)).toContain("neighbor-5");
	});

	test("whoever runs it tells each stage once", () => {
		let game = inStreets({ inn: 1 });
		expect(talkTo(game, "neighbor-5")?.town).toEqual({ kind: "inn", stage: "repairs" });
		expect(talkTo(game, "neighbor-5")?.town).toBeUndefined();
		game.progress.inn = 3;
		expect(talkTo(game, "neighbor-5")?.town).toEqual({ kind: "inn", stage: "open" });
	});
});
