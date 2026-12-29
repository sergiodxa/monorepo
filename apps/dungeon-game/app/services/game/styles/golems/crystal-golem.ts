/**
 * The Crystal Golem: light in a body that breaks. Any weapon cracks it, and it sends back the spells that meet it from the
 * front unless it is busy with an attack of its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The Crystal Golem. */
export const CRYSTAL_GOLEM = defineMonster({
	species: {
		role: "rusher",
		stratum: "caves",
		manner: "approach",
		speed: 36,
		sight: 132,
		power: 1.5,
		protection: 0.9,
		life: 1,
		patience: { base: 0.4, each: 0.4 },
		moves: [
			{
				id: "crystal-spikes",
				kind: "slam",
				mark: "ice",
				at: "self",
				shape: "line",
				windup: 0.7,
				rest: 1.3,
				cost: 34,
				range: { from: 0, to: 62 },
				radius: 13,
				count: 3,
				gap: 0.1,
				apart: 24,
			},
			{
				id: "crystal-rays",
				kind: "shoot",
				shot: "ray",
				windup: 0.75,
				rest: 1.3,
				cost: 32,
				range: { from: 62, to: 165 },
				speed: 190,
				count: 3,
				spread: 0.4,
				power: 0.8,
			},
		],
	},
	nature: { weak: "blunt", resists: ["light", "ice"] },
	spoils: { part: "bone" },
	named: "stones",
	roams: "anywhere",
	missions: ["upright", "champion"],
	avoids: ["mirror"],
});

/**
 * Its body: what a spell that gets in is multiplied by, what a sharp weapon is, the cosine from which a spell comes from
 * its front, and the least seconds between two it sends back.
 */
export const PRISM = { magic: 0.55, weapons: 1.35, front: 0.5, again: 0.6 } as const;
