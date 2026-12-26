/**
 * What a spell leaves on the character for a while, such as a weapon that hits harder. It goes with them from
 * room to room, and any rule of the fight can ask whether it is there.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Hero } from "../types";

import type { SpellEffect, SpellId } from "./spells";

/** Something a spell gave the character, with what is left of it. */
export interface Boon {
	spell: SpellId;
	power: number;
	effects: ReadonlySet<SpellEffect>;
	/** Seconds left, and the most it can have. */
	left: number;
	length: number;
	/** How many times it can still act; infinite for one that only time ends. */
	uses: number;
	/** The foes it has already helped against, each of which teaches once. */
	readonly met: Set<number>;
}

/** The character, as far as what they carry goes. */
type Carrier = Pick<Hero, "boons">;

/** What a spell gave the character, while it lasts, or null. */
export function boonOf({ boons = [] }: Carrier, spell: SpellId): Boon | null {
	return boons.find((boon) => boon.spell === spell) ?? null;
}

/** Gives the character something whole, in place of what was left from the same spell. */
export function bestow(hero: Carrier, boon: Omit<Boon, "left" | "met">): void {
	let others = (hero.boons ?? []).filter(({ spell }) => spell !== boon.spell);
	hero.boons = [...others, { ...boon, left: boon.length, met: new Set() }];
}

/** Runs the time of what the character carries, and takes away what has ended or has nothing left to do. */
export function stepBoons(hero: Carrier, seconds: number): void {
	if (hero.boons === undefined || hero.boons.length === 0) return;
	for (let boon of hero.boons) boon.left -= seconds;
	hero.boons = hero.boons.filter(({ left, uses }) => left > 0 && uses > 0);
}

/** Whether the weapon of the character is enchanted right now. */
export function isEnchanted(hero: Carrier): boolean {
	return boonOf(hero, "enchanted-edge") !== null;
}
