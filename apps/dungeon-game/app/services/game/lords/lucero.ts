/**
 * How Lucero fights: as a knight, with a lance and good manners. It charges in a straight line, a ray shows where it will
 * go before it does, and the light it calls down marks the floor long enough for anybody to step aside.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Lord } from "./lord";

import { ANYWHERE, lordly, SUMMONS } from "./lord";

/** The thrust of the lance. */
const THRUST = {
	id: "lucero-thrust",
	kind: "sweep",
	windup: 0.6,
	rest: 1,
	cost: 24,
	range: { from: 0, to: 60 },
	reach: 62,
	arc: 0.4,
	time: 0.2,
	step: 110,
} as const;

/** The charge behind the lance. */
const CHARGE = {
	id: "lucero-charge",
	kind: "run",
	windup: 0.85,
	rest: 1.3,
	cost: 30,
	range: { from: 60, to: 400 },
	time: 0.7,
	speed: 300,
	touch: 16,
	cooldown: 4,
} as const;

/** The ray of the lance, after the line that shows it. */
const RAY = {
	id: "lucero-ray",
	kind: "shoot",
	shot: "ray",
	windup: 0.85,
	rest: 1.1,
	cost: 26,
	range: { from: 50, to: 300 },
	speed: 270,
	shows: true,
	cooldown: 2,
} as const;

/** The columns of light that come down after the character. */
const COLUMNS = {
	id: "lucero-columns",
	kind: "slam",
	mark: "beam",
	at: "hero",
	shape: "chase",
	...ANYWHERE,
	windup: 0.9,
	rest: 1.3,
	cost: 30,
	radius: 17,
	count: 4,
	gap: 0.45,
	power: 0.8,
	cooldown: 6,
} as const;

/** The star behind its head, whose rays open all around it. */
const DAWN = {
	id: "lucero-dawn",
	kind: "slam",
	mark: "beam",
	at: "self",
	shape: "ring",
	...ANYWHERE,
	windup: 1.05,
	rest: 1.7,
	cost: 34,
	radius: 20,
	count: 10,
	apart: 62,
	cooldown: 8,
} as const;

/** The call, which brings two of the elementals that serve it. */
const CALL = {
	...SUMMONS,
	id: "lucero-call",
	brings: ["wild-light", "wild-light"],
	most: 2,
} as const;

/** The bright star of the morning. */
export const LUCERO: Lord = {
	species: lordly({ stratum: "ruins", grace: 10, power: 1.7, protection: 1.8, life: 14 }, [
		{ manner: "approach", speed: 44, moves: [THRUST, CHARGE, RAY] },
		{
			manner: "approach",
			speed: 48,
			opens: "lucero-call",
			moves: [CALL, COLUMNS, THRUST, CHARGE, RAY],
		},
		{
			manner: "approach",
			speed: 54,
			opens: "lucero-dawn",
			moves: [
				CALL,
				DAWN,
				COLUMNS,
				{ ...THRUST, windup: 0.5 },
				CHARGE,
				{ ...RAY, count: 3, spread: 0.3 },
			],
		},
	]),
	nature: { weak: "darkness", resists: ["fire", "lightning"], immune: "light" },
	servant: "wild-light",
	teaches: "light-elemental",
};
