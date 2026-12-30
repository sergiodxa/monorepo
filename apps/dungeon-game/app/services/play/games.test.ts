/**
 * Three games side by side: the one from before there were places is the first, each is saved, lost and
 * deleted on its own, and a new one never takes the place of another without a yes.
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
import { DELETE_ID, Games, GAMES_ID, PLACE_ID, REPLACE_ID } from "./games";
import { Playthrough } from "./playthrough";
import { Run } from "./run";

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

/** Where the browser keeps each game, the first one under the name it always had. */
const KEYS = ["dungeon-game:save", "dungeon-game:save-2", "dungeon-game:save-3"] as const;

beforeEach(() => {
	let kept = new Map<string, string>();
	vi.stubGlobal("localStorage", {
		getItem: (key: string) => kept.get(key) ?? null,
		setItem: (key: string, value: string) => void kept.set(key, value),
		removeItem: (key: string) => void kept.delete(key),
	});
	vi.stubGlobal("document", { querySelectorAll: () => [], activeElement: null });
});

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
		expect(games.places.map(({ kept }) => kept !== null)).toEqual([true, false, false]);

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
	test("goes to the first free place", async () => {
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

	test("asks which one to replace when every place is taken, and only then replaces it", async () => {
		keep(savedGame(1), savedGame(2), savedGame(3));
		let before = stored();
		let page = await openPage();
		await page.games.startNew();
		expect(page.games.purpose).toBe("replace");
		expect(page.screens.open).toHaveBeenLastCalledWith(GAMES_ID);

		await page.games.pick(3);
		expect(page.screens.show).toHaveBeenLastCalledWith(REPLACE_ID);
		expect(page.entrance.draft).toBeNull();

		await page.games.replace();
		expect(page.screens.open).toHaveBeenLastCalledWith(START_ID);
		expect(stored()).toEqual(before);

		await begin(page, 33);
		expect(seedAt(3)).toBe(33);
		expect(stored().slice(0, 2)).toEqual(before.slice(0, 2));
	});

	test("leaves alone a game that another tab began in its place", async () => {
		keep(savedGame(1));
		let page = await openPage();
		await page.games.startNew();
		keep(null, savedGame(2));
		await begin(page, 33);

		expect([1, 2, 3].map(seedAt)).toEqual([1, 2, 33]);
	});

	test("asks again when other tabs filled every place meanwhile", async () => {
		keep(savedGame(1), savedGame(2));
		let page = await openPage();
		await page.games.startNew();
		keep(null, null, savedGame(3));
		await begin(page, 33);

		expect([1, 2, 3].map(seedAt)).toEqual([1, 2, 3]);
		expect(page.games.purpose).toBe("replace");
		expect(page.screens.open).toHaveBeenLastCalledWith(GAMES_ID);
	});

	test("asks before taking the place of something it cannot read", async () => {
		keep("{broken");
		let page = await openPage();
		expect(page.playthrough.hasSave).toBe(false);
		await page.games.pick(1);
		expect(page.screens.show).toHaveBeenLastCalledWith(REPLACE_ID);

		await page.games.startNew();
		await begin(page, 22);
		expect(stored()[0]).toBe("{broken");
		expect(seedAt(2)).toBe(22);
	});
});

describe("a game from a later version", () => {
	const BUILD = Date.UTC(2026, 11, 27, 22, 0);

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

	test("is told apart, and neither opened nor offered to be replaced", async () => {
		keep(savedBy(1, 1), savedBy(0, 2), savedBy(-1, 3));
		let before = stored();
		let { games, playthrough, screens } = await openPage();

		expect(games.at(1)).toBe("newer");
		expect([2, 3].map((slot) => games.at(slot as 2 | 3))).toEqual([
			expect.objectContaining({ seed: 2 }),
			expect.objectContaining({ seed: 3 }),
		]);
		expect(playthrough.engine.seed).toBe(2);

		await games.pick(1);
		expect(screens.show).not.toHaveBeenCalledWith(REPLACE_ID);
		await games.startNew();
		await games.pick(1);
		expect(screens.show).not.toHaveBeenCalledWith(REPLACE_ID);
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
	test("goes to a free place, where the title continues it", async () => {
		keep(savedGame(1));
		let { games, playthrough } = await openPage();
		await games.take(new Blob([savedGame(7)]));
		expect(games.purpose).toBe("place");
		expect(seedAt(2)).toBeNull();

		await games.pick(2);
		expect([1, 2].map(seedAt)).toEqual([1, 7]);
		expect(playthrough.engine.seed).toBe(7);
		expect(games).toMatchObject({ purpose: "play", news: "placed" });
	});

	test("comes into a browser that never had one", async () => {
		let { games, playthrough } = await openPage();
		await games.take(new Blob([savedGame(7)]));
		await games.pick(1);

		expect(seedAt(1)).toBe(7);
		expect(playthrough).toMatchObject({ hasSave: true, slot: 1 });
	});

	test("asks before it takes the place of another, and only then replaces it", async () => {
		keep(savedGame(1), savedGame(2), savedGame(3));
		let before = stored();
		let { games, screens } = await openPage();
		await games.take(new Blob([savedGame(7)]));
		await games.pick(2);
		expect(screens.show).toHaveBeenLastCalledWith(PLACE_ID);
		expect(stored()).toEqual(before);

		await games.place();
		expect([1, 2, 3].map(seedAt)).toEqual([1, 7, 3]);
	});

	test("takes the place of the game being continued, which the page lets go of", async () => {
		keep(savedGame(1));
		let { games, playthrough } = await openPage();
		let older = JSON.parse(savedGame(1)) as { progress: { coins: number } };
		older.progress.coins = 12;
		await games.take(new Blob([JSON.stringify(older)]));
		await games.pick(1);
		await games.place();

		expect(playthrough.engine.progress.coins).toBe(12);
	});

	test("spares what another tab left there while the question was open", async () => {
		keep(savedGame(1), savedGame(2), savedGame(3));
		let { games } = await openPage();
		await games.take(new Blob([savedGame(7)]));
		await games.pick(2);
		keep(null, savedGame(9));
		await games.place();

		expect(seedAt(2)).toBe(9);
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
		keep(copy);
		let { games, playthrough, run } = await openPage();
		await games.take(new Blob([copy]));
		await games.pick(2);
		expect([1, 2].map(seedAt)).toEqual([4, 4]);
		fall(playthrough.engine);
		await run.end();

		await games.refresh();
		expect([1, 2].map((slot) => games.at(slot as 1 | 2))).toEqual([null, null]);
		await games.take(new Blob([copy]));
		expect(games.news).toBe("ended");
	});

	test("stays out when the browser has no room for it", async () => {
		let { games } = await openPage();
		await games.take(new Blob([savedGame(7)]));
		vi.stubGlobal("localStorage", {
			getItem: () => null,
			setItem: () => {
				throw new Error("full");
			},
		});
		await games.pick(1);

		expect(games.news).toBe("full");
	});
});

describe("a quick game", () => {
	test("is written only once it has a god, in the first free place and already below", async () => {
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
		await page.games.pick(2);
		await page.games.replace();
		await page.entrance.hurry();
		page.entrance.leave();
		await vi.waitFor(() => expect(page.playthrough.hasSave).toBe(true));

		expect(page.playthrough.engine.seed).toBe(2);
		expect(page.entrance.isQuick).toBe(false);
		expect(stored()).toEqual(before);
	});

	test("asks which game to replace when other tabs filled every place meanwhile", async () => {
		keep(savedGame(1), savedGame(2));
		let page = await openPage();
		await page.games.startNew();
		await page.entrance.hurry();
		keep(null, null, savedGame(3));
		await page.entrance.setOut("tyr");

		expect([1, 2, 3].map(seedAt)).toEqual([1, 2, 3]);
		expect(page.games.purpose).toBe("replace");
		expect(page.entrance.isQuick).toBe(false);
	});
});
