/**
 * The Mantis: it folds its arms and stands very still. A careless blow from its front is turned aside and paid back
 * with two crossed cuts, so it has to be hit from behind, from afar, or once it has tired of waiting.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The Mantis. */
export const MANTIS = defineMonster({
	species: {
		role: "rusher",
		stratum: "forest",
		manner: "approach",
		speed: 58,
		sight: 128,
		power: 1.5,
		protection: 0.7,
		life: 1,
		patience: { base: 0.35, each: 0.3 },
		moves: [
			{
				id: "mantis-stance",
				kind: "poise",
				windup: 0.4,
				rest: 0.5,
				cost: 12,
				range: { from: 0, to: 64 },
				time: 1.3,
				cooldown: 4.2,
				answer: "mantis-cross",
			},
			{
				id: "mantis-scythe",
				kind: "sweep",
				windup: 0.55,
				rest: 1.1,
				cost: 32,
				range: { from: 0, to: 44 },
				reach: 36,
				arc: 0.85,
				time: 0.24,
				step: 110,
			},
			{
				id: "mantis-cross",
				kind: "sweep",
				windup: 0.34,
				rest: 0.8,
				cost: 18,
				range: { from: 0, to: 60 },
				reach: 38,
				arc: 0.95,
				time: 0.2,
				step: 120,
				power: 0.8,
				follow: true,
				next: "mantis-return",
			},
			{
				id: "mantis-return",
				kind: "sweep",
				windup: 0.3,
				rest: 1.35,
				cost: 18,
				range: { from: 0, to: 60 },
				reach: 38,
				arc: 0.95,
				time: 0.2,
				step: 120,
				power: 0.9,
				follow: true,
			},
		],
	},
	nature: { weak: "blunt", resists: ["slash", "earth"] },
	spoils: { part: "wing" },
	named: "crawlers",
	missions: ["upright", "champion", "prey"],
	avoids: ["mirror"],
});
