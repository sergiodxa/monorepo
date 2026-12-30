/**
 * The plain floor of a lit place is painted before the character gets there, both on the floor they are on and on the
 * next one, so they never wait in the dark for it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import type { Artwork } from "~/resources/art/artwork";
import type { LookedAt } from "~/resources/art/strata/paint";

import { Game } from "~/app/services/game/engine";
import { createFloor } from "~/app/services/game/floor";
import { bareFloor } from "~/app/services/game/floors";
import { FIRST_GUARDED } from "~/app/services/game/foes/guards";
import { isLitRoom } from "~/app/services/game/world/lit";
import { readyProgress } from "~/app/test/game";
import { lookOf } from "~/resources/art/strata/paint";

import { paintAhead } from "./world";

/** The floors whose plain look is asked for while the character is on a floor. */
function plainFloors(floor: number): number[] {
	let game = new Game(5);
	let { world } = game.progress;
	Object.assign(game, { place: "floor", floor, rooms: createFloor(5, { floor, day: 1, world }) });
	let asked = new Set<number>();
	let stratumOf = (world: LookedAt, at: number) => {
		if (!lookOf(world, at).isDyed) asked.add(at);
		return null;
	};
	paintAhead({ stratumOf } as unknown as Artwork, game);
	expect(game.floor).toBe(floor);
	expect(asked.has(floor)).toBe(game.rooms.some(isLitRoom));
	return [...asked];
}

test("the safe zone below is painted from the floor above it", () => {
	expect(plainFloors(4)).toContain(5);
	expect(plainFloors(5)).toContain(5);
	expect(plainFloors(2)).toEqual([]);
});

test("the den of a dragon is painted from anywhere on its floor", () => {
	let progress = readyProgress();
	let game = new Game(5, progress);
	let rooms = bareFloor(5, progress, FIRST_GUARDED);
	Object.assign(game, { place: "floor", floor: FIRST_GUARDED, rooms, current: 0 });
	let asked: unknown[] = [];
	let stratumOf = ({ den }: LookedAt) => {
		asked.push(den);
		return null;
	};
	paintAhead({ stratumOf } as unknown as Artwork, game);
	expect(asked).toContain("fafnir");
});
