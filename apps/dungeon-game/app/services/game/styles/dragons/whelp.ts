/**
 * A whelp of any color, with a small version of the breath it will have when it grows. It is out of breath right after,
 * and sneezes: that is the moment to come close.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StratumId } from "../../world/types";
import type { Monster } from "../monster";

import { defineMonster } from "../monster";

import type { DragonColor } from "./colors";

import { COATS } from "./colors";

/** The stratum the whelps of each color are found in, away from the lair. */
export const WHELP_HOMES: Readonly<Record<DragonColor, StratumId>> = {
	red: "forge",
	blue: "ruins",
	white: "frozen",
	black: "caves",
	green: "forest",
};

/** How much smaller the breath of a whelp is: its reach and its width, and the seconds what it leaves stays. */
const SMALL = { size: 0.62, lasts: 0.55 } as const;

/** The whelp of a color, as every list of species reads it. */
export function whelpOf(color: DragonColor): Monster {
	let { breath, nature } = COATS[color];
	let { leaves } = breath;
	return defineMonster({
		species: {
			role: "rusher",
			stratum: WHELP_HOMES[color],
			manner: "approach",
			speed: 46,
			sight: 130,
			power: 1.25,
			protection: 0.6,
			life: 1,
			grace: 4,
			patience: { base: 0.4, each: 0.4 },
			moves: [
				{
					...breath,
					id: `${color}-puff`,
					kind: "slam",
					at: "self",
					shape: "line",
					count: Math.ceil(breath.count * 0.6),
					radius: breath.radius * SMALL.size,
					widens: breath.widens * SMALL.size,
					apart: breath.apart * SMALL.size,
					...(breath.lasts === undefined ? {} : { lasts: breath.lasts * SMALL.lasts }),
					...(leaves === undefined
						? {}
						: { leaves: { ...leaves, lasts: leaves.lasts * SMALL.lasts } }),
					windup: 0.8,
					rest: 1.9,
					cost: 36,
					range: { from: 18, to: 62 },
					cooldown: 1.5,
				},
				{
					id: `${color}-nip`,
					kind: "run",
					windup: 0.5,
					rest: 0.9,
					cost: 28,
					range: { from: 0, to: 44 },
					time: 0.24,
					speed: 170,
					power: 0.8,
				},
			],
		},
		nature,
		spoils: { part: "hide" },
		named: "beasts",
	});
}
