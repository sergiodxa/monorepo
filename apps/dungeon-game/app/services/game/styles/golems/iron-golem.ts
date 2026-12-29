/**
 * The Iron Golem: plates around a furnace, the toughest of them all. It is slow, it burns whoever stays beside it, and
 * lightning goes right through its iron.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The Iron Golem. */
export const IRON_GOLEM = defineMonster({
	species: {
		role: "armored",
		stratum: "forge",
		manner: "approach",
		speed: 20,
		sight: 124,
		power: 2.6,
		protection: 2.8,
		life: 1,
		shield: 1.9,
		turn: { shielded: 1, bare: 0.45 },
		patience: { base: 0.4, each: 0.35 },
		commits: true,
		moves: [
			{
				id: "iron-fists",
				kind: "slam",
				mark: "slam",
				at: "self",
				shape: "line",
				windup: 0.95,
				rest: 1.6,
				cost: 40,
				range: { from: 0, to: 60 },
				radius: 20,
				count: 2,
				gap: 0.12,
				apart: 30,
				effects: { stun: 0.4 },
			},
			{
				id: "steam",
				kind: "slam",
				mark: "burst",
				at: "self",
				windup: 0.85,
				rest: 1.4,
				cost: 34,
				range: { from: 0, to: 44 },
				radius: 44,
				power: 0.6,
				cooldown: 6,
				effects: { burn: 1.2 },
			},
			{
				id: "rivets",
				kind: "shoot",
				shot: "nail",
				windup: 0.8,
				rest: 1.2,
				cost: 32,
				range: { from: 80, to: 170 },
				speed: 175,
				count: 3,
				spread: 0.26,
				power: 0.5,
				cooldown: 3,
			},
		],
	},
	nature: { weak: "lightning", resists: ["slash", "pierce"] },
	spoils: { part: "bone" },
	named: "stones",
	roams: "anywhere",
	missions: ["giant", "omen", "anvil", "champion"],
	avoids: ["embers", "shadow"],
});

/** What is left of its plates, at most, once lightning has gone through them. */
export const LOOSE_PLATES = 0.25;
