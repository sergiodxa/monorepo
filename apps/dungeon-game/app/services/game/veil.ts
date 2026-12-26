/**
 * The invisibility of the character: how long it lasts, how it hides them from the foes, and the first hit,
 * which ends it and carries its strength. The player sees their own character all along.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "./engine";
import type { Cast } from "./magic/field";
import type { SpellId } from "./magic/spells";
import type { Foe, Hero } from "./types";

import { mindOf } from "./foes/mind";
import { isAwake, isBeaten } from "./foes/state";
import { isGreat } from "./foes/stray";
import { VEIL } from "./magic/branches/illusion/balance";
import { SPELLBOOK } from "./magic/spells";

/** A character nobody sees. */
export interface Veil {
	/** Seconds left of it, and all it had, for the page to show how much is gone. */
	left: number;
	length: number;
	/** The number of its cast: the spells cast before it leave it as it is. */
	cast: number;
	/** The spell that hides them. */
	spell: SpellId;
	/** What the hit that ends it adds: its power, the life it takes, and the seconds it leaves a foe open. */
	power: number;
	bite: number;
	stun: number;
	/** Whether that hit bursts over the foes around. */
	bursts: boolean;
	/** Whether it has already fooled somebody, which practises its spell once. */
	hasFooled: boolean;
}

/** Whether the character goes unseen right now. */
export function isVeiled({ veil }: Pick<Hero, "veil">): boolean {
	return veil !== undefined && veil !== null;
}

/** Hides the character for as long as a cast lasts, in place of what was left of another one. */
export function veilHero(
	{ hero }: Game,
	{ effects, lasts = 1, number = 0, power, spell }: Cast,
): void {
	let length = VEIL.time * (effects.has("endure") ? VEIL.endures : 1) * lasts;
	hero.veil = {
		left: length,
		length,
		cast: number,
		spell,
		power,
		bite: SPELLBOOK[spell].numbers.bite,
		stun: effects.has("stun") ? VEIL.stun : 0,
		bursts: effects.has("explode"),
		hasFooled: false,
	};
}

/** Runs the invisibility out, and practises its spell the first time it hides them from somebody awake. */
export function stepVeil(game: Game, seconds: number): void {
	let { hero, room } = game;
	let { veil } = hero;
	if (veil === undefined || veil === null) return;
	if (!veil.hasFooled && room.foes.some(isAwake)) {
		veil.hasFooled = true;
		game.magic.practise(veil.spell);
	}
	veil.left -= seconds;
	if (veil.left <= 0) unveil(game);
}

/** Shows the character again. */
function unveil(game: Game): void {
	game.hero.veil = null;
	game.emit("unveiled", game.hero);
}

/**
 * Ends the invisibility with a hit of the character, and answers what it adds to that one, or null when they
 * were in sight. Whoever is awake takes a moment to find them again, save the great foes. A spell that was in the room before
 * it, by the number of its `cast`, leaves it as it is.
 */
export function strikeUnseen(game: Game, foe: Foe, cast = Infinity): Veil | null {
	let { veil } = game.hero;
	if (veil === undefined || veil === null || cast <= veil.cast) return null;
	unveil(game);
	for (let other of game.room.foes) {
		if (!isAwake(other) || isBeaten(other) || isGreat(other)) continue;
		let mind = mindOf(other);
		mind.lost = Math.max(mind.lost, VEIL.gropes);
	}
	if (veil.bursts) game.emit("unveiled", foe);
	return veil;
}
