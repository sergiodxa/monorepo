/**
 * As many games side by side as the browser has room for: the one from before there were places is the first,
 * each is saved, lost and deleted on its own, and a new one never takes the place of another.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { beforeEach, describe, expect, test, vi } from "vitest";

import { Game } from "~/app/services/game/engine";
import { DEFAULT_LOOK } from "~/app/services/game/look";
import { SAVE_VERSION } from "~/app/services/game/save";
import { newWorld } from "~/app/services/game/world/memory";
import { readyProgress } from "~/app/test/game";
import { BEFORE_ITEMS } from "~/app/test/old-save";

import type { Play } from "./play";

import { Entrance, START_ID } from "./entrance";
import { handOver } from "./game-file";
import { DELETE_ID, Games, GAMES_ID, PLACE_ID } from "./games";
import { Playthrough } from "./playthrough";
import { Run } from "./run";
import { hasRoom, takenSlots } from "./slots";

vi.mock("~/resources/art/artwork", () => ({
	createArtwork: async () => ({ stratumOf: () => null }),
	createStand: async () => ({ walk: { down: [] } }),
	createWardrobe: async () => ({
		armored: { walk: { down: [] } },
		bare: { walk: { down: [] } },
	}),
}));

vi.mock("./game-file", async (original) => ({
	...(await original<typeof import("./game-file")>()),
	handOver: vi.fn(async () => true),
}));

/** Where the browser keeps the first games, the first one under the name it always had. */
const KEYS = ["dungeon-game:save", "dungeon-game:save-2", "dungeon-game:save-3"] as const;

/** A browser that keeps up to a number of characters, and refuses whatever goes past them as a whole. */
function browserOf(room: number) {
	let kept = new Map<string, string>();
	return {
		get length() {
			return kept.size;
		},
		key: (index: number) => [...kept.keys()][index] ?? null,
		getItem: (key: string) => kept.get(key) ?? null,
		setItem(key: string, value: string) {
			let others = [...kept].filter(([name]) => name !== key);
			let size = others.reduce((sum, [name, text]) => sum + name.length + text.length, 0);
			if (size + key.length + value.length > room) throw new Error("full");
			kept.set(key, value);
		},
		removeItem: (key: string) => void kept.delete(key),
	};
}

beforeEach(() => {
	vi.stubGlobal("localStorage", browserOf(5_000_000));
	vi.stubGlobal("document", { querySelectorAll: () => [], activeElement: null });
});

/** Fills the browser until fewer characters than a grown game needs are left. */
function fill(): void {
	localStorage.setItem("something-else", "0".repeat(4_850_000));
}

/** A game as the browser keeps it, in the dungeon with that number. */
function savedGame(seed: number, { hardcore = false } = {}): string {
	let world = newWorld({ seed, run: `run-${seed}`, hardcore });
	let progress = { ...readyProgress({ world }), god: "tyr" };
	return JSON.stringify({ version: SAVE_VERSION, seed, look: DEFAULT_LOOK, progress, trip: null });
}

/** Leaves these games in their places, in order. */
function keep(...games: ReadonlyArray<string | null>): void {
	for (let [index, game] of games.entries()) {
		if (game !== null) localStorage.setItem(KEYS[index]!, game);
	}
}

/** Has the character fall where they are. */
function fall(engine: Game): void {
	for (let hit = 0; hit < 20 && engine.hero.action.kind !== "fallen"; hit++) {
		engine.hero.safe = 0;
		engine.strikeHero({ power: 999, direction: { x: 1, y: 0 } });
	}
	expect(engine.hero.action.kind).toBe("fallen");
}

/** What each place has now. */
function stored(): Array<string | null> {
	return KEYS.map((key) => localStorage.getItem(key));
}

/** The number of the dungeon of a place, or null when it is free. */
function seedAt(place: number): number | null {
	let game = localStorage.getItem(KEYS[place - 1]!);
	return game === null ? null : (JSON.parse(game) as { seed: number }).seed;
}

/** A page of the game with its title on it. */
async function openPage() {
	let screens = { open: vi.fn(async () => {}), show: vi.fn(), close: vi.fn() };
	let page = {
		screens,
		playthrough: new Playthrough({
			signal: new AbortController().signal,
			update: async () => {},
		}),
		notices: { say: vi.fn(), clear: vi.fn(), follow: vi.fn() },
		settings: { options: { learned: [] }, teacher: { learned: [] }, remember: vi.fn(), t: String },
		sounds: { blocked: false, play: vi.fn() },
		keeping: { ask: vi.fn() },
		input: { device: "keyboard" },
		version: { play: vi.fn() },
		update: async () => {},
		get engine() {
			return page.playthrough.engine;
		},
		openPlaythrough: (next: Game, look: typeof DEFAULT_LOOK) =>
			void page.playthrough.open(next, look),
	} as unknown as Play;
	let entrance = new Entrance(page);
	let games = new Games(page);
	let run = new Run(page);
	Object.assign(page, { entrance, games, run });
	await entrance.showTitle();
	return { entrance, games, page, playthrough: page.playthrough, run, screens };
}

/** Makes the character of a new game and begins, in a dungeon with a number when there is one. */
async function begin({ entrance, run }: Awaited<ReturnType<typeof openPage>>, seed: number) {
	await entrance.prepare();
	run.choose();
	run.change("number", String(seed));
	await entrance.begin();
}

describe("the game to continue", () => {
	test("is the one kept before there were places, which is game 1 and stays whole", async () => {
		keep(BEFORE_ITEMS);
		let { entrance, games, playthrough } = await openPage();

		expect(playthrough.hasSave).toBe(true);
		expect(playthrough.engine.progress).toMatchObject({ day: 19, deepest: 7, coins: 1600 });
		expect(games.places.map(({ slot }) => slot)).toEqual([1]);

		entrance.enter();
		playthrough.save();
		expect(seedAt(1)).toBe(481_516);
		expect(stored().slice(1)).toEqual([null, null]);
	});

	test("is the last one played, after the page is opened again", async () => {
		keep(savedGame(1), savedGame(2), savedGame(3));
		let first = await openPage();
		expect(first.playthrough.engine.seed).toBe(1);
		await first.games.pick(3);
		expect(first.playthrough.engine.seed).toBe(3);

		expect((await openPage()).playthrough.engine.seed).toBe(3);
	});

	test("is another one when the last one played is gone", async () => {
		keep(null, savedGame(2));
		localStorage.setItem("dungeon-game:slot", "3");

		expect((await openPage()).playthrough.engine.seed).toBe(2);
	});

	test("is the first of the list, and the rest keep the order of their numbers", async () => {
		keep(savedGame(1), savedGame(2), savedGame(3));
		localStorage.setItem("dungeon-game:slot", "2");
		let { games } = await openPage();

		expect(games.next).toBe(2);
		expect(games.listed.map(({ slot }) => slot)).toEqual([2, 1, 3]);
	});

	test("is none on a first visit", async () => {
		let { games, playthrough } = await openPage();

		expect(playthrough.hasSave).toBe(false);
		expect(games.hasAny).toBe(false);
	});

	test("goes on in this page when the browser keeps nothing", async () => {
		let page = await openPage();
		vi.stubGlobal("localStorage", {
			getItem: () => null,
			setItem: () => {
				throw new Error("full");
			},
		});
		await page.games.startNew();
		await begin(page, 5);
		let { engine } = page.playthrough;
		await page.entrance.showTitle();

		expect(page.playthrough.engine).toBe(engine);
		expect(page.playthrough.hasSave).toBe(true);
	});
});

describe("saving", () => {
	test("writes the game being played, and leaves the others as they were", async () => {
		keep(savedGame(1), savedGame(2), savedGame(3));
		let before = stored();
		let { games, playthrough } = await openPage();
		await games.pick(2);
		playthrough.engine.progress.coins = 777;
		expect(playthrough.save()).toBe(true);

		expect(stored()).toEqual([before[0], expect.stringContaining('"coins":777'), before[2]]);
	});

	test("a fall with one life erases only its own game, and the title goes on with another", async () => {
		keep(savedGame(1), savedGame(2, { hardcore: true }), savedGame(3));
		let before = stored();
		let { entrance, games, playthrough, run } = await openPage();
		await games.pick(2);
		fall(playthrough.engine);
		await run.end();
		expect(stored()).toEqual([before[0], null, before[2]]);

		await entrance.showTitle();
		expect(playthrough.engine.seed).toBe(1);
		expect(stored()).toEqual([before[0], null, before[2]]);
	});
});

describe("a new game", () => {
	test("goes to the first free number", async () => {
		keep(savedGame(1), null, savedGame(3));
		let before = stored();
		let page = await openPage();
		await page.games.startNew();
		expect(page.screens.open).toHaveBeenLastCalledWith(START_ID);
		await begin(page, 22);

		expect(seedAt(2)).toBe(22);
		expect([stored()[0], stored()[2]]).toEqual([before[0], before[2]]);
		expect((await openPage()).playthrough.engine.seed).toBe(22);
	});

	test("goes after the others however many there are, and leaves them as they were", async () => {
		keep(savedGame(1), savedGame(2), savedGame(3));
		let before = stored();
		for (let seed = 4; seed <= 12; seed++) {
			let page = await openPage();
			await page.games.startNew();
			await begin(page, seed);
		}

		let { games } = await openPage();
		expect(takenSlots()).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
		expect(games.places.map(({ kept }) => (kept as { seed: number }).seed)).toEqual(takenSlots());
		expect(stored()).toEqual(before);
	});

	test("leaves alone a game that another tab began meanwhile", async () => {
		keep(savedGame(1));
		let page = await openPage();
		await page.games.startNew();
		keep(null, savedGame(2));
		await begin(page, 33);

		expect([1, 2, 3].map(seedAt)).toEqual([1, 2, 33]);
	});

	test("never takes the place of something it cannot read, which choosing leaves as it is", async () => {
		keep("{broken");
		let page = await openPage();
		expect(page.playthrough.hasSave).toBe(false);
		await page.games.pick(1);
		expect(page.screens.show).not.toHaveBeenCalledWith(DELETE_ID);

		await page.games.startNew();
		await begin(page, 22);
		expect(stored()[0]).toBe("{broken");
		expect(seedAt(2)).toBe(22);
	});
});

describe("a browser with no room left", () => {
	test("says so before a new game is begun, and keeps every game", async () => {
		keep(savedGame(1), savedGame(2));
		let before = stored();
		fill();
		let page = await openPage();
		await page.games.startNew();

		expect(page.screens.open).toHaveBeenLastCalledWith(GAMES_ID);
		expect(page.screens.open).not.toHaveBeenCalledWith(START_ID);
		expect(page.games.isFull).toBe(true);
		expect(stored()).toEqual(before);
		expect(localStorage.getItem("dungeon-game:room")).toBeNull();
	});

	test("has room again once enough is deleted", async () => {
		keep(savedGame(1), savedGame(2).replace('"look"', `"filler":"${"0".repeat(300_000)}","look"`));
		localStorage.setItem("something-else", "0".repeat(4_600_000));
		let page = await openPage();
		await page.games.startNew();
		expect(page.games.isFull).toBe(true);
		await page.games.askDelete(2);
		await page.games.delete();

		expect(page.games.isFull).toBe(false);
		await page.games.startNew();
		expect(page.screens.open).toHaveBeenLastCalledWith(START_ID);
	});

	test("says so when it filled while the character was being made", async () => {
		keep(savedGame(1));
		let page = await openPage();
		await page.games.startNew();
		fill();
		await begin(page, 33);

		expect([1, 2].map(seedAt)).toEqual([1, null]);
		expect(page.games.isFull).toBe(true);
		expect(page.screens.open).toHaveBeenLastCalledWith(GAMES_ID);
	});

	test("keeps the last save of a game that no longer fits, and the page knows", async () => {
		keep(savedGame(1), savedGame(2));
		let before = stored();
		let { games, playthrough } = await openPage();
		await games.pick(2);
		let used =
			before.join("").length + KEYS[0].length + KEYS[1].length + "dungeon-game:slot1".length;
		localStorage.setItem("else", "0".repeat(5_000_000 - used - "else".length));
		playthrough.engine.progress.opened = ["a-chest-that-makes-it-longer"];

		expect(playthrough.save()).toBe(false);
		expect(playthrough.isRefused).toBe(true);
		expect(stored()).toEqual(before);
		localStorage.removeItem("else");
		expect(playthrough.save()).toBe(true);
		expect(playthrough.isRefused).toBe(false);
	});
});

describe("the places of the browser", () => {
	test("are found by their names alone, and finding them writes nothing", () => {
		for (let key of ["save-12", "save", "save-x", "save-01", "save-1", "slot", "save-4"])
			localStorage.setItem(`dungeon-game:${key}`, "{}");
		let write = vi.spyOn(localStorage, "setItem");

		expect(takenSlots()).toEqual([1, 4, 12]);
		expect(write).not.toHaveBeenCalled();
	});

	test("have room for two dozen games grown as far as they go", () => {
		for (let slot = 2; slot < 26; slot++)
			localStorage.setItem(`dungeon-game:save-${slot}`, "0".repeat(195_000));
		expect(hasRoom()).toBe(true);
		expect(takenSlots()).toHaveLength(24);
	});
});

describe("a game from a later version", () => {
	let BUILD = Date.UTC(2026, 11, 27, 22, 0);

	/** A game saved by the version built that many minutes after the one of this page. */
	function savedBy(minutes: number, seed: number): string {
		let build = (BUILD + minutes * 60_000).toString(36);
		return JSON.stringify({ ...(JSON.parse(savedGame(seed)) as object), build });
	}

	beforeEach(() => {
		vi.stubGlobal("document", {
			querySelectorAll: () => [],
			activeElement: null,
			documentElement: { dataset: { version: BUILD.toString(36) } },
		});
	});

	test("is told apart, and never opened", async () => {
		keep(savedBy(1, 1), savedBy(0, 2), savedBy(-1, 3));
		let before = stored();
		let { games, playthrough, screens } = await openPage();

		expect(games.at(1)).toBe("newer");
		expect([2, 3].map((slot) => games.at(slot))).toEqual([
			expect.objectContaining({ seed: 2 }),
			expect.objectContaining({ seed: 3 }),
		]);
		expect(playthrough.engine.seed).toBe(2);

		await games.pick(1);
		expect(playthrough.engine.seed).toBe(2);
		await games.startNew();
		expect(screens.open).toHaveBeenLastCalledWith(START_ID);
		expect(stored()).toEqual(before);
	});

	test("opens once the page has that version, and saving writes the build that played it", async () => {
		keep(savedBy(-5, 7));
		let { playthrough } = await openPage();
		playthrough.save();

		expect(JSON.parse(stored()[0]!)).toMatchObject({ seed: 7, build: BUILD.toString(36) });
	});
});

describe("deleting a game", () => {
	test("asks first, and leaves the others", async () => {
		keep(savedGame(1), savedGame(2));
		let before = stored();
		let { games, playthrough, screens } = await openPage();
		await games.askDelete(1);
		expect(screens.show).toHaveBeenLastCalledWith(DELETE_ID);
		expect(stored()).toEqual(before);

		await games.delete();
		expect(stored()).toEqual([null, before[1], null]);
		expect(playthrough.engine.seed).toBe(2);
		expect(screens.close).not.toHaveBeenCalledWith(GAMES_ID);
	});

	test("the last one closes the list and leaves nothing to continue", async () => {
		keep(savedGame(1));
		let { games, playthrough, screens } = await openPage();
		await games.askDelete(1);
		await games.delete();

		expect(stored()).toEqual([null, null, null]);
		expect(playthrough.hasSave).toBe(false);
		expect(screens.close).toHaveBeenLastCalledWith(GAMES_ID);
	});

	test("spares the game another tab began there while the question was open", async () => {
		keep(savedGame(1), savedGame(2));
		let { games } = await openPage();
		await games.askDelete(2);
		keep(null, savedGame(9));
		await games.delete();

		expect(seedAt(2)).toBe(9);
	});
});

describe("a copy in a file", () => {
	test("of the only game there is leaves at once, and of several asks which one", async () => {
		keep(savedGame(1));
		let page = await openPage();
		await page.games.copy();
		expect(page.games.news).toBe("copied");
		expect(vi.mocked(handOver).mock.lastCall?.[0].name).toBe("dungeon-game-tyr-day-1.json");

		keep(null, savedGame(2));
		await page.games.see();
		await page.games.copy();
		expect(page.games.purpose).toBe("copy");
		await page.games.pick(2);
		expect(await vi.mocked(handOver).mock.lastCall![0].text()).toContain('"seed": 2');
		expect(page.games.purpose).toBe("play");
	});

	test("says nothing when the player sends it nowhere", async () => {
		keep(savedGame(1));
		vi.mocked(handOver).mockResolvedValueOnce(false);
		let { games } = await openPage();
		await games.copy();

		expect(games.news).toBeNull();
	});
});

describe("a game out of a file", () => {
	test("goes beside the others, where the title continues it", async () => {
		keep(savedGame(1), savedGame(2), savedGame(3));
		let before = stored();
		let { games, playthrough, screens } = await openPage();
		await games.take(new Blob([savedGame(7)]));

		expect(screens.show).not.toHaveBeenCalledWith(PLACE_ID);
		expect(games.at(4)).toMatchObject({ seed: 7 });
		expect(stored()).toEqual(before);
		expect(playthrough.engine.seed).toBe(7);
		expect(games.news).toBe("placed");
	});

	test("comes into a browser that never had one", async () => {
		let { games, playthrough } = await openPage();
		await games.take(new Blob([savedGame(7)]));

		expect(seedAt(1)).toBe(7);
		expect(playthrough).toMatchObject({ hasSave: true, slot: 1 });
	});

	test("asks before it takes the place of the same game, and only then replaces it", async () => {
		keep(savedGame(1), savedGame(2));
		let before = stored();
		let { games, playthrough, screens } = await openPage();
		let older = JSON.parse(savedGame(2)) as { progress: { coins: number } };
		older.progress.coins = 12;
		await games.take(new Blob([JSON.stringify(older)]));
		expect(screens.show).toHaveBeenLastCalledWith(PLACE_ID);
		expect(games.asked).toBe(2);
		expect(stored()).toEqual(before);

		await games.place();
		expect(takenSlots()).toEqual([1, 2]);
		expect(playthrough.engine.progress.coins).toBe(12);
	});

	test("goes beside what another tab left there while the question was open", async () => {
		keep(savedGame(1), savedGame(2));
		let { games } = await openPage();
		await games.take(new Blob([savedGame(2)]));
		keep(null, savedGame(9));
		await games.place();

		expect([1, 2, 3].map(seedAt)).toEqual([1, 9, 2]);
	});

	test("that nobody can read changes nothing, and says so", async () => {
		keep(savedGame(1));
		let before = stored();
		let { games } = await openPage();
		await games.take(new Blob(["a shopping list"]));

		expect(games).toMatchObject({ purpose: "play", news: "broken" });
		expect(stored()).toEqual(before);
	});

	test("shares its only life with every copy: one that ended leaves none to open", async () => {
		let copy = savedGame(4, { hardcore: true });
		keep(copy, copy);
		let { games, playthrough, run } = await openPage();
		fall(playthrough.engine);
		await run.end();

		await games.refresh();
		expect([1, 2].map((slot) => games.at(slot))).toEqual([null, null]);
		await games.take(new Blob([copy]));
		expect(games.news).toBe("ended");
	});

	test("stays out when the browser has no room for it", async () => {
		keep(savedGame(1));
		let { games } = await openPage();
		localStorage.setItem("something-else", "0".repeat(4_995_000));
		await games.take(new Blob([savedGame(7)]));

		expect(games.news).toBe("full");
		expect(takenSlots()).toEqual([1]);
	});
});

describe("a quick game", () => {
	test("is written only once it has a god, beside the others and already below", async () => {
		keep(savedGame(1));
		let page = await openPage();
		await page.games.startNew();
		await page.entrance.hurry();
		expect(page.entrance.isQuick).toBe(true);
		expect(page.playthrough.engine).toMatchObject({ isChoosing: true, place: "interior" });
		expect([2, 3].map(seedAt)).toEqual([null, null]);

		await page.entrance.setOut("neith");
		let { engine } = page.playthrough;
		expect(seedAt(1)).toBe(1);
		expect(seedAt(2)).toBe(engine.seed);
		expect(page.entrance.isQuick).toBe(false);

		let again = (await openPage()).playthrough;
		expect(again.engine).toMatchObject({ place: "floor", floor: 1, progress: { god: "neith" } });
		expect(again.engine.progress.world.hardcore).toBe(false);
	});

	test("left before it has a god, goes back to the game there was", async () => {
		keep(savedGame(1), savedGame(2), savedGame(3));
		let before = stored();
		let page = await openPage();
		await page.games.pick(2);
		await page.games.startNew();
		await page.entrance.hurry();
		page.entrance.leave();
		await vi.waitFor(() => expect(page.playthrough.hasSave).toBe(true));

		expect(page.playthrough.engine.seed).toBe(2);
		expect(page.entrance.isQuick).toBe(false);
		expect(stored()).toEqual(before);
	});

	test("goes to the list when the browser filled before it had a god", async () => {
		keep(savedGame(1), savedGame(2));
		let page = await openPage();
		await page.games.startNew();
		await page.entrance.hurry();
		fill();
		await page.entrance.setOut("tyr");

		expect([1, 2, 3].map(seedAt)).toEqual([1, 2, null]);
		expect(page.games.isFull).toBe(true);
		expect(page.entrance.isQuick).toBe(false);
	});
});
