#!/usr/bin/env bun
/**
 * Opens every chest and brings down every champion, boss and veteran of many playthroughs, with no luck, with
 * the character's own and with six lucky pieces, and prints how many pieces with a name each one finds. Run it
 * with `bun app/test/luck.ts --seeds 200 --passes 1`, and try a number first with `--own 0.01,0.1 --piece 0.03`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { parseArgs } from "node:util";

import type { Foe, Item, Rarity, UniqueId } from "../services/game/types";

import { DROPS, EFFECT_AMOUNTS, LUCK, LOOT } from "../services/game/balance";
import { furnishFloor } from "../services/game/floors";
import { FLOORS_PER_LEVEL } from "../services/game/growth/balance";
import { isEquipment, UNIQUE_PIECES } from "../services/game/items";
import { findEquipment, openChest, rarityWeights, spoilsOf } from "../services/game/loot";
import { namesInUse } from "../services/game/magic/objects";
import { VETERANS } from "../services/game/veterans/balance";
import { veteranOn } from "../services/game/veterans/veterans";
import { hasBoss } from "../services/game/world/strata";

import { growthAt, readyProgress } from "./game";

/** What waits on a floor, once each. */
interface Holds {
	floor: number;
	chests: number;
	bodies: number;
	champions: number;
	hasBoss: boolean;
	hasVeteran: boolean;
	foes: Foe[];
}

/** What a playthrough has, to be read at each depth asked for. */
interface Haul {
	legendary: number;
	mythic: number;
	pieces: number;
}

/** The depths the report reads. */
const DEPTHS = [30, 60, 89] as const;

/** How many lucky pieces somebody can wear. */
const MOST_PIECES = 6;

/** Writes a line of the report. */
function say(line = ""): void {
	process.stdout.write(`${line}\n`);
}

/** The level somebody has on a floor when they rise as soon as they need to. */
function levelOn(floor: number): number {
	return Math.ceil(floor / FLOORS_PER_LEVEL);
}

/** Everything the floors of a seed hold, down to the last depth of the report. */
function holdsOf(seed: number): Holds[] {
	return Array.from({ length: DEPTHS.at(-1)! }, (_, index) => {
		let floor = index + 1;
		let progress = { ...readyProgress(), deepest: floor, growth: growthAt(levelOn(floor)) };
		let rooms = furnishFloor(seed, progress, floor);
		let fixtures = rooms.flatMap((room) => room.fixtures);
		return {
			floor,
			chests: fixtures.filter(({ kind }) => kind === "chest").length,
			bodies: rooms
				.flatMap(({ world }) => world?.fixtures ?? [])
				.filter(({ kind }) => kind === "fallen").length,
			champions: rooms.filter(({ world }) => world?.kind === "champion").length,
			hasBoss: hasBoss(floor),
			hasVeteran: veteranOn(seed, progress, floor) !== null,
			foes: rooms.flatMap(({ foes }) => foes),
		};
	});
}

/** The names of a rarity there are to find. */
function namesOf(rarity: Rarity): UniqueId[] {
	return namesInUse().filter((name) => UNIQUE_PIECES[name].rarity === rarity);
}

/** The luck of a character on a floor, with some lucky pieces. */
type Luck = (floor: number) => number;

/**
 * Plays every floor some times over, each one before the next, and answers what was found by each depth and the
 * floor the last name of each rarity came out on, or null when some were left.
 */
function play(
	seed: number,
	floors: ReadonlyArray<Holds>,
	{ luck, passes }: { luck: Luck; passes: number },
) {
	let progress = readyProgress();
	let had = new Set<UniqueId>();
	let haul: Haul = { legendary: 0, mythic: 0, pieces: 0 };
	let ends: Partial<Record<Rarity, number>> = {};
	let hauls = new Map<number, Haul>();
	let take = (floor: number, item: Item | null) => {
		if (item === null || !isEquipment(item)) return;
		haul.pieces++;
		if (item.unique === null || (item.rarity !== "legendary" && item.rarity !== "mythic")) return;
		had.add(item.unique);
		haul[item.rarity]++;
		if (haul[item.rarity] === namesOf(item.rarity).length) ends[item.rarity] = floor;
	};
	for (let { bodies, champions, chests, floor, foes, ...holds } of floors) {
		let chance = { level: floor, fortune: luck(floor), taken: () => had };
		let find = (making = {}) =>
			take(floor, findEquipment(seed, progress, { ...chance, ...making }));
		for (let pass = 0; pass < passes; pass++) {
			let isFirst = pass === 0;
			for (let i = 0; i < chests; i++) take(floor, openChest(seed, progress, chance).item);
			for (let i = 0; i < bodies; i++) find({ most: DROPS.most });
			for (let i = 0; i < champions; i++) find({ luck: DROPS.luck.champion });
			if (holds.hasBoss) find({ luck: isFirst ? DROPS.luck.firstBoss : DROPS.luck.boss });
			if (holds.hasVeteran && isFirst) find({ luck: VETERANS.luck, least: VETERANS.least });
			for (let foe of foes) {
				for (let item of spoilsOf(seed, progress, foe, chance)) take(floor, item);
			}
		}
		if (DEPTHS.some((depth) => depth === floor)) hauls.set(floor, { ...haul });
	}
	return { ends, hauls };
}

/** The mean of some numbers. */
function mean(values: ReadonlyArray<number>): number {
	return values.reduce((sum, value) => sum + value, 0) / values.length;
}

/** The chance in a hundred of each rarity with a name on a floor, exactly as the weights have it. */
function exact(level: number, luck: number, fortune: number): string {
	let weights = new Map(rarityWeights({ level, luck, fortune }));
	let all = [...weights.values()].reduce((sum, weight) => sum + weight, 0);
	let share = (rarity: Rarity) => ((100 * (weights.get(rarity) ?? 0)) / all).toFixed(2);
	return `${share("legendary")} / ${share("mythic")}`;
}

/** Prints the whole report. */
function report(): void {
	let { values } = parseArgs({
		options: {
			seeds: { type: "string", default: "200" },
			passes: { type: "string", default: "1" },
			own: { type: "string", default: `${LUCK.level},${LUCK.most}` },
			piece: { type: "string", default: `${EFFECT_AMOUNTS.luck}` },
		},
	});
	let [each = 0, most = 0] = values.own.split(",").map(Number);
	let own: Luck = (floor) => Math.min(most, levelOn(floor) * each);
	let cases: [string, Luck][] = [
		["no luck", () => 0],
		["own", own],
		["own + 3", (floor) => own(floor) + 3 * Number(values.piece)],
		["own + 6", (floor) => own(floor) + MOST_PIECES * Number(values.piece)],
	];
	let seeds = Array.from({ length: Number(values.seeds) }, (_, index) => index + 1);
	let dungeons = seeds.map(holdsOf);
	let passes = Number(values.passes);
	say(`${seeds.length} playthroughs, every floor ${passes} times; names from floor ${LOOT.named}`);
	say(`names: ${namesOf("legendary").length} legendary, ${namesOf("mythic").length} mythic`);
	for (let [name, luck] of cases) {
		let played = seeds.map((seed, index) => play(seed, dungeons[index]!, { luck, passes }));
		let found = DEPTHS.map((depth) => {
			let of = (field: keyof Haul) => mean(played.map(({ hauls }) => hauls.get(depth)![field]));
			let names = `${of("legendary").toFixed(1)} / ${of("mythic").toFixed(1)}`;
			return `floor ${depth}: ${names} of ${Math.round(of("pieces"))}`;
		});
		let out = (["legendary", "mythic"] as const).map((rarity) => {
			let ends = played.flatMap(({ ends }) => ends[rarity] ?? []).sort((a, b) => a - b);
			if (ends.length === 0) return `${rarity} never`;
			let middle = ends[Math.floor(ends.length / 2)];
			return `${rarity} in ${Math.round((100 * ends.length) / seeds.length)}%, floor ${middle}`;
		});
		let chances = DEPTHS.map((depth) => exact(depth, 1, luck(depth)));
		say(`${name}\n  found ${found.join(" · ")}\n  all out: ${out.join(" · ")}`);
		say(`  chance in 100 with a plain source: ${chances.join(" · ")}`);
	}
}

if (import.meta.main) report();
