/**
 * What the golems do that no other monster does: mud that softens and bakes, iron that lightning goes through, and crystal
 * that weapons break and magic hardly touches.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Hit } from "../../combat";
import type { DamageType } from "../../damage";
import type { Foe } from "../../types";
import type { MonsterCraft, StyleCraft } from "../craft";

import { WEAPON_DAMAGE_TYPES } from "../../damage";
import { mindOf } from "../../foes/mind";

import { PRISM } from "./crystal-golem";
import { LOOSE_PLATES } from "./iron-golem";
import { MUD } from "./mud-golem";

/** What the mud of a golem is now, and for how many seconds more. */
const MUD_OF = new WeakMap<Foe, { is: keyof typeof MUD; left: number }>();

/** What the mud of a golem has turned into, or null for plain mud. */
export function mudOf(foe: Foe): keyof typeof MUD | null {
	return MUD_OF.get(foe)?.is ?? null;
}

/** Turns the mud of a golem into something for a while, or back into mud, and draws it so. */
function turn(foe: Foe, is: keyof typeof MUD | null): void {
	let mind = mindOf(foe);
	if (is === null) MUD_OF.delete(foe);
	else MUD_OF.set(foe, { is, left: MUD[is].lasts });
	mind.phase = is === "baked" ? 1 : 0;
	mind.haste = is === null ? 1 : MUD[is].haste;
}

/** What a hit is worth on mud as it is now: a blunt one cracks what fire baked. */
function throughMud(foe: Foe, { damage }: Hit): number {
	let is = mudOf(foe);
	if (is === null) return 1;
	if (is === "baked" && damage === "blunt") {
		turn(foe, null);
		return MUD.baked.blunt;
	}
	return MUD[is].takes;
}

/** Whether a type of damage comes from a weapon. */
function isFromWeapon(damage: DamageType): boolean {
	return WEAPON_DAMAGE_TYPES.some((type) => type === damage);
}

/** The mud golem: soft for a while after water, and hard after fire, which it does not burn with. */
const mud: MonsterCraft = {
	step(_game, foe, seconds) {
		let now = MUD_OF.get(foe);
		if (now === undefined) return false;
		now.left -= seconds;
		if (now.left <= 0) turn(foe, null);
		return false;
	},
	take(_game, foe, hit) {
		let power = hit.power * throughMud(foe, hit);
		if (hit.damage === "water") turn(foe, "soft");
		if (hit.damage !== "fire") return { ...hit, power };
		turn(foe, "baked");
		return { ...hit, power, effects: { ...hit.effects, burn: 0 } };
	},
	land(_game, foe, hit) {
		if (mudOf(foe) !== "baked") return hit;
		return { ...hit, power: hit.power * MUD.baked.harder, effects: { ...hit.effects, slow: 0 } };
	},
};

/** What each one does. */
export const GOLEMS_CRAFT: StyleCraft = {
	monsters: {
		"mud-golem": mud,
		"iron-golem": {
			/** Loosens its plates when lightning goes through them. */
			take(_game, foe, hit) {
				if (hit.damage === "lightning" && foe.shield !== null)
					foe.shield = Math.min(foe.shield, LOOSE_PLATES);
				return hit;
			},
		},
		"crystal-golem": {
			/** Cracks under any weapon and lets little of a spell in. */
			take(_game, _foe, hit) {
				if (hit.damage === undefined || hit.damage === "blunt") return hit;
				let share = isFromWeapon(hit.damage) ? PRISM.weapons : PRISM.magic;
				return { ...hit, power: hit.power * share };
			},
		},
	},
};
