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
	life: { from: 6, to: 7 },
	guards: { front: 1, rest: 1 },
	isFirm: false,
	draws: 1.4,
	reach: 28,
	arc: 0.9,
	presses: 40,
	windup: 0.6,
	strike: 0.2,
	rest: 1.6,
	roams: 60,
	tends: { radius: 180, stamina: { from: 0, to: 6 }, mana: { from: 2.5, to: 4 } },
	aura: { radius: 180, power: 1.6, mends: 0.03, slows: 80 },
};
