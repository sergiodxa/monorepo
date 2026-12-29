/**
 * The empty armor: it throws its gauntlet, which comes back to it on its own, and with no gauntlet all it can do is push
 * away whoever comes close.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The empty armor. */
export const EMPTY_ARMOR = defineMonster({
	species: {
		role: "shooter",
		stratum: "frozen",
		manner: "distance",
		speed: 36,
		sight: 160,
		power: 1.25,
		protection: 1.2,
		life: 1,
		keeps: { near: 58, far: 104 },
		patience: { base: 0.6, each: 0.4 },
		moves: [
			{
				id: "gauntlet",
				kind: "throw",
				windup: 0.7,
				rest: 0.55,
				cost: 32,
				range: { from: 0, to: 126 },
				flies: 0.8,
				height: 9,
				radius: 9,
				comes: true,
				hands: "full",
				cooldown: 2.6,
				next: "armor-push",
			},
			{
				id: "armor-push",
				kind: "sweep",
				windup: 0.5,
				rest: 0.8,
				cost: 20,
				range: { from: 0, to: 34 },
				reach: 32,
				arc: 1,
				time: 0.22,
				power: 0.45,
				hands: "empty",
				effects: { drag: -34 },
			},
		],
	},
	nature: { weak: "water", resists: ["slash", "pierce"] },
	spoils: {
		arms: [
			{ type: "armor", slot: "body" },
			{ type: "armor", slot: "head" },
		],
	},
	named: "stones",
	isUndead: true,
	missions: ["upright", "anvil"],
});
