/**
 * Cerberus: three heads that take turns and never change their order. The first bites, the second breathes fire and the third
 * howls, and the eyes of the one whose turn it is are lit.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Move } from "../../foes/moves";
import type { Ring } from "../../foes/rings";

import { defineMonster } from "../monster";

/** The ring of the howl: how far, in how many seconds, and what it does. */
export const HOWL_RING = {
	kind: "shock",
	radius: 84,
	time: 0.75,
	power: 0.55,
	effects: { slow: 1.2 },
} as const satisfies Ring;

/** What each head does, in the order they take turns in. */
export const HEADS = [
	{
		id: "cerberus-bite",
		kind: "sweep",
		windup: 0.5,
		rest: 0.7,
		cost: 24,
		range: { from: 0, to: 66 },
		reach: 34,
		arc: 0.9,
		time: 0.24,
		step: 185,
	},
	{
		id: "cerberus-fire",
		kind: "shoot",
		shot: "fire",
		windup: 0.75,
		rest: 0.9,
		cost: 28,
		range: { from: 0, to: 116 },
		speed: 128,
		count: 3,
		spread: 0.36,
		times: 2,
		gap: 0.24,
		power: 0.6,
		effects: { burn: 1 },
	},
	{
		id: "cerberus-howl",
		kind: "slam",
		mark: "shock",
		at: "self",
		windup: 0.8,
		rest: 1.7,
		cost: 32,
		range: { from: 0, to: 84 },
		radius: 20,
		power: 0.8,
	},
] as const satisfies ReadonlyArray<Move>;

/** Cerberus. */
export const CERBERUS = defineMonster({
	species: {
		role: "armored",
		stratum: "forge",
		manner: "approach",
		speed: 52,
		sight: 150,
		power: 1.7,
		protection: 1.5,
		life: 1,
		shield: 0.8,
		turn: { shielded: 0.6, bare: 0.3 },
		patience: { base: 0.25, each: 0.25 },
		moves: HEADS,
	},
	nature: { weak: "water", resists: ["fire", "darkness"] },
	spoils: { part: "fang" },
	named: "beasts",
	missions: ["giant", "omen", "anvil", "champion", "upright"],
	avoids: ["embers", "shadow"],
});
