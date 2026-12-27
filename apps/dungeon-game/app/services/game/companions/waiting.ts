/**
 * Where the companions wait before a trip: beside the way down to the dungeon, from the moment they are
 * hired, where the character can talk to them like to anybody else.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { Person } from "../types";

import { standingOn } from "../movement";

/** The tiles they wait on, one at each side of the way down and clear of it. */
const POSTS = [
	{ column: 29, row: 11 },
	{ column: 34, row: 11 },
] as const;

/** Whoever is hired, waiting in the streets. */
export function waitingOutside({ progress }: Pick<Game, "progress">): Person[] {
	return POSTS.flatMap(({ column, row }, index): Person[] => {
		let contract = progress.company.hired[index];
		if (contract === undefined) return [];
		let post = standingOn(column, row);
		return [
			{
				id: contract.who,
				...post,
				post,
				waits: true,
				facing: "down",
				moving: false,
				walked: 0,
				talking: false,
				goal: null,
				pause: 1 + index,
			},
		];
	});
}
