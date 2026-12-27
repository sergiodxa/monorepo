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

/** The tiles of the board with each number of papers. */
export const BOARD_TILES: TileSet = Object.assign(
	{},
	...Array.from({ length: MOST_PAPERS + 1 }, (_, papers) =>
		drawNoticeBoard(papers).cut(`pinned-${papers}`),
	),
);

/** The tile that goes in place of one of the plan while the board has some papers. */
export function boardTile(name: string, papers: number): string {
	return name.startsWith(BOARD) ? `pinned-${papers}${name.slice(BOARD.length)}` : name;
}
