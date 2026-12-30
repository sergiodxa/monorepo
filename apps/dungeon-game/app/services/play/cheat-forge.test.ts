/**
 * What the player chooses about the equipment of the cheats, which is always a piece that can be made, and
 * what happens when it cannot be made now.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { beforeEach, describe, expect, test, vi } from "vitest";

import type { Game } from "~/app/services/game/engine";

import { namesInUse } from "~/app/services/game/magic/objects";
import { piecesOf, SETS } from "~/app/services/game/sets/kinds";
import { readyProgress, startGame } from "~/app/test/game";

import type { Play } from "./play";

import { CheatDesk } from "./cheat-desk";
import { CHEAT_WINDOWS, MARK_ID } from "./cheat-ids";
import { translatorFor } from "./language";

let engine: Game;
let desk: CheatDesk;
let show = vi.fn();
let sound = vi.fn();

beforeEach(() => {
	show.mockClear();
	sound.mockClear();
	vi.stubGlobal("document", {
		activeElement: null,
		querySelector: () => null,
		querySelectorAll: () => [],
	});
	vi.stubGlobal("HTMLInputElement", class {});
	engine = startGame(7, readyProgress());
	desk = new CheatDesk({
		engine,
		playthrough: { save: vi.fn() },
		screens: { show, close: vi.fn(), open: vi.fn() },
		sounds: { play: sound },
		t: translatorFor("en"),
		update: vi.fn(async () => {}),
	} as unknown as Play);
	desk.forge.open();
});

describe("the equipment", () => {
	test("the pointer picks a kind, which keeps what it can have too", async () => {
		let { forge } = desk;
		expect(forge.chosen).toBe("dagger");
		forge.pickMaterial("orichalcum");
		forge.pickRarity("epic");
		forge.follow("trade:hammer");
		expect(forge.piece).toMatchObject({ weapon: "hammer", material: "orichalcum", rarity: "epic" });
		forge.follow("trade:ring");
		expect(forge.piece).toMatchObject({ type: "accessory", rarity: "epic" });
		forge.follow("back");
		expect(forge.chosen).toBe("ring");
		await forge.take("shield");
		expect(forge.chosen).toBe("shield");
		expect(show).toHaveBeenCalledWith(CHEAT_WINDOWS.piece);
	});

	test("a property too many takes the place of the last one, and a second press lets go", () => {
		let { forge } = desk;
		forge.pickRarity("uncommon");
		forge.flipEffect("burn");
		forge.flipEffect("poison");
		expect(forge.piece.properties.map(({ effect }) => effect)).toEqual(["poison"]);
		forge.flipEffect("poison");
		expect(forge.cheat).toMatchObject({ request: { chosen: [], properties: 1 } });
	});

	test("each set is whole under the name of whoever it belongs to", async () => {
		let { forge } = desk;
		await forge.turnTo("sets");
		expect(forge.groups).toHaveLength(SETS.length);
		let group = forge.groups.find(({ id }) => id === "kagutsuchi")!;
		expect(group.name).toContain("Kagutsuchi");
		expect(group.entries.map(({ id }) => id)).toEqual(piecesOf("kagutsuchi"));
		expect(forge.chosen).toBe(piecesOf(SETS[0]!)[0]);
		await forge.take("kagutsuchi-body");
		expect(forge.cheat).toMatchObject({ kind: "named", request: { unique: "kagutsuchi-body" } });
		await forge.turnTo("named");
		expect(forge.groups.flatMap(({ entries }) => entries).map(({ id }) => id)).toContain(
			forge.chosen,
		);
	});

	test("the names are all there, and the one made is marked", async () => {
		let { forge } = desk;
		await forge.turnTo("sets");
		let ofSets = forge.groups.flatMap((group) => group.entries.map(({ id }) => id));
		await forge.turnTo("named");
		let entries = () => forge.groups.flatMap((group) => group.entries);
		let all = new Set([...ofSets, ...entries().map(({ id }) => id)]);
		expect(all).toEqual(new Set(namesInUse()));
		expect(entries().some(({ isHad }) => isHad)).toBe(false);
		await forge.take("gram");
		engine.progress.cheats.used = true;
		desk.use(forge.cheat);
		expect(
			entries()
				.filter(({ isHad }) => isHad)
				.map(({ id }) => id),
		).toEqual(["gram"]);
	});

	test("one that cannot be made only sounds, and asks nothing", () => {
		vi.spyOn(engine.progress.bag, "items", "get").mockReturnValue(
			Array.from({ length: 999 }, () => engine.progress.gear.right!),
		);
		desk.use(desk.forge.cheat);
		expect(sound).toHaveBeenCalledWith("refuse", expect.any(Number));
		expect(show).not.toHaveBeenCalled();
		expect(engine.progress.cheats.used).toBe(false);
	});

	test("the first one asks before the playthrough is marked", () => {
		desk.use(desk.forge.cheat);
		expect(show).toHaveBeenCalledWith(MARK_ID);
		expect(engine.progress.bag.items).toHaveLength(0);
		desk.accept();
		expect(engine.progress.bag.items).toHaveLength(1);
		expect(engine.progress.cheats.used).toBe(true);
	});
});
