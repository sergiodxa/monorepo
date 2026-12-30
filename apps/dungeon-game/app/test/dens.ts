/**
 * Measures the fights with the dragons with a name in the room of any other boss and in their den: how many a scripted
 * player wins, how long they take, and how much hurts whoever only keeps away. `bun app/test/dens.ts --fights 24 typhon`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { parseArgs } from "node:util";

import type { FoeSpecies, Vector } from "../services/game/types";
import type { DenId } from "../services/game/world/types";

import { FIXED_STEP } from "../services/game/balance";
import { NO_CONTROLS } from "../services/game/engine";
import { sizeOf, TILE } from "../services/game/floor";
import { ABYSS_GUARDS, partyOf } from "../services/game/foes/guards";
import { wayTo } from "../services/game/movement";
import { tilesOfDen } from "../services/game/world/dens";

import { createFight } from "./foes";
import { ScriptedPlayer } from "./scripted-player";

/** The two rooms compared, with the place of the door in the left wall, where the character comes in. */
const ROOMS = {
	before: { middle: { x: 160, y: 124 } },
	den: { middle: { x: 240, y: 172 } },
} as const;

/** The longest a fight takes, and how long somebody keeps away, in seconds. */
const LASTS = { fight: 150, away: 40 } as const;

/** A fight in one of the rooms, with the dragon in the middle and the character at the door. */
function meet(
	species: FoeSpecies,
	{
		floor,
		room,
		seed,
		whelps,
	}: {
		floor: number;
		room: keyof typeof ROOMS;
		seed: number;
		whelps: boolean;
	},
) {
	let { middle } = ROOMS[room];
	let tiles = room === "den" ? tilesOfDen(species as DenId, { left: 0 }) : undefined;
	let party = whelps ? partyOf(species as (typeof ABYSS_GUARDS)[number]) : [species];
	let places: Vector[] = [
		middle,
		{ x: middle.x - 50, y: middle.y + 24 },
		{ x: middle.x + 60, y: middle.y - 24 },
	];
	let fighters = party.map((one, index) => ({ species: one, at: places[index]! }));
	let at = { x: 28, y: middle.y - 6 };
	return createFight(fighters, {
		at,
		awake: true,
		floor,
		seed,
		...(tiles === undefined ? {} : { tiles }),
	});
}

/** The wounds of somebody who only runs to the corner furthest from the dragon, for some seconds. */
function keepAway(
	species: FoeSpecies,
	floor: number,
	room: keyof typeof ROOMS,
	seed: number,
): number {
	let game = meet(species, { floor, room, seed, whelps: false });
	let { columns, rows } = sizeOf(game.room);
	let corners = [2, columns - 3].flatMap((x) =>
		[5, rows - 3].map((y) => ({ x: x * TILE, y: y * TILE })),
	);
	let hits = 0;
	for (let time = 0; time < LASTS.away; time += FIXED_STEP) {
		let { hero } = game;
		let [boss] = game.room.foes;
		if (boss === undefined) break;
		let far = (one: Vector) => Math.hypot(one.x - boss.x, one.y - boss.y);
		let goal = corners.reduce((best, one) => (far(one) > far(best) ? one : best));
		let isThere = Math.hypot(goal.x - hero.x, goal.y - hero.y) < 6;
		hero.wounds = 0;
		hero.stamina = 100;
		game.step({ ...NO_CONTROLS, move: isThere ? { x: 0, y: 0 } : wayTo(game.room, hero, goal) });
		hits += game.takeEvents().filter(({ kind }) => kind === "wounded").length;
	}
	return hits;
}

let { positionals, values } = parseArgs({
	allowPositionals: true,
	options: { fights: { type: "string", default: "24" }, floor: { type: "string", default: "104" } },
});
let count = Number(values.fights);
let floor = Number(values.floor);
let mean = (all: number[]) => all.reduce((sum, one) => sum + one, 0) / all.length;
for (let species of positionals.length > 0 ? (positionals as FoeSpecies[]) : ABYSS_GUARDS) {
	for (let room of ["before", "den"] as const) {
		let line = [species.padEnd(10), room.padEnd(7)];
		for (let whelps of [false, true]) {
			let all = Array.from({ length: count }, (_, index) => {
				let player = new ScriptedPlayer(
					meet(species, { floor, room, seed: index + 1, whelps }),
					index + 1,
				);
				return { won: player.fight(LASTS.fight), player };
			});
			let won = mean(all.map((one) => Number(one.won)));
			let seconds = mean(all.filter((one) => one.won).map(({ player }) => player.time));
			let wounds = mean(all.map(({ player }) => player.events["wounded"] ?? 0));
			line.push(
				`${whelps ? "whelps" : "alone"} won ${won.toFixed(2)} in ${seconds.toFixed(1)} s, wounds ${wounds.toFixed(2)}`,
			);
		}
		let away = mean(
			Array.from({ length: Math.min(8, count) }, (_, index) =>
				keepAway(species, floor, room, index + 1),
			),
		);
		line.push(`away ${away.toFixed(1)} wounds`);
		process.stdout.write(`${line.join(" | ")}\n`);
	}
}
