/**
 * The room of a boss lights up once it sees the character, never before, and stays lit after it falls. Only what
 * fights with the dark takes that light away for a moment.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import type { FoeSpecies } from "../types";

import { run } from "../../../test/foes";
import { readyProgress } from "../../../test/game";
import { Game } from "../engine";
import { createFoe } from "../foes/create";
import { mindOf } from "../foes/mind";

import { leave } from "./leavings";
import { bossLightAt, isLitRoom, passLight } from "./lit";

/** The floor of the first boss. */
const FLOOR = 14;

/** A character at the foot of the room of a boss, asleep and with its back to them. */
function facing(species: FoeSpecies) {
	let game = new Game(3, readyProgress());
	game.travelTo(FLOOR);
	game.current = game.rooms.findIndex(({ world }) => world?.kind === "boss");
	let boss = createFoe(1, species, { x: 160, y: 60 }, { floor: FLOOR });
	boss.facing = "up";
	Object.assign(game.hero, { x: 160, y: 185 });
	game.room.foes = [boss];
	return { boss, game, light: () => bossLightAt(game.room, game.hero) };
}

test("a boss lights its room up when it sees the character, and the room stays lit once it falls", () => {
	let { boss, game, light } = facing("minotaur");
	run(game, 0.2);
	expect(boss.action.kind).toBe("idle");
	expect(light()).toBe("none");

	boss.facing = "down";
	run(game, 0.2);
	expect(boss.action.kind).not.toBe("idle");
	expect(light()).toBe("lit");

	game.room.foes = [];
	run(game, 0.2);
	expect(light()).toBe("lit");
});

test("a boss that is asleep again leaves its room dark", () => {
	let { boss, game, light } = facing("arachne");
	boss.facing = "down";
	run(game, 0.2);
	expect(light()).toBe("lit");
	boss.action = { kind: "idle", time: 0 };
	expect(light()).toBe("none");
});

test("no other foe lights a room up, and the rules still count the one of a boss as dark", () => {
	let { boss, game, light } = facing("skeleton");
	boss.action = { kind: "hunt", time: 0 };
	run(game, 0.2);
	expect(light()).toBe("none");
	expect(isLitRoom(game.room)).toBe(false);
});

test("Fenrir puts the light out while he hides, and whoever is under ground does not", () => {
	for (let [species, hidden] of [
		["fenrir", "out"],
		["arachne", "lit"],
	] as const) {
		let { boss, game, light } = facing(species);
		boss.facing = "down";
		run(game, 0.2);
		mindOf(boss).hidden = true;
		expect(light()).toBe(hidden);
		mindOf(boss).hidden = false;
		expect(light()).toBe("lit");
	}
});

test("the night of Nidhogg dims the light only for whoever stands in it", () => {
	let { boss, game, light } = facing("nidhogg");
	boss.facing = "down";
	run(game, 0.2);
	leave(game.room, { kind: "shade", x: 160, y: 185, radius: 30, lasts: 9 });
	expect(light()).toBe("dimmed");
	expect(bossLightAt(game.room, { x: 40, y: 80 })).toBe("lit");
});

test("the room that takes the place of a lit one is lit, and no other", () => {
	let { boss, game } = facing("forerunner");
	boss.facing = "down";
	run(game, 0.2);
	let [opened, other] = [structuredClone(game.room), structuredClone(game.room)];
	passLight(game.room, opened);
	expect(bossLightAt(opened, game.hero)).toBe("lit");
	expect(bossLightAt(other, game.hero)).toBe("none");
});
