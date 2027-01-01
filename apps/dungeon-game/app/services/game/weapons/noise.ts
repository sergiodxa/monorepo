/**
 * How far away the character is heard, which is what wakes the foes that notice by ear. Standing or
 * walking in light armor is almost silent; running, heavy armor and heavy weapons carry.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { HeroAction } from "../types";

import { isBurdened } from "../gear";
import { TRAITS } from "../mounts/balance";
import { riddenBy } from "../mounts/riding";

import type { Fighting } from "./moves";

import { blowOf } from "./hands";
import { isShooting, MOVES } from "./moves";

/** How far each thing is heard, in art pixels. Heavy armor adds to every step. */
export const NOISE = {
	still: 14,
	walk: 19,
	run: 80,
	dodge: 34,
	heavy: { walk: 24, run: 34, dodge: 40 },
} as const;

/** How far a hit with each weapon is heard, and the swing that begins a charged one. */
export const HITS: Readonly<Record<Fighting, number>> = {
	dagger: 46,
	"short-sword": 66,
	"long-sword": 80,
	"heavy-sword": 105,
	hammer: 125,
	spear: 72,
	bow: 42,
	cestus: 58,
	staff: 64,
	scepter: 62,
	trident: 76,
	sling: 48,
	chakram: 54,
	fists: 50,
};

/** How far away the character is heard right now, after its skills, the pieces it wears and the floor under it. */
export function noiseOf(game: Game): number {
	return loudnessOf(game) * game.effects.noise * game.conditions.noise;
}

/**
 * Whether a blow is already in the air. It is heard from then on, so a foe caught by surprise is hit
 * before it can turn.
 */
function isCutting(action: HeroAction): action is HeroAction & { kind: "swing" | "spin" } {
	if (action.kind !== "swing" && action.kind !== "spin") return false;
	if (isShooting(action.weapon)) return true;
	let blow = action.kind === "spin" ? MOVES[action.weapon].charged : blowOf(action);
	return blow === null || action.time >= blow.time * blow.edge.from;
}

/** How far what the character is doing carries. */
function loudnessOf(game: Game): number {
	let { hero, progress, running } = game;
	let { action } = hero;
	if (isCutting(action)) return HITS[action.weapon];
	let isHeavy = isBurdened(progress.gear);
	if (action.kind === "dodge" || action.kind === "ram")
		return NOISE.dodge + (isHeavy ? NOISE.heavy.dodge : 0);
	if (!hero.moving) return NOISE.still;
	let gait: "run" | "walk" = running ? "run" : "walk";
	let mount = riddenBy(hero);
	if (mount !== null) return TRAITS[mount.kind].heard[gait];
	return NOISE[gait] + (isHeavy ? NOISE.heavy[gait] : 0);
}
