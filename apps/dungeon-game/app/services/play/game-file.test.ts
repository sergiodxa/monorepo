/**
 * A game goes to a file and comes back whole, and a file that is something else, damaged, from a later
 * version or about a life that already ended says which of those it is.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { beforeEach, expect, test, vi } from "vitest";

import { Game } from "~/app/services/game/engine";
import { DEFAULT_LOOK } from "~/app/services/game/look";
import { readSave } from "~/app/services/game/save";
import { emptyCemetery } from "~/app/services/game/world/cemetery";
import { newWorld } from "~/app/services/game/world/memory";
import { readyProgress } from "~/app/test/game";
import { BEFORE_ITEMS } from "~/app/test/old-save";

import type { KeptGame } from "./slots";

import { fromFile, toFile } from "./game-file";
import { keepGraveyard } from "./graveyard";

const BUILD = Date.UTC(2026, 11, 27, 22, 0);

beforeEach(() => {
	let kept = new Map<string, string>();
	vi.stubGlobal("localStorage", {
		getItem: (key: string) => kept.get(key) ?? null,
		setItem: (key: string, value: string) => void kept.set(key, value),
	});
	vi.stubGlobal("document", {
		documentElement: { dataset: { version: BUILD.toString(36) } },
	});
});

/** A game with some days behind it, as the page has it once it was opened. */
function playedGame({ hardcore = false } = {}): KeptGame {
	let world = newWorld({ seed: 8, run: "one", hardcore });
	let progress = { ...readyProgress({ world }), god: "tyr" as const, day: 23, coins: 41 };
	void new Game(8, progress);
	return { seed: 8, look: DEFAULT_LOOK, progress, trip: null };
}

/** What a file says once a person changed something in it. */
async function edited(change: (save: Record<string, unknown>) => void): Promise<Blob> {
	let save = JSON.parse(await toFile(playedGame()).text()) as Record<string, unknown>;
	change(save);
	return new Blob([JSON.stringify(save)]);
}

test("a game comes back from its file as it was", async () => {
	let game = playedGame();
	let file = toFile(game);
	let filed = await fromFile(file);

	expect(file.name).toBe("dungeon-game-tyr-day-23.json");
	expect(filed).toMatchObject({ game: { seed: 8, look: DEFAULT_LOOK } });
	if (typeof filed === "string") return;
	expect(filed.game.progress).toEqual(game.progress);
	let read = await readSave(filed.stored);
	expect(read).toMatchObject({ status: "success", data: { progress: { day: 23, coins: 41 } } });
	expect(JSON.parse(filed.stored)).toMatchObject({ build: BUILD.toString(36) });
});

test("a save from an old version of the game comes in too", async () => {
	expect(await fromFile(new Blob([BEFORE_ITEMS]))).toMatchObject({
		game: { progress: { day: 19, deepest: 7 } },
	});
});

test("what a person changed by hand comes in when it can be played", async () => {
	let richer = await edited((save) => Object.assign(save.progress as object, { coins: 9999 }));

	expect(await fromFile(richer)).toMatchObject({ game: { progress: { coins: 9999 } } });
});

test.each([
	["nothing", ""],
	["a photo", "\u0089PNG\r\n"],
	["a list", "[1,2]"],
	["null", "null"],
	["the file of something else", '{"name":"notes","version":1}'],
	["half a game", BEFORE_ITEMS.slice(0, -60)],
])("%s is broken", async (_, text) => {
	expect(await fromFile(new Blob([text]))).toBe("broken");
});

test("a game with a piece that does not exist is broken", async () => {
	let wrong = await edited((save) => Object.assign(save.progress as object, { god: "nobody" }));

	expect(await fromFile(wrong)).toBe("broken");
});

test("a file of a later version waits for the update", async () => {
	let later = await edited((save) => (save.build = (BUILD + 60_000).toString(36)));

	expect(await fromFile(later)).toBe("newer");
});

test("a copy of an only life opens while the character lives, and never once they fell", async () => {
	let file = toFile(playedGame({ hardcore: true }));
	expect(await fromFile(file)).toMatchObject({ game: { progress: { day: 23 } } });

	keepGraveyard({ ...emptyCemetery(), ended: ["one"] });
	expect(await fromFile(file)).toBe("ended");
});
