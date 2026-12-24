/**
 * The line at the bottom of the window keeps to a corner where nobody is, and goes away when somebody
 * is in both.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { beforeEach, expect, test } from "vitest";

import type { Game } from "~/app/services/game/engine";

import { startGame } from "~/app/test/game";

import { clearCorner } from "./clearing";

let game: Game;

/** A window with the size of a room, and a line of text a third as wide. */
function strip(height = 192) {
	return {
		window: { width: 320, height },
		line: { width: 110, height: 16 },
		origin: { x: 0, y: (height - 192) / 2 },
	};
}

/** Puts an arrow somewhere in the room. */
function shoot(x: number, y: number): void {
	game.arrows.push({ x, y } as Game["arrows"][number]);
}

beforeEach(() => {
	game = startGame(7);
	Object.assign(game.hero, { x: 160, y: 80 });
});

test("stays in its corner while everybody is far", () => {
	expect(clearCorner(game, strip(), "left")).toBe("left");
	expect(clearCorner(game, strip(), "right")).toBe("right");
});

test("goes to the other corner when somebody comes, and stays there after they leave", () => {
	shoot(60, 180);
	expect(clearCorner(game, strip(), "left")).toBe("right");
	game.arrows = [];
	expect(clearCorner(game, strip(), "right")).toBe("right");
});

test("goes away while there is somebody in both corners", () => {
	shoot(60, 180);
	Object.assign(game.hero, { x: 280, y: 184 });

	expect(clearCorner(game, strip(), "left")).toBeNull();
});

test("the space around the room is free whoever stands at its edge", () => {
	shoot(60, 170);

	expect(clearCorner(game, strip(250), "left")).toBe("left");
});
