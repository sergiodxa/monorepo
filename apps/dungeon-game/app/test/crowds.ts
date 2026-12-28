#!/usr/bin/env bun
/**
 * Puts the same character before the crowds of the dungeon at the depth they have reached: the horde of a hall,
 * against what a whole floor of the same trip asks and gives. Run it with
 * `bun app/test/crowds.ts --from 1 --to 6 --gods tyr,neith --skills average,careful`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { parseArgs } from "node:util";

import type { GodId, Progress } from "../services/game/types";

import { CRYSTAL_VALUES } from "../services/game/balance";
import { Game } from "../services/game/engine";
import { isHall } from "../services/game/floor";
import { noAttributes } from "../services/game/progress";
import { GODS } from "../services/game/types";
import { hasSafeZone } from "../services/game/world/strata";

import type { SkillName } from "./player";
import type { TripRecord } from "./traveler";

import { Player } from "./player";
import { FIRST, FREELY, Traveler } from "./traveler";

/** The longest a crowd is fought, in seconds. */
const LONGEST = 400;

/** The trips after which the character is measured. */
const AFTER = [2, 6, 12] as const;

/** One line of what this prints, as JSON, so many processes can be added up. */
function say(record: object): void {
	process.stdout.write(`${JSON.stringify(record)}\n`);
}

/** What a floor of a trip gave and cost, on average. */
function floorOf({ floors, practice }: TripRecord): object {
	let mean = (pick: (floor: TripRecord["floors"][number]) => number) =>
		Math.round((floors.reduce((sum, floor) => sum + pick(floor), 0) / floors.length) * 10) / 10;
	return {
		crystals: mean(({ crystals }) => crystals),
		seconds: mean(({ seconds }) => seconds),
		wounds: mean(({ wounds }) => wounds),
		practice: Math.round(practice / floors.length),
	};
}

/** Fights the horde of the deepest hall the character has reached, whole and rested. */
function playHorde(skill: SkillName, seed: number, progress: Progress): object | null {
	let floor = progress.deepest;
	while (floor > 0 && !hasSafeZone(floor)) floor--;
	if (floor === 0) floor = 5;
	let own = structuredClone(progress);
	own.pending = noAttributes();
	own.opened = [];
	let game = new Game(seed, own);
	game.travelTo(floor);
	let index = game.rooms.findIndex(isHall);
	if (index === -1) return null;
	game.current = index;
	Object.assign(game.hero, { x: 320, y: 200 });
	let { horde } = game.room;
	let player = new Player(game, skill, seed);
	let counted = { wounds: 0, fell: 0 };
	player.onEvent = ({ kind }) => {
		if (kind === "wounded") counted.wounds++;
		if (kind === "fell") counted.fell++;
	};
	while (game.room.horde !== undefined && !player.isFallen && player.time < LONGEST) {
		if (player.foes().length === 0) player.step();
		else player.fight(5);
	}
	let lying = game.room.crystals.reduce((sum, { size }) => sum + CRYSTAL_VALUES[size]!, 0);
	return {
		floor,
		total: horde!.total,
		isWon: game.room.horde === undefined,
		seconds: Math.round(player.time),
		crystals: lying + game.carried,
		practice: Math.round(Object.values(own.pending).reduce((sum, one) => sum + one, 0)),
		...counted,
	};
}

/** Plays the lives asked for, and stops after some trips to face a crowd. */
function main(): void {
	let { values } = parseArgs({
		options: {
			from: { type: "string", default: "1" },
			to: { type: "string", default: "4" },
			gods: { type: "string", default: "tyr" },
			skills: { type: "string", default: "average" },
		},
	});
	let gods: GodId[] = GODS.filter((one) => values.gods.split(",").includes(one));
	for (let skill of values.skills.split(",") as SkillName[]) {
		for (let god of gods) {
			for (let index = Number(values.from); index <= Number(values.to); index++) {
				let seed = index * 7919;
				let traveler = new Traveler({ skill, god }, seed);
				for (let trip = 1; trip <= AFTER.at(-1)!; trip++) {
					let record = traveler.trip(trip === 1 ? FIRST : FREELY);
					if (record.stuck !== null) break;
					if (!AFTER.includes(trip as 2)) continue;
					let horde = playHorde(skill, seed, traveler.game.progress);
					say({ skill, god, seed: index, trip, horde, usual: floorOf(record) });
				}
			}
		}
	}
}

main();
