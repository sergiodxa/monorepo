/**
 * Checks what a pack is told when it is wrong, since its author sees nothing else, and that every pack of
 * the app can be written to a file and read again.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";
import { expect, test } from "vitest";

import type { PackSource } from "~/app/services/engine/pack";

import { paintSheet } from "~/resources/art/sheet";

import { MEDIEVAL } from "./medieval";

import { parsePack, SOURCES } from ".";

/** The problems of the medieval pack once something in it changes. */
function problemsOf(change: (pack: PackSource) => void): ReadonlyArray<string> {
	let copy = structuredClone(MEDIEVAL);
	change(copy);
	let pack = parsePack(JSON.stringify(copy));
	return isFailure(pack) ? pack.error.problems : [];
}

test.each(SOURCES.map((source) => [source.id, source] as const))(
	"%s survives a trip through a file",
	(_, source) => {
		let pack = parsePack(JSON.stringify(source));
		expect(isFailure(pack) ? pack.error.problems : []).toEqual([]);
	},
);

test.each<[string, (pack: PackSource) => void, string]>([
	["a capability nobody knows", (pack) => (pack.entities["knight"]!["fly"] = {}), "fly"],
	[
		"a unit nobody defined",
		(pack) => (pack.entities["barracks"]!["produce"] = ["wizard"]),
		"wizard",
	],
	["a look that is not there", (pack) => (pack.entities["knight"]!.look = "dragon"), "dragon"],
	["a piece of wall nobody drew", (pack) => delete pack.looks["wall-7"], "wall-7"],
	["a gate drawn only closed", (pack) => delete pack.looks["gate-y-open"], "gate-y-open"],
	["a building no page shows", (pack) => pack.buildPages!.pop(), "barracks"],
	[
		"a market for something else",
		(pack) => (pack.entities["market"]!["exchange"] = { money: "salt", goods: [], lot: 1, fee: 0 }),
		"salt",
	],
	["a shot that is not there", (pack) => (pack.shots = {}), "arrow"],
	["a look that is no drawing", (pack) => (pack.looks["knight"] = { model: 3 }), "knight"],
	[
		"an effect on nobody",
		(pack) => pack.factions["franks"]!.effects.push({ on: "#dragon", path: "cost", multiply: 2 }),
		"#dragon",
	],
])("says where %s is", (_, change, word) => {
	expect(problemsOf(change).join("\n")).toContain(word);
});

test("something that is not JSON is told so", () => {
	let pack = parsePack("{");
	expect(isFailure(pack) && pack.error.problems).toEqual(["This file is not JSON."]);
});

test("a sheet has a row for each way a unit faces and one for a building", async () => {
	let knight = await paintSheet({
		name: "k",
		look: MEDIEVAL.looks["knight"] as never,
		team: "#00f",
	});
	let house = await paintSheet({ name: "h", look: MEDIEVAL.looks["house"] as never, team: "#00f" });
	if (isFailure(knight)) throw knight.error;
	if (isFailure(house)) throw house.error;
	expect([knight.data.rows, knight.data.frames.act.count, house.data.rows]).toEqual([8, 4, 1]);
	expect(house.data.data.some((value) => value > 0)).toBe(true);
});

test("a ship faces every way and has a drawing of its own for when it strikes", async () => {
	let look = MEDIEVAL.looks["fire-ship"] as never;
	let ship = await paintSheet({ name: "f", look, team: "#00f" });
	if (isFailure(ship)) throw ship.error;
	let { cell, data, frames, rows, width } = ship.data;
	expect([rows, frames.idle, frames.act]).toEqual([
		8,
		{ from: 0, count: 1 },
		{ from: 1, count: 1 },
	]);
	let solidIn = (column: number) => {
		let solid = 0;
		for (let y = 0; y < cell.height; y++) {
			for (let x = 0; x < cell.width; x++) {
				if (data[(y * width + column * cell.width + x) * 4 + 3]! > 250) solid += 1;
			}
		}
		return solid;
	};
	expect(solidIn(0)).toBeGreaterThan(1000);
	expect(solidIn(1)).toBeGreaterThan(solidIn(0));
});
