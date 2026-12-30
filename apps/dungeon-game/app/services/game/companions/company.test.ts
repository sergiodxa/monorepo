/**
 * The companions along a trip: they go in with the character, follow them through doors and stairs, wait in a
 * saved trip as they were, and leave when it ends.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { SavedTrip } from "../trip/save";

import { goDown, growthAt, readyProgress } from "../../../test/game";
import { bringAllies } from "../allies/company";
import { Game, NO_CONTROLS } from "../engine";
import { DEFAULT_LOOK } from "../look";
import { readSave, SAVE_VERSION } from "../save";

import type { CompanionId } from "./cast";

import { companionsOf } from "./company";
import { noCompany } from "./state";

/** A playthrough with some companions hired for its next trip. */
function withHired(...names: CompanionId[]): Game {
	let progress = { ...readyProgress(), deepest: 6, growth: growthAt(3) };
	progress.company = {
		...noCompany(),
		hired: names.map((who) => ({ who, paid: 0, day: 1 })),
	};
	return new Game(7, progress);
}

/** The game that opens from what is written of another, with its trip changed when a test asks for it. */
async function reopen(game: Game, change = (trip: SavedTrip) => trip): Promise<Game> {
	let { progress, seed } = game;
	let trip = change(structuredClone(game.describeTrip()!));
	let written = { version: SAVE_VERSION, seed, look: DEFAULT_LOOK, progress, trip };
	let read = await readSave(JSON.stringify(written));
	if (!isSuccess(read)) throw read.error;
	return new Game(read.data.seed, read.data.progress, { trip: read.data.trip });
}

/** Who is beside the character, in order. */
function names(game: Game): CompanionId[] {
	return companionsOf(game).map(({ mate }) => mate.who);
}

describe("a trip", () => {
	test("begins with everybody hired beside the character, who say something", () => {
		let game = withHired("adventurer-1", "adventurer-14");
		goDown(game);
		expect(names(game)).toEqual(["adventurer-1", "adventurer-14"]);
		let events = game.takeEvents();
		expect(events.filter(({ kind }) => kind === "companion-joined")).toHaveLength(2);
		expect(events).toContainEqual(expect.objectContaining({ kind: "companion-spoke" }));
		for (let { x, y } of companionsOf(game)) {
			expect(Math.hypot(x - game.hero.x, y - game.hero.y)).toBeLessThan(60);
		}
	});

	test("takes them along to another room, and leaves whoever kneels to the Guild", () => {
		let game = withHired("adventurer-1", "adventurer-2");
		goDown(game);
		let [first] = companionsOf(game);
		first!.action = { kind: "kneel", time: 1 };
		bringAllies(game);
		expect(names(game)).toEqual(["adventurer-2"]);
		expect(game.progress.company.resting).toMatchObject([{ who: "adventurer-1" }]);
	});

	test("keeps near a character who runs on an animal, with nobody left behind", () => {
		let game = withHired("adventurer-1", "adventurer-14");
		goDown(game);
		for (let room of game.rooms) room.foes = [];
		game.cheat({ kind: "lasting", cheat: "mount", isOn: true });
		game.step(NO_CONTROLS);
		game.hero.mount!.isRidden = true;
		game.takeEvents();
		for (let step = 0; step < 480; step++) {
			let way = step % 180 < 90 ? 1 : -1;
			game.step({ ...NO_CONTROLS, run: true, move: { x: way, y: 0 } });
		}
		expect(game.takeEvents().map(({ kind }) => kind)).not.toContain("ally-back");
	});

	test("goes on where it was saved, with each of them as they were", async () => {
		let game = withHired("adventurer-1", "adventurer-2");
		goDown(game);
		let [first, second] = companionsOf(game);
		first!.life = 0.4;
		first!.mate.wasHelped = true;
		Object.assign(second!, { life: 0, action: { kind: "kneel", time: 6 } });
		let next = await reopen(game);
		expect(companionsOf(next)).toMatchObject([
			{ life: 0.4, x: first!.x, y: first!.y, mate: { who: "adventurer-1", wasHelped: true } },
			{ life: 0, action: { kind: "kneel", time: 6 }, mate: { who: "adventurer-2" } },
		]);
	});

	test("saved before they fought has everybody hired beside the character, whole", async () => {
		let game = withHired("adventurer-3");
		goDown(game);
		companionsOf(game)[0]!.life = 0.2;
		let next = await reopen(game, (trip) => ({ ...trip, companions: undefined }));
		expect(companionsOf(next)).toMatchObject([{ life: 1, mate: { who: "adventurer-3" } }]);
	});

	test("without anybody hired writes nothing of them", () => {
		let game = withHired();
		goDown(game);
		expect(game.describeTrip()).not.toHaveProperty("companions");
	});

	test("plays the same twice with the same buttons", () => {
		let play = () => {
			let game = withHired("adventurer-1", "adventurer-14");
			goDown(game);
			for (let step = 0; step < 300; step++) {
				game.step({ ...NO_CONTROLS, move: { x: Math.sin(step / 40), y: 0 } });
			}
			return companionsOf(game).map(({ facing, x, y }) => ({ facing, x, y }));
		};
		expect(play()).toEqual(play());
	});
});
