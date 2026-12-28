/**
 * The notice board of the Guild with each number of papers it can have, so its picture on the wall tells
 * from the door whether somebody offers their company today.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { TileSet } from "../tiles";

import { drawNoticeBoard } from "../town/props";

/** The most papers the board has. */
export const MOST_PAPERS = 4;

/** The name every tile of the board starts with in the plan of the Guild. */
const BOARD = "notice-board";

/** The board where company is hired in a city, whose red roof tells it from the one of the notices. */
export const HIRING_BOARD = "hiring-board";

/** The colors of its roof, as keys of the town's palette from light to dark. */
const HIRING_ROOF = "235";

/** The tiles of each board with each number of papers. */
export const BOARD_TILES: TileSet = Object.assign(
	{},
	...Array.from({ length: MOST_PAPERS + 1 }, (_, papers) => ({
		...drawNoticeBoard(papers).cut(`pinned-${papers}`),
		...drawNoticeBoard(papers, HIRING_ROOF).cut(`${HIRING_BOARD}-${papers}`),
	})),
);

/** Whether a tile is one of a board with papers. */
export function isBoard(name: string): boolean {
	return name.startsWith(BOARD) || name.startsWith(HIRING_BOARD);
}

/** The tile that goes in place of one of the plan while the board has some papers. */
export function boardTile(name: string, papers: number): string {
	if (name.startsWith(HIRING_BOARD)) {
		return `${HIRING_BOARD}-${papers}${name.slice(`${HIRING_BOARD}-0`.length)}`;
	}
	return name.startsWith(BOARD) ? `pinned-${papers}${name.slice(BOARD.length)}` : name;
}
