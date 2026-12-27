/**
 * The Mummy: slow and hard to stop, with bandages that shoot out, hold whoever they catch and pull them within
 * reach of its fists. It is as dry as kindling.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The Mummy. */
export const MUMMY = defineMonster({
	species: {
		role: "armored",
		stratum: "ruins",
		manner: "approach",
		speed: 32,
		sight: 130,
		power: 1.9,
		protection: 1.7,
		life: 1,
		shield: 0.9,
		turn: { shielded: 0.75, bare: 0.25 },
		patience: { base: 0.3, each: 0.3 },
		moves: [
			{
				id: "wrap",
				kind: "shoot",
				shot: "bandage",
				windup: 0.7,
				rest: 0.7,
				cost: 24,
				range: { from: 46, to: 126 },
				speed: 150,
				power: 0.45,
				cooldown: 3.6,
				effects: { drag: 36, slow: 1.4 },
			},
			{
				id: "bound-fists",
				kind: "sweep",
				windup: 0.64,
				rest: 1.05,
				cost: 32,
				range: { from: 0, to: 42 },
				reach: 32,
				arc: 1.1,
				time: 0.24,
				step: 70,
			},
		],
	},
	nature: { weak: "fire", resists: ["darkness", "pierce"] },
	spoils: { part: "bone", arms: [{ type: "accessory", shape: "amulet" }] },
	named: "bones",
	isUndead: true,
	missions: ["upright"],
});
