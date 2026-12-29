/**
 * How the Gnome fights: the old one hardly moves and its two hands of stone do it all. They fall as a hammer, send a
 * row of stones out of the floor and throw boulders, and each time they come down there is a while to reach it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Lord } from "./lord";

import { ANYWHERE, lordly, SUMMONS } from "./lord";

/** One hand that falls where the character stands. */
const PALM = {
	id: "gnome-palm",
	kind: "slam",
	mark: "slam",
	at: "hero",
	windup: 0.85,
	rest: 1.1,
	cost: 26,
	range: { from: 0, to: 170 },
	blind: true,
	radius: 24,
	effects: { push: 0.6 },
} as const;

/** Both hands at once around its rock. */
const CLAP = {
	id: "gnome-clap",
	kind: "slam",
	mark: "slam",
	at: "self",
	windup: 0.8,
	rest: 1.5,
	cost: 30,
	range: { from: 0, to: 48 },
	radius: 50,
	effects: { push: 0.8 },
	cooldown: 3,
} as const;

/** The stones that come out of the floor in a row. */
const ROW = {
	id: "gnome-row",
	kind: "slam",
	mark: "rubble",
	at: "self",
	shape: "line",
	...ANYWHERE,
	windup: 0.9,
	rest: 1.2,
	cost: 28,
	radius: 16,
	count: 8,
	gap: 0.09,
	apart: 27,
	cooldown: 4,
} as const;

/** A boulder thrown straight. */
const BOULDER = {
	id: "gnome-boulder",
	kind: "shoot",
	shot: "stone",
	windup: 0.8,
	rest: 1,
	cost: 26,
	range: { from: 60, to: 280 },
	speed: 165,
	cooldown: 2,
} as const;

/** The stones that close around the character, before a hand falls in the middle. */
const RING = {
	id: "gnome-ring",
	kind: "slam",
	mark: "rubble",
	at: "hero",
	shape: "ring",
	...ANYWHERE,
	windup: 0.95,
	rest: 0.4,
	cost: 24,
	radius: 15,
	count: 9,
	apart: 46,
	power: 0.8,
	next: "gnome-press",
	cooldown: 8,
} as const;

/** The hand that falls inside of the ring. */
const PRESS = {
	...PALM,
	...ANYWHERE,
	id: "gnome-press",
	windup: 0.9,
	rest: 1.8,
	radius: 30,
	follow: true,
} as const;

/** The call, which brings two of the elementals that serve it. */
const CALL = {
	...SUMMONS,
	id: "gnome-call",
	brings: ["wild-earth", "wild-earth"],
	most: 2,
} as const;

/** The lord of earth. */
export const GNOME: Lord = {
	species: lordly(
		{ stratum: "caves", grace: 12, power: 1.8, protection: 2, life: 14, commits: true },
		[
			{ manner: "approach", speed: 22, moves: [CLAP, PALM, ROW, BOULDER] },
			{
				manner: "approach",
				speed: 24,
				opens: "gnome-call",
				moves: [CALL, RING, PRESS, CLAP, PALM, ROW],
			},
			{
				manner: "approach",
				speed: 28,
				opens: "gnome-ring",
				moves: [
					CALL,
					RING,
					PRESS,
					CLAP,
					ROW,
					{ ...PALM, windup: 0.7, rest: 0.8 },
					{ ...BOULDER, count: 3, spread: 0.4 },
				],
			},
		],
	),
	nature: { weak: "wind", resists: ["fire", "lightning"], immune: "earth" },
	servant: "wild-earth",
	teaches: "golem",
};
