/**
 * Who is found asleep, busy or in a hunt on a new floor: only some rooms, the same ones for a seed, and never anybody
 * with a part of their own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import type { Room } from "../types";

import { readyProgress } from "../../../test/game";
import { furnishFloor } from "../floors";
import { hasBar, isBoss } from "../foes/bosses";
import { mindOf } from "../foes/mind";
import { hasName } from "../foes/state";

import { eats } from "./chains";
import { habitsOf } from "./habits";
import { placeLife } from "./placing";

/** The rooms of the first floors of a seed, before and after life is placed in them. */
function floorsOf(seed: number, last = 30): { before: Room[]; after: Room[] }[] {
	let progress = { ...readyProgress(), day: 3, deepest: 40 };
	return Array.from({ length: last }, (_, index) => {
		let floor = index + 1;
		let make = () => furnishFloor(seed, progress, floor);
		let [before, after] = [make(), make()];
		placeLife(seed, progress, { floor, rooms: after, scarce: [] });
		return { before, after };
	});
}

const FLOORS = [3, 8, 21].flatMap((seed) => floorsOf(seed));

/** Every foe of those floors, once life is in them. */
const FOES = FLOORS.flatMap(({ after }) => after.flatMap(({ foes }) => foes));

test("only some rooms have somebody asleep or busy, and fewer have a hunt", () => {
	let rooms = FLOORS.flatMap(({ after }) => after).filter(({ foes }) => foes.length > 0);
	let busy = rooms.filter(({ foes }) => foes.some((foe) => mindOf(foe).busy !== null));
	let hunts = rooms.filter(({ foes }) => foes.some((foe) => mindOf(foe).hunt !== null));
	expect(busy.length).toBeGreaterThan(0);
	expect(hunts.length).toBeGreaterThan(0);
	expect(busy.length + hunts.length).toBeLessThan(rooms.length / 2);
});

test("each one does only what its kind does", () => {
	for (let foe of FOES) {
		let { busy } = mindOf(foe);
		if (busy !== null) expect(habitsOf(foe.species)).toContain(busy.doing);
	}
});

test("whoever has a part of their own waits as always", () => {
	for (let foe of FOES) {
		if (!isBoss(foe.species) && !hasBar(foe.species) && !hasName(foe) && !foe.rare) continue;
		expect(mindOf(foe)).toMatchObject({ busy: null, hunt: null });
	}
});

test("both sides of a hunt know each other, and one eats the other", () => {
	for (let foe of FOES) {
		let { hunt } = mindOf(foe);
		if (hunt?.role !== "food") continue;
		expect(eats(hunt.hunter.species, foe.species)).toBe(true);
		expect(mindOf(hunt.hunter).hunt).toMatchObject({ role: "hunter" });
	}
});

test("the tiles, the chests and the ways of a floor stay as they were", () => {
	for (let { after, before } of FLOORS) {
		let shape = ({ fixtures, tiles }: Room) => ({ fixtures, tiles });
		expect(after.map(shape)).toEqual(before.map(shape));
	}
});

test("the same seed and day give the same life", () => {
	let tell = (floors: typeof FLOORS) =>
		floors.map(({ after }) =>
			after.map(({ foes }) =>
				foes.map((foe) => [
					foe.species,
					foe.x,
					foe.y,
					mindOf(foe).busy?.doing,
					mindOf(foe).hunt?.role,
				]),
			),
		);
	expect(tell(floorsOf(3, 6))).toEqual(tell(FLOORS.slice(0, 6)));
});
