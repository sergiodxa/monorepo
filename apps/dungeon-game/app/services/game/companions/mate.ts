/**
 * A companion in the dungeon: what one is besides somebody who fights beside the character, with the numbers
 * of their way of fighting and of the weapon they hold.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import { createRandom } from "@sdxc/random";

import type { Companion, CompanionForm } from "../allies/state";
import type { GuildmateId } from "../guildmates/cast";
import type { Facing, PersonId, Vector, WeaponKind } from "../types";

import { standAt } from "../allies/state";
import { WEAPONS } from "../balance";

import type { CompanionStyle, CompanionWeapon, Helper } from "./cast";

import { FIGHTS, HOLDS, LIVES, SIGNATURE } from "./balance";
import { COMPANIONS } from "./cast";

/** The one a caller calls, which goes for their foes and comes back. Nothing reaches it. */
export interface HelperAt extends Vector {
	kind: Helper;
	facing: Facing;
	/** Pixels it has moved, for its steps. */
	walked: number;
}

/** What whoever walks beside the character on their own feet has, whether they fight or not. */
export interface Bond {
	who: PersonId;
	/** Whether the character already helped them up on this trip. */
	wasHelped: boolean;
}

/** What makes somebody a companion. */
export interface Mate extends Bond {
	who: GuildmateId;
	style: CompanionStyle;
	/** Seconds until their signature move is ready, and whether what they do now is that. */
	waits: number;
	isSigning: boolean;
	/** Whether they stand behind their shield, waiting for a blow. */
	isBraced: boolean;
	/** Seconds until they can roll again, and the ones they have been getting behind their foe. */
	winded: number;
	flanked: number;
	/** The dangers of this room they have come across, and whether they saw each one. */
	seen: Map<object | string, boolean>;
	helper: HelperAt | null;
	/** Decides what they notice and how long they wait, always the same for a trip. */
	random: SeededRandom;
}

/** The numbers of each style, made the first time somebody fights with it. */
const FORMS = new Map<CompanionStyle, CompanionForm>();

/** The weapon of the character whose blow reaches as far as one of a companion's. */
function likenessOf(weapon: CompanionWeapon): WeaponKind {
	return weapon === "axe" ? "short-sword" : weapon;
}

/** What somebody fights as. */
function formOf(style: CompanionStyle): CompanionForm {
	let { damage, offhand, way, weapon } = style;
	let life = { from: LIVES[way], to: LIVES[way] };
	let guards = { front: offhand === "shield" ? HOLDS.shield : 1, rest: 1 };
	let shared = { damage, life, guards, isFirm: way === "heavy" };
	let fight = FIGHTS[way];
	if ("shot" in fight) return { ...shared, ...fight, arc: 0 };
	let { arc, reach } = WEAPONS[likenessOf(weapon)].chain[0]!;
	return { ...shared, ...fight, reach, arc: Math.max(HOLDS.arc, arc) };
}

/** A moment between two, by the stream of somebody. */
export function between(random: SeededRandom, { from, to }: { from: number; to: number }): number {
	return from + random.next() * (to - from);
}

/** Somebody hired, at a point of a room, whole and with nobody to fight yet. */
export function createCompanion(who: GuildmateId, at: Vector, seed: string): Companion {
	let style = COMPANIONS[who];
	let form = FORMS.get(style) ?? formOf(style);
	FORMS.set(style, form);
	let random = createRandom(`${seed}/companion/${who}`);
	let { helper } = style;
	return {
		...standAt(at),
		kind: "companion",
		species: null,
		form,
		mate: {
			who,
			style,
			waits: between(random, SIGNATURE.first),
			isSigning: false,
			isBraced: false,
			wasHelped: false,
			winded: 0,
			flanked: 0,
			seen: new Map(),
			helper:
				helper === undefined ? null : { kind: helper, x: at.x, y: at.y, facing: "down", walked: 0 },
			random,
		},
	};
}

/** Has a companion begin in a new room beside the character, with their helper by them and nothing seen yet. */
export function settle(mate: Mate, { x, y }: Vector): void {
	mate.seen.clear();
	mate.isSigning = false;
	mate.flanked = 0;
	mate.waits = Math.max(mate.waits, SIGNATURE.first.from);
	if (mate.helper !== null) Object.assign(mate.helper, { x, y });
}
