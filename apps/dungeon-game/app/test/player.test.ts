/**
 * The scripted player in the fights that could last forever: an archer with a pillar in the way, or with
 * the foe against a wall, still finds a shot, so a measure never stops at one of them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { TILE } from "../services/game/floor";

import { arena, CENTER, dummy, hold, weapon } from "./arena";
import { Player } from "./player";

/** A player that says what it would press now. */
class Archer extends Player {
	/** The buttons of the next step, before the time it takes to press them. */
	decide(): ReturnType<Player["act"]> {
		return this.act();
	}
}

describe("an archer", () => {
	test("walks around a pillar with the string already drawn", () => {
		let game = arena({ right: weapon("bow") }, [dummy(1, 60)]);
		let row = Math.floor(CENTER.y / TILE);
		let column = Math.floor((CENTER.x + 30) / TILE);
		game.room.tiles = game.room.tiles.map((line, index) =>
			index === row || index === row - 1
				? `${line.slice(0, column)}o${line.slice(column + 1)}`
				: line,
		);
		hold(game, { right: true }, 0.2);
		expect(game.hero.action.kind).toBe("charge");

		let { move, right } = new Archer(game, "careful", 1).decide();
		expect(right).toBe(true);
		expect(Math.hypot(move?.x ?? 0, move?.y ?? 0)).toBeCloseTo(1);
	});

	test("shoots at a foe against the lower wall from beside it", () => {
		let game = arena({ right: weapon("bow") }, [dummy(1, 60, 55)]);
		Object.assign(game.hero, { x: CENTER.x + 58, y: CENTER.y + 55 });

		expect(new Player(game, "careful", 1).fight(20)).toBe(true);
	});
});
