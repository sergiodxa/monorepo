/**
 * The notice board of the Guild with each number of papers it can have, so its picture on the wall tells
 * from the door whether somebody offers their company today.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Tiles } from "../tileset";

import { cut, join } from "../tileset";
import { HIRING_BOARDS, PINNED_BOARDS } from "../town/props/notice-board";

/** The name every tile of the board starts with in the plan of the Guild. */
const BOARD = "notice-board";

/** The board where company is hired, whose red roof tells it from the one of the notices. */
export const HIRING_BOARD = "hiring-board";

/** The tiles of each board with each number of papers. */
export const BOARD_TILES: Tiles = join(
	...PINNED_BOARDS.frames.flatMap((papers) => [
		cut(`pinned-${papers}`, PINNED_BOARDS.frame(papers)),
		cut(`${HIRING_BOARD}-${papers}`, HIRING_BOARDS.frame(papers)),
	]),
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

export { MOST_PAPERS } from "../town/props/notice-board";
