/**
 * Fights that begin with a foe already on top of the character, for the reports of balance: the same
 * characters, foes and seeds with one spell or another, so what changes is how each answers without time to
 * prepare.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SpellId, SpellRank } from "../services/game/magic/spells";
import type { FoeSpecies } from "../services/game/types";

import { calledBy } from "../services/game/allies/kinds/index";
import { plainWeapon } from "../services/game/gear";
import { SPELLBOOK, SPELLS } from "../services/game/magic/spells";

import { createFight } from "./foes";
import { Player } from "./player";

/** The seconds after the start that count as being caught. */
export const CAUGHT = 6;

/** Who is caught: a fighter with a sword who also casts, or somebody who only casts. */
export type Caught = "caster" | "fighter";

/** A moment of a playthrough to be caught in, with the level of the spell and what practice has given. */
export interface Moment {
	floor: number;
	level: number;
	magic: number;
}

/** When spells of each rank are first at home. */
export const MOMENTS: Readonly<Record<Exclude<SpellRank, "ancestral">, Moment>> = {
	basic: { floor: 5, level: 10, magic: 100 },
	advanced: { floor: 15, level: 12, magic: 250 },
	superior: { floor: 30, level: 20, magic: 600 },
};

/** How a fight with some spells went. */
export interface Outcome {
	won: boolean;
	seconds: number;
	wounds: number;
	/** The wounds of the first moments. */
	caught: number;
}

/** Foes of every part of the dungeon, so no element has the better half. */
const BRUTES: ReadonlyArray<FoeSpecies> = [
	"skeleton",
	"wolf",
	"goblin",
	"crab",
	"salamander",
	"wight",
];

/** The spells of a rank that hurt, which is every one that is worth casting at somebody close. */
export function strikesOf(rank: SpellRank): SpellId[] {
	let calms = new Set<SpellId>(["healing", "mist"]);
	return SPELLS.filter((spell) => {
		return SPELLBOOK[spell].rank === rank && calledBy(spell) === null && !calms.has(spell);
	});
}

/**
 * Has somebody clumsy fight three strong foes, the first of them within 40 pixels as the fight begins.
 */
export function ambush(
	spells: ReadonlyArray<SpellId>,
	{ floor, level, magic }: Moment,
	who: Caught,
	seed: number,
): Outcome {
	let turn = seed * 2.399;
	let fighters = [
		{ far: 26 + (seed % 12), at: turn },
		{ far: 62, at: turn + 1.1 },
		{ far: 74, at: turn - 1.3 },
	].map(({ at, far }, index) => ({
		species: BRUTES[(seed + index * 2) % BRUTES.length]!,
		strong: true,
		at: { x: 160 + Math.cos(at) * far, y: 116 + Math.sin(at) * far * 0.7 },
	}));
	let game = createFight(fighters, { at: { x: 160, y: 116 }, awake: true, floor, seed });
	game.progress.attributes.magic = magic;
	spells.forEach((spell, slot) => {
		game.progress.magic.slots[slot] = { spell, level, uses: 0 };
	});
	if (who === "caster") {
		game.progress.gear.right = plainWeapon("staff", "wood", "staff");
		game.progress.gear.left = null;
	}
	game.magic.rest(game.magicStats);
	let player = new Player(game, "clumsy", seed);
	player.isCaster = who === "caster";
	let caught = 0;
	let wounds = 0;
	player.onEvent = ({ kind }) => {
		if (kind !== "wounded") return;
		wounds++;
		if (player.time <= CAUGHT) caught++;
	};
	let won = player.fight(60);
	return { won, seconds: player.time, wounds, caught };
}
