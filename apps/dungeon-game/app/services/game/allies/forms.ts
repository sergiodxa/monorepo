/**
 * What a foe is once it rises to fight for the character: its own speed, its shield and each of its own
 * attacks, as an ally would declare them. It all comes from the species, so one added later can rise too.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Move, ShotMove, SlamMove } from "../foes/moves";
import type { Species } from "../foes/species";
import type { FoeSpecies } from "../types";

import { isBoss } from "../foes/bosses";
import { isLone } from "../foes/guardian";
import { SPECIES } from "../foes/species";

import type { AllyData } from "./ally";
import type { AllyKind } from "./kinds/index";

import { RAISES } from "./balance";
import { ALLIES } from "./kinds/index";
import { RAISED } from "./kinds/raised";

/** The attacks an ally can take from a species: all but the calls, since nobody else comes with it, and what hits nobody by itself. */
type Blow = Exclude<Move, { kind: "call" | "poise" }>;

/** The forms of each species, worked out once. */
const FORMS = new Map<FoeSpecies, readonly AllyData[]>();

/** Keeps a number between two. */
function within(value: number, { from, to }: { from: number; to: number }): number {
	return Math.min(to, Math.max(from, value));
}

/** How many hits of an attack a foe that stays where it is takes, more or less. */
function hitsOf(move: Blow): number {
	if (move.kind === "shoot") return (move.times ?? 1) * (1 + ((move.count ?? 1) - 1) * RAISES.fan);
	if (move.kind !== "slam") return 1;
	let each = move.shape === "chase" ? 1 : RAISES.fan;
	return 1 + ((move.count ?? 1) - 1) * each;
}

/** Seconds an attack lasts once its signal is over. */
function lengthOf(move: Blow): number {
	if (move.kind === "shoot") return Math.max(0.2, ((move.times ?? 1) - 1) * (move.gap ?? 0) + 0.05);
	if (move.kind === "slam") return Math.max(0.2, ((move.count ?? 1) - 1) * (move.gap ?? 0) + 0.05);
	return move.kind === "throw" ? 0.2 : move.time;
}

/** What a shot of a foe is in the hands of an ally. */
function shotOf(species: Species, move: ShotMove): AllyData["shot"] {
	return {
		speed: Math.max(RAISES.flies, move.speed),
		radius: 10,
		range: move.range.to + 30,
		spread: move.spread ?? 0,
		keeps: (species.keeps?.near ?? RAISES.keeps) * 0.7,
		holds: false,
		look: move.shot,
		count: move.count ?? 1,
		times: move.times ?? 1,
		gap: move.gap ?? 0,
	};
}

/** Where the blows of a slam land, and when. */
function slamOf({ apart = 24, at, count = 1, gap = 0, radius, shape }: SlamMove) {
	let placed = shape === "swath" ? "line" : (shape ?? "chase");
	return { at, radius, count, gap, apart, shape: placed };
}

/** How far from the one who makes it the last blow of a slam lands, for one that goes out from them. */
function farthestOf(move: SlamMove): number {
	let { apart, count, shape } = slamOf(move);
	if (shape === "line") return apart * count;
	return move.at === "self" && count === 1 ? move.radius : Infinity;
}

/** How near its foe an attack starts from, so its blows get to it. */
function reachOf(move: Blow, least: number): number {
	if (move.kind === "sweep") return move.reach;
	let far = move.kind === "slam" ? farthestOf(move) : Infinity;
	return Math.max(least, Math.min(RAISES.far, move.range.to, far));
}

/**
 * One attack of a species as an ally's. A slow attack hits harder and a quick one softer, and one that lands
 * several times shares its power out, so no species is worth much more than another.
 */
function formOf(species: Species, move: Blow): AllyData {
	let isChained = move.next !== undefined && move.next !== move.id;
	let rest = isChained ? 0.1 : move.rest + species.patience.base;
	let strike = lengthOf(move);
	let pace = (move.windup + strike + rest) / RAISES.cycle;
	let might = Math.sqrt(species.power / RAISES.might) * Math.sqrt(move.power ?? 1);
	let sturdy = within(Math.sqrt((species.life + species.protection) / RAISES.sturdy), RAISES.lives);
	let { life, reach } = RAISED;
	return {
		...RAISED,
		move: move.id,
		from: move.range.from,
		speed: within(species.speed, RAISES.speeds),
		life: { from: life.from * sturdy, to: life.to * sturdy },
		guards: { front: species.shield === undefined ? 1 : RAISES.shield, rest: 1 },
		windup: move.windup,
		strike,
		rest,
		share: within((pace * might) / hitsOf(move), RAISES.shares),
		reach: reachOf(move, reach),
		...(move.effects === undefined ? {} : { carries: move.effects }),
		...(move.kind === "sweep" ? { arc: move.arc } : { presses: 0 }),
		...(move.kind === "shoot" ? { shot: shotOf(species, move)! } : {}),
		...(move.kind === "run" ? { runs: { speed: move.speed, touch: move.touch ?? 14 } } : {}),
		...(move.kind === "slam" ? { slams: slamOf(move) } : {}),
		...(move.kind === "throw"
			? { slams: { at: "hero", radius: move.radius, count: 1, gap: 0, apart: 24, shape: "chase" } }
			: {}),
		...(move.kind === "dive" ? { dives: { radius: move.radius } } : {}),
	};
}

/** The attacks of a species as an ally's, in the order it uses them. */
export function formsOf(name: FoeSpecies): readonly AllyData[] {
	let known = FORMS.get(name);
	if (known !== undefined) return known;
	let species: Species = SPECIES[name];
	let forms = species.moves.flatMap((move) => {
		if (move.kind === "call" || move.kind === "poise") return [];
		return move.kind === "dive" && move.radius === 0 ? [] : [formOf(species, move)];
	});
	FORMS.set(name, forms);
	return forms;
}

/** Whether a species can rise: never a boss or one of those there is a single one of, and only one that attacks. */
export function canRise(species: FoeSpecies): boolean {
	return (
		!isBoss(species) &&
		!isLone(species) &&
		SPECIES[species].power > 0 &&
		formsOf(species).length > 0
	);
}

/** The attacks an ally declares: its own numbers, and each of the others over them. */
function ownForms({ also = [], ...own }: AllyData): readonly AllyData[] {
	let { shot: _shot, ...rest } = own;
	return [own, ...also.map((other) => ({ ...rest, ...other }))];
}

/** Everything an ally fights as: its own attacks, or those of the species it was. */
export function numbersOf(kind: AllyKind, species: FoeSpecies | null): readonly AllyData[] {
	if (species === null || !canRise(species)) return ownForms(ALLIES[kind]);
	return formsOf(species);
}
