/**
 * The rat king: weak by itself and never alone, it squeals and a crowd of rats comes out of every hole. They
 * hold their ground while it stands. Past half of its life it goes under the floor to come up elsewhere.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Move } from "../foes/moves";
import type { FoeSpecies } from "../types";

import type { King } from "./king";

import { HORN, REIGN } from "./king";

/** Its bite: a short dart, for whoever gets through. */
const BITE: Move = {
	id: "bite",
	kind: "run",
	windup: 0.5,
	rest: 1.1,
	cost: 30,
	range: { from: 0, to: 58 },
	time: 0.32,
	speed: 200,
	touch: 16,
};

/** The rats of a squeal. */
function rats(count: number): FoeSpecies[] {
	return Array.from({ length: count }, () => "rat");
}

/** The rat king. */
export const RAT_KING: King = {
	species: {
		...REIGN,
		stratum: "caves",
		grace: 6,
		power: 1.5,
		protection: 1.1,
		life: 11,
		manner: "court",
		speed: 58,
		moves: [{ ...HORN, id: "squeal", brings: rats(1), cooldown: 9 }, BITE],
		phases: [
			{
				manner: "court",
				speed: 58,
				moves: [{ ...HORN, id: "squeal", brings: rats(5), cooldown: 9 }, BITE],
			},
			{
				manner: "court",
				speed: 66,
				opens: "squeal",
				moves: [
					{ ...HORN, id: "squeal", brings: rats(6), rouses: 4, cooldown: 9 },
					BITE,
					{
						id: "burrow",
						kind: "dive",
						mark: "rubble",
						windup: 0.6,
						rest: 1.5,
						cost: 34,
						range: { from: 0, to: 260 },
						blind: true,
						time: 1.8,
						radius: 18,
						travels: 100,
						cooldown: 6,
					},
				],
			},
		],
	},
	nature: { weak: "fire", resists: ["darkness", "wind"] },
	court: ["rat"],
	waits: 6,
	realm: { styles: ["burrow"] },
};
