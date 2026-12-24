/**
 * The yard behind the character's home: inside it the weapons and the spells come out, on a dummy that
 * takes every hit and teaches nothing. What is spent there comes back on the way out.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import type { Game } from "./engine";
import type { SpellWorld } from "./magic/field";
import type { Controls, Foe, Room, Vector } from "./types";

import { FIXED_STEP, YARD } from "./balance";
import { stepMagic } from "./casting";
import { directionTo } from "./combat";
import { TILE } from "./floor";
import { stepArrows } from "./foes";
import { createFoe } from "./foes/create";
import { stepHero } from "./hero";
import { stageOf } from "./homes";
import { stepPeople } from "./people";
import { dummySpot, yardAt } from "./town";

/** The last hit of each dummy: the seconds since it landed, and the way it pushed. */
const HIT = new WeakMap<Foe, { time: number; push: Vector }>();

/** What the character had when they came into the yard, to give it back. */
export interface Practice {
	mana: number;
}

/** Stands the dummy in the yard of a town whose home has one. */
export function raiseDummy(town: Room): void {
	let spot = dummySpot(stageOf(town));
	if (spot === null) return;
	town.foes = [{ ...createFoe(0, "skeleton", spot), isDummy: true }];
}

/** Whether a point of the town is inside the yard. */
function isInYard(town: Room, { x, y }: Vector): boolean {
	let yard = yardAt(stageOf(town));
	if (yard === null) return false;
	let [across, along] = [x / TILE - yard.column, y / TILE - yard.row];
	return across >= 0 && across < yard.columns && along >= 0 && along < yard.rows;
}

/** Takes the weapons out at the way into the yard, and puts them away past it, once no blow is under way. */
export function watchYard(game: Game): void {
	let { hero, magic, place, practice, room } = game;
	let isInside = place === "town" && isInYard(room, hero);
	if (isInside && practice === null) game.practice = { mana: magic.mana };
	else if (!isInside && hero.action.kind === "free") endPractice(game);
}

/** Ends the practice, which leaves nothing in the air and the mana as it was. */
export function endPractice(game: Game): void {
	if (game.practice === null) return;
	game.arrows = [];
	game.magic.leave();
	game.magic.mana = game.practice.mana;
	game.hero.guard = null;
	game.practice = null;
}

/** A step of practice: everything of a fight but the belt, which stays closed so nothing is wasted. */
export function stepPractice(
	game: Game,
	{ controls, presses }: { controls: Controls; presses: Parameters<typeof stepHero>[2] },
	{ spells, strolls }: { spells: SpellWorld; strolls: SeededRandom },
): void {
	game.aim.step(controls.aim, FIXED_STEP);
	stepHero(game, { ...controls, item: false }, { ...presses, item: false }, FIXED_STEP);
	stepMagic(game, spells, controls);
	stepArrows(game, FIXED_STEP);
	stepPeople(game, strolls, FIXED_STEP);
	for (let foe of game.room.foes) {
		let hit = HIT.get(foe);
		if (hit !== undefined) hit.time += FIXED_STEP;
	}
}

/**
 * Lands a hit on the dummy, which sways and stays where it is. One that comes from every side at once
 * pushes it away from the character.
 */
export function hitDummy(game: Game, dummy: Foe, { x, y }: Vector): void {
	let push = x === 0 && y === 0 ? directionTo(game.hero, dummy) : { x, y };
	HIT.set(dummy, { time: 0, push });
	game.emit("dummy", dummy);
}

/** The last hit of the dummy of a room, or undefined before any. */
function lastHit({ room }: Pick<Game, "room">): { time: number; push: Vector } | undefined {
	let dummy = room.foes.find(({ isDummy }) => isDummy === true);
	return dummy === undefined ? undefined : HIT.get(dummy);
}

/** The way the last hit pushed the dummy, of any length, or null before any. */
export function dummyPush(game: Pick<Game, "room">): Vector | null {
	return lastHit(game)?.push ?? null;
}

/** How the dummy stands: 0 still, 1 just hit, and 2 coming back. */
export function dummyMoment(game: Pick<Game, "room">): 0 | 1 | 2 {
	let time = lastHit(game)?.time ?? Infinity;
	if (time < YARD.sways) return 1;
	return time < YARD.sways + YARD.returns ? 2 : 0;
}
