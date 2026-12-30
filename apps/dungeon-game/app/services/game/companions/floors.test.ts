/**
 * Two companions through a fight in every style of floors, beside somebody who plays and beside somebody who
 * presses nothing: they stay out of the walls, take part, and never win a room for a character who does not fight.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { GuildmateId } from "../guildmates/cast";
import type { NewStyleId } from "../world/types";

import { growthAt, readyProgress } from "../../../test/game";
import { Player } from "../../../test/player";
import { floorWearing } from "../../../test/styled-floors";
import { bringAllies } from "../allies/company";
import { Game } from "../engine";
import { isBlocked } from "../movement";
import { NEW_STYLES } from "../world/types";

import { companionsOf } from "./company";
import { noCompany } from "./state";

/** Who goes down to each style, in pairs, so every way of fighting sees some. */
const PAIRS = [
	["adventurer-1", "adventurer-2"],
	["adventurer-5", "adventurer-10"],
	["adventurer-6", "adventurer-14"],
] as const satisfies ReadonlyArray<readonly GuildmateId[]>;

/**
 * A room with a fight in a style, with two companions beside the character and everybody awake. It holds
 * more than slimes and burst caps, since two companions can clear a pair of weak ones on their own.
 */
function roomOf(style: NewStyleId, pair: readonly GuildmateId[]): Game {
	let floor = floorWearing(style, 7);
	let progress = { ...readyProgress(), deepest: floor, growth: growthAt(Math.ceil(floor / 2)) };
	progress.company = { ...noCompany(), hired: pair.map((who) => ({ who, paid: 0, day: 1 })) };
	let game = new Game(7, progress);
	game.travelTo(floor);
	let index = game.rooms.findIndex(
		({ foes }) =>
			foes.length > 1 && foes.some(({ species }) => !/slime$|^burst-cap$/.test(species)),
	);
	if (index === -1) throw new Error(`Floor ${floor} has no fight`);
	game.current = index;
	let { foes, tiles } = game.room;
	let spots = tiles.flatMap((row, y) =>
		Array.from({ length: row.length }, (_, x) => ({ x: x * 32 + 16, y: y * 32 + 16 })),
	);
	Object.assign(game.hero, spots.filter((spot) => !isBlocked(game, spot)).at(-1)!);
	bringAllies(game);
	for (let foe of foes) foe.action = { kind: "hunt", time: 0 };
	return game;
}

describe.each(NEW_STYLES)("in the floors of %s", (style) => {
	test("companions fight without getting into a wall", () => {
		let signals = 0;
		for (let [turn, pair] of PAIRS.entries()) {
			let game = roomOf(style, pair);
			for (let foe of game.room.foes) foe.life *= 20;
			let player = new Player(game, "careful", turn);
			let walled = 0;
			player.onEvent = (event) => {
				if (event.kind === "companion-signal") signals++;
				walled += companionsOf(game).filter((ally) => isBlocked(game, ally)).length;
			};
			player.fight(12);
			expect(walled).toBe(0);
			for (let { life, x, y } of companionsOf(game)) {
				expect(Number.isFinite(life + x + y)).toBe(true);
			}
		}
		expect(signals).toBeGreaterThan(0);
	});

	test("nobody wins a room for a character who does not fight", () => {
		let game = roomOf(style, PAIRS[0]);
		let player = new Player(game, "careful", 1);
		for (let time = 0; time < 20 && !player.isFallen; time = player.time) player.step();
		expect(game.room.foes.length).toBeGreaterThan(0);
	});
});
