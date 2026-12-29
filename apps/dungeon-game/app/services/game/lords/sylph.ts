/**
 * How the Sylph fights: she never stands still, turns around the character and cuts the air from there. Every few
 * attacks she stops to breathe in, and that is when a blow reaches her.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Lord } from "./lord";

import { ANYWHERE, lordly, SUMMONS } from "./lord";

/** Three blades of wind thrown apart. */
const BLADES = {
	id: "sylph-blades",
	kind: "shoot",
	shot: "wind",
	windup: 0.6,
	rest: 0.8,
	cost: 22,
	range: { from: 40, to: 260 },
	speed: 155,
	count: 3,
	spread: 0.34,
	power: 0.8,
} as const;

/** The dash that crosses the room. */
const DASH = {
	id: "sylph-dash",
	kind: "run",
	windup: 0.65,
	rest: 0.9,
	cost: 28,
	range: { from: 0, to: 220 },
	time: 0.6,
	speed: 330,
	touch: 16,
	effects: { push: 0.6 },
	cooldown: 3,
} as const;

/** The whirl of her gown, which throws back whoever is close. */
const GOWN = {
	id: "sylph-gown",
	kind: "sweep",
	windup: 0.55,
	rest: 1.1,
	cost: 24,
	range: { from: 0, to: 42 },
	reach: 50,
	arc: Math.PI,
	time: 0.3,
	power: 0.7,
	effects: { push: 1.4 },
	cooldown: 2,
} as const;

/** Blades all around her, twice, the second time where the first left room. */
const GALE = {
	id: "sylph-gale",
	kind: "shoot",
	shot: "wind",
	...ANYWHERE,
	windup: 0.95,
	rest: 1.7,
	cost: 36,
	speed: 115,
	count: 9,
	spread: (Math.PI * 2) / 9,
	times: 2,
	gap: 0.6,
	power: 0.8,
	cooldown: 7,
} as const;

/** The second dash, right after the first. */
const RETURN = {
	...DASH,
	id: "sylph-return",
	windup: 0.5,
	rest: 1.6,
	range: { from: 0, to: 400 },
	follow: true,
	cooldown: 0,
} as const;

/** The call, which brings two of the elementals that serve it. */
const CALL = { ...SUMMONS, id: "sylph-call", brings: ["wild-air", "wild-air"], most: 2 } as const;

/** The lady of the air. */
export const SYLPH: Lord = {
	species: lordly({ stratum: "forest", grace: 9, power: 1.6, protection: 1.2, life: 13 }, [
		{ manner: "circle", speed: 66, moves: [GOWN, BLADES, DASH] },
		{ manner: "circle", speed: 72, opens: "sylph-call", moves: [CALL, GALE, GOWN, BLADES, DASH] },
		{
			manner: "circle",
			speed: 78,
			opens: "sylph-gale",
			moves: [
				CALL,
				GALE,
				{ ...DASH, rest: 0.3, next: "sylph-return" },
				RETURN,
				GOWN,
				{ ...BLADES, count: 5, spread: 0.3 },
			],
		},
	]),
	nature: { weak: "earth", resists: ["water", "ice"], immune: "wind" },
	servant: "wild-air",
	teaches: "air-elemental",
	flies: true,
};
