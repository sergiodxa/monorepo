/**
 * How Ifrit fights: it comes close with hands of fire, sends a wall of flames across the floor and has columns of fire
 * go after whoever runs. The fire stays a moment where it lands, so the room gets smaller while it presses on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Lord } from "./lord";

import { ANYWHERE, lordly, SUMMONS } from "./lord";

/** Both hands of fire around it, for whoever stays close. */
const HANDS = {
	id: "ifrit-hands",
	kind: "sweep",
	windup: 0.65,
	rest: 1.1,
	cost: 26,
	range: { from: 0, to: 46 },
	reach: 46,
	arc: 1.2,
	time: 0.24,
	step: 60,
	effects: { burn: 0.6 },
} as const;

/** The flames that run over the floor in a line. */
const WALL = {
	id: "ifrit-wall",
	kind: "slam",
	mark: "fire",
	at: "self",
	shape: "line",
	...ANYWHERE,
	windup: 0.9,
	rest: 1.2,
	cost: 30,
	radius: 14,
	widens: 0.8,
	count: 8,
	gap: 0.08,
	apart: 26,
	lasts: 1,
	effects: { burn: 0.6 },
	cooldown: 4,
} as const;

/** Three embers thrown apart, with room to step between them. */
const EMBERS = {
	id: "ifrit-embers",
	kind: "shoot",
	shot: "fire",
	windup: 0.7,
	rest: 1.1,
	cost: 26,
	range: { from: 60, to: 260 },
	speed: 130,
	count: 3,
	spread: 0.36,
	power: 0.8,
	effects: { burn: 0.6 },
	cooldown: 2.5,
} as const;

/** The columns of fire that come up after the character. */
const COLUMNS = {
	id: "ifrit-columns",
	kind: "slam",
	mark: "fire",
	at: "hero",
	shape: "chase",
	...ANYWHERE,
	windup: 0.85,
	rest: 1.3,
	cost: 32,
	radius: 17,
	count: 4,
	gap: 0.45,
	lasts: 0.7,
	power: 0.8,
	effects: { burn: 0.6 },
	cooldown: 7,
} as const;

/** The ring of flames that opens around it. */
const RING = {
	id: "ifrit-ring",
	kind: "slam",
	mark: "fire",
	at: "self",
	shape: "ring",
	windup: 0.9,
	rest: 1.4,
	cost: 30,
	range: { from: 0, to: 90 },
	radius: 18,
	count: 10,
	apart: 52,
	lasts: 0.8,
	effects: { burn: 0.6 },
	cooldown: 5,
} as const;

/** The call, which brings two of the elementals that serve it. */
const CALL = { ...SUMMONS, id: "ifrit-call", brings: ["wild-fire", "wild-fire"], most: 2 } as const;

/** The lord of fire. */
export const IFRIT: Lord = {
	species: lordly({ stratum: "forge", grace: 10, power: 1.6, protection: 1.6, life: 14 }, [
		{ manner: "approach", speed: 42, moves: [HANDS, WALL, EMBERS] },
		{ manner: "approach", speed: 46, opens: "ifrit-call", moves: [CALL, COLUMNS, HANDS, WALL] },
		{
			manner: "approach",
			speed: 52,
			opens: "ifrit-ring",
			moves: [
				CALL,
				RING,
				COLUMNS,
				{ ...WALL, windup: 0.8 },
				HANDS,
				{ ...EMBERS, times: 2, gap: 0.4 },
			],
		},
	]),
	nature: { weak: "ice", resists: ["wind", "earth"], immune: "fire" },
	servant: "wild-fire",
	teaches: "fire-elemental",
	flies: true,
};
