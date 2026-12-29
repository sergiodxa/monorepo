/**
 * The imp king: whoever reaches it finds smoke, since it vanishes and comes out on the other side of the room. From there
 * it throws fire, so it has to be caught as it calls, or in the moment it takes to look around.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Move } from "../foes/moves";

import type { King } from "./king";

import { HORN, REIGN } from "./king";

/** It vanishes from whoever is near and comes out away from them, where a light shows the place. */
const VANISH: Move = {
	id: "vanish",
	kind: "dive",
	mark: "burst",
	at: "away",
	windup: 0.45,
	rest: 1.3,
	cost: 20,
	range: { from: 0, to: 78 },
	blind: true,
	time: 0.9,
	radius: 0,
	cooldown: 5,
};

/** Three balls of fire. */
const FIREBALLS: Move = {
	id: "fireballs",
	kind: "shoot",
	shot: "fire",
	windup: 0.7,
	rest: 1.2,
	cost: 30,
	range: { from: 0, to: 240 },
	speed: 135,
	count: 3,
	spread: 0.36,
	effects: { burn: 1.5 },
	cooldown: 2,
};

/** Fire that falls on the character again and again, and stays for a moment. */
const RAIN: Move = {
	id: "fire-rain",
	kind: "slam",
	mark: "fire",
	at: "hero",
	shape: "chase",
	windup: 0.85,
	rest: 1.3,
	cost: 34,
	range: { from: 0, to: 300 },
	blind: true,
	radius: 16,
	count: 4,
	gap: 0.45,
	lasts: 1,
	power: 0.8,
	effects: { burn: 1.5 },
	cooldown: 6,
};

/** The imp king. */
export const IMP_KING: King = {
	species: {
		...REIGN,
		stratum: "forge",
		power: 1.6,
		protection: 0.9,
		life: 10,
		manner: "court",
		speed: 54,
		moves: [{ ...HORN, id: "cackle", brings: ["imp"], cooldown: 11 }, VANISH, FIREBALLS],
		phases: [
			{
				manner: "court",
				speed: 54,
				moves: [
					{ ...HORN, id: "cackle", brings: ["imp", "imp", "imp"], cooldown: 11 },
					VANISH,
					FIREBALLS,
				],
			},
			{
				manner: "court",
				speed: 62,
				opens: "cackle",
				moves: [
					{ ...HORN, id: "cackle", brings: ["imp", "imp", "imp", "imp"], cooldown: 11 },
					VANISH,
					RAIN,
					FIREBALLS,
				],
			},
		],
	},
	nature: { weak: "wind", resists: ["fire", "darkness"] },
	court: ["imp"],
	realm: { strata: ["forge"] },
};
