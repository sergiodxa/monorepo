#!/usr/bin/env bun
/**
 * Puts the same character before the crowds of the dungeon at the depth they have reached: the horde of a hall,
 * or with `--of kings` each king, against what a floor of the same trip asks and gives. Run it with
 * `bun app/test/crowds.ts --from 1 --to 6 --gods tyr,neith --skills average,careful`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { parseArgs } from "node:util";

import { createRandom } from "@sdxc/random";

import type { KingSpecies } from "../services/game/kings/kinds";
import type { GodId, Progress } from "../services/game/types";

import { CRYSTAL_VALUES } from "../services/game/balance";
import { Game } from "../services/game/engine";
import { isHall } from "../services/game/floor";
import { barOf } from "../services/game/foes/state";
import { VISIT } from "../services/game/kings/balance";
import { KINGS } from "../services/game/kings/kinds";
import { seat } from "../services/game/kings/placing";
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

/** Seconds a king that is let live is fought beside, to know what its servants are worth. */
const FARMED = 90;

/**
 * Fights a king in a room of the deepest floor the character has reached, whole and rested. Let live, it
 * calls for a while, so what its servants give can be set against a floor; blows to the king itself teach nothing.
 */
function playKing(name: KingSpecies, skill: SkillName, { isFarm, progress, seed }: Life): object {
	let floor = Math.max(VISIT.from, progress.deepest);
	while (hasSafeZone(floor)) floor--;
	let own = structuredClone(progress);
	own.pending = noAttributes();
	let game = new Game(seed, own);
	game.travelTo(floor);
	let room = game.rooms.find(({ world }) => world?.kind === "combat") ?? game.rooms[1]!;
	seat(room, name, { floor, random: createRandom(seed), at: { x: 160, y: 70 } });
	game.current = room.id;
	Object.assign(game.hero, { x: 160, y: 160 });
	let [king] = room.foes;
	let player = new Player(game, skill, seed);
	let counted = { wounds: 0, fell: 0, cut: 0 };
	player.onEvent = ({ kind }) => {
		if (kind === "wounded") counted.wounds++;
		if (kind === "fell") counted.fell++;
		if (kind === "call-cut") counted.cut++;
	};
	let whole = king!.life;
	let longest = isFarm ? FARMED : LONGEST;
	while (room.foes.includes(king!) && !player.isFallen && player.time < longest) {
		if (game.current !== room.id) break;
		let before = { ...own.pending };
		player.fight(isFarm ? 0.5 : 5);
		if (!isFarm || king!.life === whole) continue;
		own.pending = before;
		king!.life = whole;
	}
	let lying = game.room.crystals.reduce((sum, { size }) => sum + CRYSTAL_VALUES[size]!, 0);
	return {
		king: name,
		floor,
		isWon: king!.life <= 0,
		left: Math.round(((king!.life > 0 ? barOf(king!) : 0) ?? 0) * 100),
		seconds: Math.round(player.time),
		crystals: lying + game.carried,
		practice: Math.round(Object.values(own.pending).reduce((sum, one) => sum + one, 0)),
		...counted,
	};
}

/** A playthrough stopped before a crowd. */
interface Life {
	seed: number;
	progress: Progress;
	/** Whether the king is let live. */
	isFarm: boolean;
}

/** Plays the lives asked for, and stops after some trips to face a crowd. */
function main(): void {
	let { values } = parseArgs({
		options: {
			from: { type: "string", default: "1" },
			to: { type: "string", default: "4" },
			gods: { type: "string", default: "tyr" },
			skills: { type: "string", default: "average" },
			of: { type: "string", default: "hordes" },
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
					let { progress } = traveler.game;
					let usual = floorOf(record);
					if (values.of === "hordes") {
						say({ skill, god, seed: index, trip, horde: playHorde(skill, seed, progress), usual });
						continue;
					}
					let isFarm = values.of === "farm";
					for (let name of KINGS) {
						say({
							skill,
							god,
							seed: index,
							trip,
							...playKing(name, skill, { isFarm, progress, seed }),
							usual,
						});
					}
				}
			}
		}
	}
}

main();
