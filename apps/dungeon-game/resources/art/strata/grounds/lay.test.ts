/**
 * The grounds of the rooms: whatever matters in a fight is seen on each of them as well as on the plain floor of
 * its style, they stay on the floor of a room of any shape, and the same room is always laid the same way.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { StyleId } from "~/app/services/game/world/types";
import type { Covers } from "~/app/test/seen";

import { TILE as UNITS } from "~/app/services/game/floor";
import { bareFloor } from "~/app/services/game/floors";
import { LIT } from "~/app/services/game/world/lit";
import { stratumOfStyle } from "~/app/services/game/world/strata";
import { NEW_STYLES } from "~/app/services/game/world/types";
import { readyProgress } from "~/app/test/game";
import { MATTERS, MOST_LOST, standsOut } from "~/app/test/seen";
import { paintsOf } from "~/app/test/tiles";

import type { Pixels } from "../../sprite";
import type { WholeStratum } from "../index";

import { layRoom } from "../../layout";
import { TILE as CELL } from "../../sketch";
import { createStratum } from "../index";

import type { Grounded, PaintedGrounds } from "./lay";

import { hasGrounds, layGrounds, turnOf } from "./lay";

import { GROUNDS } from "./index";

/** A room with a corner missing, two pillars, a pond and three doors. */
const TILES = [
	"#########..########",
	"#.................#",
	"#.................#",
	"#....o............#",
	"..................#",
	"..................#",
	"#............o....#",
	"#.................#",
	"#######...........#",
	"#######...........#",
	"###########..######",
];

/** The terrain of that room. */
const TERRAIN = TILES.map((row, y) =>
	y === 2 || y === 3 ? `${".".repeat(9)}~~~${".".repeat(7)}` : ".".repeat(row.length),
);

/** Where the character is, for a floor of the first ones. */
const PLACE = { floor: 2, seed: 5 } as const;

/** The styles with grounds of their own. */
const GROUNDED = Object.keys(GROUNDS) as StyleId[];

/** The room by its place on a floor, which decides its turn. */
function roomOf(id: number, changes: Partial<Grounded["world"]> = {}): Grounded {
	let pillars = TILES.flatMap((row, y) =>
		Array.from(row).flatMap((sign, x) => (sign === "o" ? [{ x: x * UNITS, y: y * UNITS }] : [])),
	);
	return { id, pillars, tiles: TILES, world: { ground: TERRAIN, kind: "combat", ...changes } };
}

/** The floor of the room as it is laid, tile by tile. */
function floorOf(room: Grounded) {
	return layRoom({ id: room.id, tiles: [...room.tiles] }, { ...PLACE, place: "floor" }).ground;
}

/** A style as it is drawn, or as it was before any color. */
function draw(style: StyleId, isDyed: boolean): WholeStratum {
	let worn = NEW_STYLES.find((id) => id === style) ?? null;
	return createStratum(stratumOfStyle(style), 0, worn, isDyed);
}

/** The grounds of a style as numbers. */
function paint({ grounds }: WholeStratum): PaintedGrounds {
	let [one, other] = grounds!.others;
	return { others: [one.toImage(), other.toImage()], path: grounds!.path.toImage() };
}

/** How many pixels go by between two that are looked at, a number no drawing repeats at. */
const LOOKED = 5;

/** Adds the paints of a room to the ones of its usual floor, which shows wherever the others are clear. */
function coversOf({ tiles }: WholeStratum, room: Grounded, laid: Pixels | null): Covers {
	let counts = new Map<string, number>();
	for (let { tile, x, y } of floorOf(room)) {
		if (!tile.startsWith("slab-")) continue;
		let slab = paintsOf(tiles[tile]!);
		for (let row = 0; row < CELL; row++) {
			for (let column = row % LOOKED; column < CELL; column += LOOKED) {
				let at =
					laid && (((y / UNITS) * CELL + row) * laid.width + (x / UNITS) * CELL + column) * 4;
				let under = slab[row * CELL + column]!;
				let paint = laid === null ? under : over(under, laid.data.subarray(at!, at! + 4));
				counts.set(paint, (counts.get(paint) ?? 0) + 1);
			}
		}
	}
	return counts;
}

/** A pixel laid over a paint. */
function over(under: string, [red = 0, green = 0, blue = 0, clear = 0]: Uint8ClampedArray): string {
	let parts = [red, green, blue].map((part, index) => {
		let below = Number.parseInt(under.slice(1 + index * 2, 3 + index * 2), 16);
		return Math.round(below + (part - below) * (clear / 255));
	});
	return `#${parts.map((part) => part.toString(16).padStart(2, "0")).join("")}`;
}

describe.each(GROUNDED)("the grounds of the style %s", (style) => {
	let dyed = draw(style, true);
	let plain = draw(style, false);
	let painted = paint(dyed);

	test.each([0, 1, 2])("let whatever matters be seen on ground %i", (id) => {
		let room = roomOf(id);
		let laid = coversOf(dyed, room, layGrounds(painted, room, floorOf(room), PLACE));
		let before = coversOf(plain, room, null);
		for (let [name, color, strength] of MATTERS) {
			let share = standsOut(laid, color, strength) / standsOut(before, color, strength);
			expect(share, name).toBeGreaterThan(1 - MOST_LOST);
		}
	});
});

describe("the ground of a room", () => {
	let painted = paint(draw("caves", true));
	let lay = (room: Grounded) => layGrounds(painted, room, floorOf(room), PLACE);
	let isLaid = ({ data, width }: Pixels, x: number, y: number) =>
		data[(Math.floor(y * CELL) * width + Math.floor(x * CELL)) * 4 + 3]! > 0;

	test("takes turns from room to room", () => {
		let turns = [0, 1, 2, 3].map((id) => turnOf({ id }, PLACE));
		expect(new Set(turns.slice(0, 3))).toEqual(new Set([0, 1, 2]));
		expect(turns[3]).toBe(turns[0]);
	});

	test("is always the same in the same room, and another in the next ones", () => {
		expect(lay(roomOf(4)).data).toEqual(lay(roomOf(4)).data);
		expect(lay(roomOf(4)).data).not.toEqual(lay(roomOf(7)).data);
	});

	test("stays as it was once a pillar breaks", () => {
		let whole = roomOf(4);
		let broken = { ...whole, tiles: TILES.map((row) => row.replace("o", ".")) };
		expect(lay(broken).data).toEqual(lay(whole).data);
	});

	test("covers the whole floor when it is another one", () => {
		let id = [0, 1, 2].find((one) => turnOf({ id: one }, PLACE) === 1)!;
		let laid = lay(roomOf(id));
		for (let [y, row] of TILES.entries()) {
			for (let [x, sign] of Array.from(row).entries()) {
				let isInside = x > 0 && y > 0 && x < row.length - 1 && y < TILES.length - 1;
				if (isInside && sign !== "#")
					expect(isLaid(laid, x + 0.5, y + 0.5), `${x},${y}`).toBe(true);
			}
		}
	});

	test("has a path from each of its doors", () => {
		let id = [0, 1, 2].find((one) => turnOf({ id: one }, PLACE) === 0)!;
		let laid = lay(roomOf(id));
		for (let [x, y] of [
			[10, 1.3],
			[1.3, 5],
			[12, 9.7],
		] as const) {
			expect(isLaid(laid, x, y), `${x},${y}`).toBe(true);
		}
	});

	test("is only the usual one in the rooms with scenery or light of their own", () => {
		expect(hasGrounds({ kind: "combat" })).toBe(true);
		expect(hasGrounds({ kind: "combat", adorned: true })).toBe(false);
		for (let kind of LIT) expect(hasGrounds({ kind }), kind).toBe(false);
	});

	test("moves nothing of what the seed places", () => {
		let before = JSON.stringify(bareFloor(PLACE.seed, readyProgress(), PLACE.floor));
		lay(roomOf(4));
		expect(JSON.stringify(bareFloor(PLACE.seed, readyProgress(), PLACE.floor))).toBe(before);
	});
});
