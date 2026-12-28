/**
 * The cyclops, a son of Poseidon: huge and slow, he throws rocks at whoever is far away and stamps on the puddle he
 * stands in when they come close, which soaks everyone around his foot.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AllyData, SlamNumbers } from "../ally";

/** The splash of his foot. */
export const STAMP: SlamNumbers = {
	at: "self",
	radius: 36,
	wider: 50,
	count: 1,
	gap: 0,
	apart: 0,
	shape: "ring",
};

/** The numbers of the cyclops: the rocks he throws, and his stamp on whoever is too close for them. */
export const CYCLOPS: AllyData = {
	spell: "cyclops",
	damage: "blunt",
	isElemental: false,
	speed: 42,
	life: { from: 9, to: 9.6 },
	guards: { front: 1, rest: 1 },
	isFirm: true,
	draws: 0.85,
	from: 48,
	reach: 150,
	arc: 0,
	presses: 0,
	windup: 0.9,
	strike: 0.25,
	rest: 1.1,
	shot: { speed: 205, radius: 11, range: 200, spread: 0.24, keeps: 0, holds: false },
	also: [
		{
			damage: "water",
			from: 0,
			reach: 34,
			presses: 26,
			windup: 0.85,
			strike: 0.3,
			rest: 1.1,
			carries: { soak: 3 },
			slams: STAMP,
		},
	],
};
