/**
 * Where the companions wait before a trip: beside the way down to the dungeon, from the moment they are
 * hired, where the character can talk to them like to anybody else.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { Person, Vector } from "../types";

import { standingOn } from "../movement";

/** The tiles they wait on, one at each side of the way down and clear of it. */
const POSTS = [
	{ column: 29, row: 11 },
	{ column: 34, row: 11 },
] as const;

/** Where the companion in one of the places waits. */
export function postOf(place: number): Vector {
	let { column, row } = POSTS[place] ?? POSTS[0];
	return standingOn(column, row);
}

/** Whoever is hired or came to help, waiting in the streets. */
export function waitingOutside({ progress }: Pick<Game, "progress">): Person[] {
	return POSTS.flatMap((_, index): Person[] => {
		let contract = progress.company.hired[index];
		if (contract === undefined) return [];
		let post = postOf(index);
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
