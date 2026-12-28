/**
 * The celestial llama: it spits from afar, and between two spits it trots up to its foe and back, with steps that
 * ring and stun.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AllyData } from "../ally";

/** The numbers of the llama. */
export const LLAMA: AllyData = {
	spell: "celestial-llama",
	damage: "blunt",
	isElemental: false,
	speed: 82,
	life: { from: 4, to: 4.6 },
	guards: { front: 1, rest: 1 },
	isFirm: false,
	draws: 1.1,
	reach: 125,
	arc: 0,
	presses: 0,
	windup: 0.55,
	strike: 0.2,
	rest: 1.7,
	shot: { speed: 190, radius: 8, range: 190, spread: 0.24, keeps: 34, holds: false },
	hooves: { apart: 26, radius: 28, wider: 38, share: 0.4, stun: 0.7, again: 1.8, near: 18 },
};
