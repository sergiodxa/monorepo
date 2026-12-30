/**
 * The dungeon from top to bottom: which stratum each floor is in, how much its rule is felt there, and
 * what every floor holds by its depth alone. The seed decides the order of the strata.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";

import type { DragonColor } from "../styles/dragons/colors";

import { CAMP_EVERY } from "../balance";
import { DRAGON_COLORS } from "../styles/dragons/colors";

import type { Stratum, StratumId, StyleId, WorldProgress } from "./types";

import { DEPTHS, HARSHNESS } from "./balance";
import { LAIR_STYLE, STRATA, STYLES_OF, wornIn } from "./types";

/** The part of a playthrough's memory that decides its strata. */
export type Charted = Pick<WorldProgress, "charted"> &
	Partial<Pick<WorldProgress, "bosses" | "branched" | "squared">>;

/** A playthrough that has seen nothing of the dungeon. */
const UNCHARTED: Charted = { charted: 0 };

/** Whether a floor keeps the rooms it had when the whole dungeon was caves. */
export function isCharted({ charted }: Charted, floor: number): boolean {
	return floor <= (charted ?? 0);
}

/** Whether the rooms of a floor can have any shape and size, as those of a floor the playthrough had not seen before them. */
export function isShaped({ squared }: Pick<Charted, "squared">, floor: number): boolean {
	return floor > (squared ?? 0) && !isThreshold(floor) && !isCity(floor);
}

/** Whether some branches of a floor come back by another way, as on those the playthrough had not seen before they did. */
export function isLooped({ branched }: Pick<Charted, "branched">, floor: number): boolean {
	return floor > (branched ?? 0) && !isThreshold(floor) && !isCity(floor);
}

/**
 * The strata of floors 1 to 75, in the seed's order. The caves come first for a playthrough that had
 * already seen them there.
 */
export function strataOf(seed: number, world: Charted = UNCHARTED): StratumId[] {
	let order = createRandom(seed).derive("strata").shuffle(STRATA);
	if (!isCharted(world, 1)) return order;
	return ["caves", ...order.filter((id) => id !== "caves")];
}

/** Two different rules for each stratum of the Abyss, never the pair of the one before. */
function rulesBelow(seed: number, index: number): StratumId[] {
	let before = "";
	let rules: StratumId[] = [];
	for (let depth = STRATA.length; depth <= index; depth++) {
		let random = createRandom(seed).derive(`abyss-${depth}`);
		do rules = random.shuffle(STRATA).slice(0, 2);
		while ([...rules].sort().join() === before);
		before = [...rules].sort().join();
	}
	return rules;
}

/** Which of the runs of three floors a floor is in, counted from 0. */
function runOf(floor: number): number {
	return Math.floor((floor - 1) / DEPTHS.style);
}

/**
 * The style of each run of three floors of the Abyss: one of those of its two rules, never the one of the
 * run before.
 */
function styleBelow(seed: number, floor: number, world: Charted): StyleId {
	let style: StyleId = STYLES_OF[strataOf(seed, world).at(-1)!].at(-1)!;
	let perStratum = DEPTHS.stratum / DEPTHS.style;
	let rules: StratumId[] = [];
	for (let run = runOf(DEPTHS.last + 1); run <= runOf(floor); run++) {
		if (run % perStratum === 0) rules = rulesBelow(seed, run / perStratum);
		let before: StyleId = style;
		let others: StyleId[] = rules.flatMap(wornIn).filter((id) => id !== before);
		style = createRandom(seed).derive(`style-abyss-${run}`).pick(others);
	}
	return style;
}

/**
 * The lair of the dragons of a stratum of the Abyss: which of its runs of three floors it takes, always before the one
 * with the boss, and the color of the dragons that live in it.
 */
function lairIn(seed: number, index: number): { run: number; dragons: DragonColor } {
	let random = createRandom(seed).derive(`lair-${index}`);
	let runs = DEPTHS.stratum / DEPTHS.style;
	return { run: index * runs + random.int(0, runs - 2), dragons: random.pick(DRAGON_COLORS) };
}

/** The strata whose boss has fallen at least once in a playthrough. */
function fallenOf(seed: number, world: Charted): StratumId[] {
	let beaten = new Set(world.bosses?.map(({ floor }) => floor));
	if (beaten.size === 0) return [];
	return strataOf(seed, world).filter((_, index) => beaten.has((index + 1) * DEPTHS.stratum - 1));
}

/** The stratum a floor is in. A floor charted as caves stays one, dressed as its place in them asks. */
export function stratumOf(seed: number, floor: number, world: Charted = UNCHARTED): Stratum {
	let index = Math.floor((floor - 1) / DEPTHS.stratum);
	let from = index * DEPTHS.stratum + 1;
	let fallen = fallenOf(seed, world);
	let place = { index, from, to: from + DEPTHS.stratum - 1, fallen };
	if (isCharted(world, floor)) return { ...stratumAt("caves", index, floor), fallen };
	let id = strataOf(seed, world)[index];
	if (id === undefined) {
		let below = { ...place, id: "abyss", rules: rulesBelow(seed, index) } as const;
		let { dragons, run } = lairIn(seed, index);
		if (run === runOf(floor)) return { ...below, style: LAIR_STYLE, dragons };
		return { ...below, style: styleBelow(seed, floor, world) };
	}
	return { ...stratumAt(id, index, floor), fallen };
}

/** The style of a run of floors of a stratum, or the one before it while its own is being made. */
function styleOn(id: StratumId, run: number): StyleId {
	let worn = wornIn(id);
	let known: ReadonlyArray<StyleId> = STYLES_OF[id].slice(0, run + 1);
	return known.filter((style) => worn.includes(style)).at(-1) ?? id;
}

/**
 * One of the five strata as a floor of it sees it, at one of the places the seed can give it, with everybody who can
 * ever live there.
 */
export function stratumAt(id: StratumId, index: number, floor: number): Stratum {
	let from = index * DEPTHS.stratum + 1;
	let style = styleOn(id, Math.floor((floor - from) / DEPTHS.style));
	return { index, id, rules: [id], style, from, to: from + DEPTHS.stratum - 1, fallen: STRATA };
}

/** The first and the last floor of the three with one style around a floor. */
export function styleSpan(floor: number): { from: number; to: number } {
	let from = runOf(floor) * DEPTHS.style + 1;
	return { from, to: from + DEPTHS.style - 1 };
}

/** The stratum of a style, which gives it its rule. The lair of the dragons stands on the ground of the forge. */
export function stratumOfStyle(style: StyleId): StratumId {
	return STRATA.find((id) => STYLES_OF[id].some((one) => one === style)) ?? "forge";
}

/**
 * The stratum below the one a floor is in, which the Guild tells so the character can prepare. On a
 * charted floor it is the next one that looks different.
 */
export function nextStratum(seed: number, floor: number, world: Charted = UNCHARTED): Stratum {
	let { to } = stratumOf(seed, floor, world);
	return stratumOf(seed, Math.max(to, world.charted ?? 0) + 1, world);
}

/** How much the rules are felt on a floor: barely on the first stratum, fully on floor 75. */
export function harshnessOf(floor: number): number {
	let { first, last, most, near, perAbyss } = HARSHNESS;
	let { last: end, stratum } = DEPTHS;
	if (floor <= stratum) return first + ((near - first) * (floor - 1)) / (stratum - 1);
	if (floor <= end) return near + ((last - near) * (floor - stratum)) / (end - stratum);
	return Math.min(most, last + (floor - end) * perAbyss);
}

/** Whether a floor is the one where the door of the Abyss is. */
export function isThreshold(floor: number): boolean {
	return floor === DEPTHS.last;
}

/** Whether a floor opens on a camp. */
export function hasCamp(floor: number): boolean {
	return floor % CAMP_EVERY === 0;
}

/** Whether a whole floor is a city. */
export function isCity(floor: number): boolean {
	return floor > 0 && floor % DEPTHS.stratum === 0 && !isThreshold(floor);
}

/** Whether a floor opens on a safe zone. */
export function hasSafeZone(floor: number): boolean {
	return floor % DEPTHS.safeEvery === 0 && floor % DEPTHS.stratum !== 0;
}

/** Whether a boss guards the stairs of a floor: the one before each city, and before the door. */
export function hasBoss(floor: number): boolean {
	return floor % DEPTHS.stratum === DEPTHS.stratum - 1;
}
