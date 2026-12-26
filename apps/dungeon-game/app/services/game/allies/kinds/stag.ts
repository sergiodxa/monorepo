/**
 * The white stag, the ancestral animal of nature: it stays near the character, strengthens the others of the
 * branch and gives mana back, and lowers its antlers only at whoever comes too close.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AllyData } from "../ally";

/** The numbers of the white stag. */
export const STAG: AllyData = {
	spell: "white-stag",
	damage: "pierce",
	isElemental: false,
	speed: 74,
	life: { from: 4.4, to: 5 },
	guards: { front: 1, rest: 1 },
	isFirm: false,
	draws: 1.4,
	reach: 28,
	arc: 0.9,
	presses: 40,
	windup: 0.6,
	strike: 0.2,
	rest: 2.4,
	roams: 45,
	aura: { radius: 130, power: 1.35, mana: 1.5, slows: 70 },
};
