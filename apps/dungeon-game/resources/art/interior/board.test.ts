/**
 * The notice board on the wall of the Guild: a picture for each number of papers, each with more paper
 * than the one before, and all of them made of the same tiles.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { BOARD } from "~/app/services/game/companions/balance";
import { paintsOf } from "~/app/test/tiles";

import { TOWN_PALETTE } from "../town/palette";

import { BOARD_TILES, boardTile, MOST_PAPERS } from "./board";
import { INTERIOR_TILES } from "./tiles";

/** The pixels of paper on the board with some papers. */
function paperOn(papers: number): number {
	return Object.keys(BOARD_TILES)
		.filter((name) => name.startsWith(`pinned-${papers}-`))
		.flatMap((name) => paintsOf(BOARD_TILES[name]!))
		.filter((paint) => paint === TOWN_PALETTE["A"]).length;
}

test("there is a paper for each of as many as can offer themselves", () => {
	expect(MOST_PAPERS).toBe(BOARD.most);
	expect(paperOn(0)).toBe(0);
	for (let papers = 1; papers <= MOST_PAPERS; papers++)
		expect(paperOn(papers)).toBeGreaterThan(paperOn(papers - 1));
});

test("every tile of the board in the plan has one with each number of papers", () => {
	let plain = Object.keys(INTERIOR_TILES).filter((name) => name.startsWith("notice-board-"));
	expect(plain).toHaveLength(4);
	for (let name of plain)
		for (let papers = 0; papers <= MOST_PAPERS; papers++)
			expect(INTERIOR_TILES[boardTile(name, papers)]).toBeDefined();
	expect(boardTile("bench-0-0", 2)).toBe("bench-0-0");
});
