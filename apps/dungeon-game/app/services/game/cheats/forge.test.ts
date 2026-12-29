/**
 * The equipment a cheat makes: every piece it offers can be made, comes out as it was shown and is one the
 * game itself could give, and a name is never twice in a playthrough.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { readyProgress, startGame } from "~/app/test/game";

import type { CommissionRequest } from "../economy/state";
import type { Game } from "../engine";
import type { Shape } from "../loot";
import type { Equipment } from "../types";

import { LOOT, RARITY } from "../balance";
import { capacityOf } from "../inventory";
import { isEquipment, UNIQUE_PIECES } from "../items";
import { DEFAULT_LOOK } from "../look";
import { effectsFor, kindOf, materialsFor } from "../loot";
import { namesInUse } from "../magic/objects";
import { readSave, SAVE_VERSION } from "../save";
import { TROPHIES } from "../trophies";

import { DEEPEST } from "./balance";
import { objectionTo } from "./cheats";
import {
	craftedFor,
	fitCraft,
	fitNamed,
	isHad,
	materialsAt,
	namedFor,
	namesByKind,
	piecesByGroup,
	raritiesFor,
} from "./forge";

/** Every kind of piece the cheats make. */
const PIECES = Object.values(piecesByGroup()).flat();

/** A playthrough at home with room in the bag. */
function play(): Game {
	return startGame(5, readyProgress());
}

/** A request for a piece, with whatever a test changes. */
function request(piece: Shape, change: Partial<CommissionRequest> = {}): CommissionRequest {
	return { piece, material: null, level: 9, properties: 0, chosen: [], ...change };
}

/** The last piece put in the bag. */
function last(game: Game): Equipment {
	let item = game.progress.bag.items.at(-1)!;
	if (!isEquipment(item)) throw new Error("It is not a piece");
	return item;
}

describe("made to measure", () => {
	test.each(PIECES.map((piece) => [kindOf(piece), piece] as const))(
		"a %s comes out as it was shown, in every material and rarity",
		(_, piece) => {
			for (let material of [null, ...materialsFor(piece)]) {
				for (let rarity of raritiesFor(piece)) {
					let game = play();
					let count = RARITY[rarity].properties.to;
					let chosen = effectsFor(piece).slice(0, Math.min(2, count));
					let asked = request(piece, { material, properties: count, chosen });
					let shown = craftedFor(game, asked);
					expect(game.cheat({ kind: "craft", request: asked })).toBeNull();
					expect(last(game)).toEqual(shown);
					expect(shown).toMatchObject({ rarity, level: 9, unique: null });
					expect(shown.properties).toHaveLength(count);
					let effects = shown.properties.map(({ effect }) => effect);
					expect(new Set(effects).size).toBe(count);
					expect(effects).toEqual(expect.arrayContaining(chosen));
				}
			}
		},
	);

	test("what a kind cannot have gives way to what it can, and the rest stays", () => {
		let sword = request(
			{ type: "weapon", weapon: "long-sword" },
			{ material: "wood", level: 5000 },
		);
		expect(fitCraft(sword)).toMatchObject({ material: "iron", level: DEEPEST, properties: 0 });
		let ring = request({ type: "accessory", shape: "ring" }, { material: "steel", level: -4 });
		expect(fitCraft(ring)).toMatchObject({ material: null, level: 1, properties: 1 });
		let steel = request({ type: "shield" }, { material: "steel", properties: 3 });
		expect(fitCraft(steel)).toEqual(steel);
	});

	test("each piece has an id of its own", () => {
		let game = play();
		for (let step = 0; step < 4; step++) {
			game.cheat({ kind: "craft", request: request({ type: "shield" }) });
		}
		expect(new Set(game.progress.bag.items.map(({ id }) => id)).size).toBe(4);
	});
});

describe("with a name", () => {
	test("the list has every name the game uses, once", () => {
		let listed = namesByKind().flatMap(({ names }) => names);
		expect([...listed].sort()).toEqual([...namesInUse()].sort());
	});

	test.each(Object.entries(TROPHIES))(
		"the trophy of %s is in the list of its kind",
		(_, trophy) => {
			let kind = namesByKind().find(({ names }) => names.includes(trophy.piece));
			expect(kind?.names).toContain(trophy.piece);
		},
	);

	test.each(namesInUse())("%s comes out as it was shown, with its rarity", (unique) => {
		let game = play();
		let asked = { unique, level: 30, material: null };
		let shown = namedFor(game, asked);
		expect(game.cheat({ kind: "named", request: asked })).toBeNull();
		expect(last(game)).toEqual(shown);
		let { rarity } = UNIQUE_PIECES[unique];
		expect(shown).toMatchObject({ unique, rarity, level: 30 });
	});

	test("it is never from a floor or in a material no name is found in", () => {
		let { level, material } = fitNamed({ unique: "gram", level: 1, material: "wood" });
		expect(level).toBe(LOOT.named);
		expect(materialsAt("gram", level)).toContain(material);
	});

	test("one the playthrough has cannot be made again until it is gone", () => {
		let game = play();
		let cheat = { kind: "named", request: { unique: "gram", level: 9, material: null } } as const;
		expect(game.cheat(cheat)).toBeNull();
		expect(isHad(game, "gram")).toBe(true);
		let before = structuredClone(game.progress);
		expect(game.cheat(cheat)).toBe("had");
		expect(game.progress).toEqual(before);

		let [first] = game.progress.bag.items;
		game.progress.bag.items = [];
		expect(game.cheat(cheat)).toBeNull();
		expect(last(game)).toEqual({ ...first, id: last(game).id });
		expect(last(game).id).not.toBe(first!.id);
	});
});

test("a full bag takes nothing, and the playthrough stays without a mark", () => {
	let game = play();
	let { progress } = game;
	progress.bag.items = Array.from({ length: capacityOf(progress, "bag") }, (_, index) => ({
		...craftedFor(game, request({ type: "shield" })),
		id: `held-${index}`,
	}));
	let before = structuredClone(progress);
	let cheat = { kind: "craft", request: request({ type: "shield" }) } as const;
	expect(objectionTo(game, cheat)).toBe("full");
	expect(game.cheat(cheat)).toBe("full");
	expect(game.progress).toEqual(before);
});

test("what was made is still there after the game is saved", async () => {
	let game = play();
	game.cheat({ kind: "named", request: { unique: "gram", level: 40, material: null } });
	game.cheat({ kind: "craft", request: request({ type: "shield" }, { properties: 5 }) });
	let { progress, seed } = game;
	let text = JSON.stringify({ version: SAVE_VERSION, seed, look: DEFAULT_LOOK, progress });
	expect(unwrap(await readSave(text)).progress.bag).toEqual(progress.bag);
});
