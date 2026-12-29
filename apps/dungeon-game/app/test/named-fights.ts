/**
 * Fights for the tests of the pieces with a name: a character with one of them in use, in front of a foe that
 * stands still, and what it takes to compare the piece with the same one without its name.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect } from "vitest";

import type { AllyKind } from "../services/game/allies/kinds/index";
import type { Game } from "../services/game/engine";
import type { SpellId } from "../services/game/magic/spells";
import type {
	Controls,
	Equipment,
	Foe,
	FoeSpecies,
	Hand,
	UniqueId,
	Vector,
} from "../services/game/types";

import { createAlly } from "../services/game/allies/state";
import { mindOf } from "../services/game/foes/mind";
import { turningPointOf } from "../services/game/foes/state";
import { SPELLBOOK } from "../services/game/magic/spells";

import { createFight, run } from "./foes";
import { pieceNamed, unnamed, wearing } from "./named";

/** Where the character and the foe in front of it stand in every fight of this file. */
export const HERO = { x: 160, y: 125 };
export const AHEAD = { x: 160, y: 107 };

/** What a fight of this file has besides the piece. */
export interface Setting {
	species?: FoeSpecies;
	/** Where other foes like the first one stand. */
	others?: ReadonlyArray<Vector>;
	spell?: SpellId;
	level?: number;
}

/** Leaves a foe standing where it is, with no armor and more life than any test takes. */
export function still(foe: Foe): void {
	foe.shield = null;
	foe.armor = { protection: 0, condition: 0 };
	foe.life = 500;
	foe.action = { kind: "rest", time: 0, length: 99 };
}

/** A character with a piece in use in front of a foe that stands still. */
export function fight(
	piece: Equipment,
	{ level = 1, others = [], species = "skeleton", spell }: Setting = {},
): { foe: Foe; game: Game; rest: Foe[] } {
	let fighters = [AHEAD, ...others].map((at) => ({ species, at }));
	let game = createFight(fighters, { at: HERO, awake: true });
	Object.assign(game.progress.gear, wearing(piece));
	if (spell !== undefined) game.progress.magic.slots[0] = { spell, level, uses: 0 };
	for (let foe of game.room.foes) still(foe);
	game.hero.stamina = 60;
	let [foe, ...rest] = game.room.foes;
	return { foe: foe!, game, rest };
}

/** Presses an attack once, and lets it end. */
export function tap(game: Game, hand: Hand = "right", seconds = 0.4): void {
	run(game, 0.05, { controls: { [hand]: true } });
	run(game, seconds);
}

/** Casts the spell of the first button, and lets it land. */
export function cast(game: Game, seconds = 0.6): void {
	game.magic.mana = 40;
	let [slot] = game.progress.magic.slots;
	run(game, SPELLBOOK[slot!.spell].numbers.chant + 0.05, { controls: { spells: [true] } });
	run(game, seconds);
}

/** The power that reaches a foe from what is done in a fight, told by a boss, whose bar loses it in proportion. */
export function lost(
	piece: Equipment,
	act: (game: Game, boss: Foe) => void,
	setting: Setting = {},
): number {
	let { foe, game } = fight(piece, { ...setting, species: "talos" });
	mindOf(foe).phase = mindOf(foe).second;
	mindOf(foe).toughness = 90;
	mindOf(foe).protection = 0;
	foe.life = turningPointOf(foe) - 0.01;
	let before = foe.life;
	act(game, foe);
	return before - foe.life;
}

/** How many times harder a piece hits than the same one without its name. */
export function gain(
	unique: UniqueId,
	act: (game: Game, boss: Foe) => void,
	setting?: Setting,
): number {
	return lost(pieceNamed(unique), act, setting) / lost(unnamed(unique), act, setting);
}

/** Rolls through an attack and lands at the foot of the foe. */
export function evade(game: Game): void {
	run(game, 0.05, { controls: { dodge: true, move: { x: 1, y: 0 } } });
	game.strikeHero({ power: 5, direction: { x: 0, y: 1 } });
	run(game, 1, { until: () => game.hero.action.kind === "free" });
	Object.assign(game.hero, HERO, { facing: "up" });
}

/** Holds the shield or the weapon up, and takes a hit from the front. */
export function guard(
	game: Game,
	time: "early" | "late",
	controls: Partial<Controls> = { left: true },
): void {
	game.hero.facing = "up";
	run(game, time === "early" ? 0.05 : 0.6, { controls });
	game.strikeHero({ power: 2, direction: { x: 0, y: 1 } });
}

/** Takes a hit that nothing stops. */
export function wounded(game: Game): void {
	game.hero.safe = 0;
	game.strikeHero({ power: 999, direction: { x: 0, y: 1 } });
}

/** Brings a foe down with one more hit of the weapon, or with a spell. */
export function fell(game: Game, foe: Foe, act: (game: Game) => void = tap): void {
	foe.life = 0.01;
	act(game);
	expect(foe.life).toBeLessThanOrEqual(0);
}

/** Sets an ally beside the foe, ready to hit it. */
export function ally(game: Game, kind: AllyKind = "warrior") {
	let one = createAlly(kind, { x: 160, y: 118 }, { level: 1 });
	one.action = { kind: "free", time: 0 };
	game.allies.push(one);
	return one;
}
