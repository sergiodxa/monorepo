/**
 * How a slime king comes apart: what each blow takes off it falls around it as small slimes of its own color,
 * and it is as large, as slow and as strong as what is left of it. It is whole again when the character returns.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { MonsterCraft } from "../styles/craft";
import type { SlimeSpecies } from "../styles/slimes/species";
import type { Foe } from "../types";
import type { StyleId } from "../world/types";

import { split } from "../foes/falls";
import { mindOf } from "../foes/mind";
import { barOf } from "../foes/state";
import { SLIME_OF } from "../styles/slimes/groups";

import { COURT, MELTING } from "./balance";

/** What was left of the bar of each one at the last step, and the share of it that has not fallen as slimes yet. */
const WORN = new WeakMap<Foe, { share: number; owed: number }>();

/** The slime a king of a style is made of. */
export function variantOf(style: StyleId | undefined): SlimeSpecies {
	return (style === undefined ? undefined : SLIME_OF[style]) ?? "slime";
}

/** Has a slime king be of a variant, and as large as a share of the largest one. */
export function shape(foe: Foe, variant: SlimeSpecies, girth = 1): Foe {
	foe.slime = { variant, girth, size: 1 };
	resize(foe);
	return foe;
}

/** Makes a slime king as large, as quick and as strong as what is left of its bar. */
export function resize(foe: Foe): void {
	if (foe.slime === undefined) return;
	let share = barOf(foe) ?? 1;
	let { largest, least, power, speed } = MELTING;
	let mind = mindOf(foe);
	foe.slime.size = least + (largest * foe.slime.girth - least) * share;
	mind.haste = 1 + (speed - 1) * (1 - share);
	mind.force = 1 + (power - 1) * (1 - share);
}

/** Lets fall what the last blows took off it, while there is room for more slimes. */
function shed(game: Game, foe: Foe): void {
	let share = barOf(foe) ?? 1;
	let worn = WORN.get(foe) ?? { share: 1, owed: 0 };
	let owed = worn.owed + Math.max(0, worn.share - share);
	let { each, least, most } = MELTING.sheds;
	WORN.set(foe, { share, owed: owed >= least ? 0 : owed });
	if (owed < least || foe.slime === undefined) return;
	let { room } = game;
	let before = room.foes.length;
	let count = Math.min(most, Math.max(1, Math.round(owed / each)), COURT.most - (before - 1));
	if (count <= 0) return;
	split(game, foe, count, {
		species: foe.slime.variant,
		apart: MELTING.apart * foe.slime.size,
	});
	for (let slime of room.foes.slice(before)) slime.serves = true;
}

/** What a slime king does that no other foe does. */
export const MELTING_CRAFT: MonsterCraft = {
	/** Sheds what it has lost, and has the ring of its leap as wide as it is. */
	step(game, foe) {
		shed(game, foe);
		resize(foe);
		let { size = 1 } = foe.slime ?? {};
		for (let mark of mindOf(foe).marks) {
			if (mark.kind === "slam")
				mark.radius = Math.max(MELTING.ring.least, MELTING.ring.each * size);
		}
		return false;
	},
	/** Finds it whole, whatever it had lost the last time. */
	meet(_game, foe) {
		let mind = mindOf(foe);
		foe.life = mind.whole;
		foe.armor.condition = 1;
		foe.action = { kind: "idle", time: 0 };
		Object.assign(mind, { phase: 0, life: foe.life, condition: 1, turning: false, hidden: false });
		mind.marks = [];
		mind.cooldowns.clear();
		WORN.delete(foe);
		resize(foe);
	},
};
