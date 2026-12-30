/**
 * A companion in the dungeon: what one is besides somebody who fights beside the character, with the numbers
 * of their way of fighting and of the weapon they hold.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import { createRandom } from "@sdxc/random";

import type { Companion, FighterForm } from "../allies/state";
import type { Facing, GodId, PersonId, Vector, WeaponKind } from "../types";

import { standAt } from "../allies/state";
import { WEAPONS } from "../balance";
import { isShooting } from "../weapons/moves";

import type { CompanionId, CompanionStyle, CompanionWeapon, Helper } from "./cast";

import { FIGHTS, HOLDS, LIVES, SIGNATURE } from "./balance";
import { DUEL, styleFor } from "./forerunner";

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
	who: CompanionId;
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
	/** Seconds with nobody left to fight, for somebody met in the middle of a fight of their own; missing for a companion. */
	met?: { calm: number };
	/** Seconds left before somebody met below goes on their way, once their fight is over. */
	parting?: number | null;
	/** Decides what they notice and how long they wait, always the same for a trip. */
	random: SeededRandom;
}

/** The numbers of each style, made the first time somebody fights with it. */
const FORMS = new Map<CompanionStyle, FighterForm>();

/** The weapon of the character whose blow reaches as far as one of a companion's. */
function likenessOf(weapon: CompanionWeapon): WeaponKind {
	return weapon === "axe" ? "short-sword" : weapon;
}

/** What somebody fights as. */
function formOf(style: CompanionStyle): FighterForm {
	let { damage, offhand, way, weapon } = style;
	let most = way === "duel" ? DUEL.life : LIVES[way];
	let life = { from: most, to: most };
	let guards = { front: offhand === "shield" ? HOLDS.shield : 1, rest: 1 };
	let shared = { damage, life, guards, isFirm: way === "heavy" };
	let { arc, reach } = WEAPONS[likenessOf(weapon)].chain[0]!;
	if (way === "duel") {
		let shots = isShooting(likenessOf(weapon))
			? { ...FIGHTS.archer, presses: DUEL.presses, chain: undefined }
			: {};
		return { ...shared, reach, arc: Math.max(HOLDS.arc, arc), ...DUEL, life, ...shots };
	}
	let around = way === "heavy" ? SIGNATURE.around : null;
	let signature = { windup: SIGNATURE.windup[way], around };
	let fight = FIGHTS[way];
	if ("shot" in fight) return { ...shared, ...fight, signature, arc: 0 };
	return { ...shared, signature, ...fight, reach, arc: Math.max(HOLDS.arc, arc) };
}

/** A moment between two, by the stream of somebody. */
export function between(random: SeededRandom, { from, to }: { from: number; to: number }): number {
	return from + random.next() * (to - from);
}

/** Somebody hired by a character of a god, at a point of a room, whole and with nobody to fight yet. */
export function createCompanion(
	who: CompanionId,
	at: Vector,
	seed: string,
	god: GodId | null = null,
): Companion {
	let style = styleFor(who, god);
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
