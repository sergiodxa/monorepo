/**
 * The music waits for the browser and for its themes, crosses from one to the next, keeps a fight in
 * time with the dungeon, and renders nothing for a player who has it off.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { afterEach, beforeEach, expect, test, vi } from "vitest";

import type { Theme } from "./music";
import type { Mood } from "./music-mood";

import { MusicPlayer } from "./music-player";

/** How long each theme lasts here, in seconds. */
const SECONDS = 20;

/** A level that remembers what it was asked to go to. */
class FakeLevel {
	value = 1;
	target = 1;

	/** Goes to a level at once. */
	setValueAtTime(value: number): void {
		this.target = value;
	}

	/** Goes to a level little by little. */
	setTargetAtTime(value: number): void {
		this.target = value;
	}
}

/** A theme as it was started. */
class FakeSource {
	buffer: { duration: number } | null = null;
	loop = false;
	level: FakeLevel | null = null;
	offset = 0;
	isStopped = false;

	/** Passes through a level. */
	connect(gain: { gain: FakeLevel }) {
		this.level = gain.gain;
		return { connect() {} };
	}

	/** Notes where in the theme it starts. */
	start(_when: number, offset: number): void {
		this.offset = offset;
	}

	/** Notes that it was told to end. */
	stop(): void {
		this.isStopped = true;
	}
}

/** The audio of a browser, whose clock each test moves by hand. */
class FakeContext {
	currentTime = 0;
	destination = {};
	gains: FakeLevel[] = [];
	sources: FakeSource[] = [];

	/** A level, the first of which is the one of all the music. */
	createGain() {
		let gain = new FakeLevel();
		this.gains.push(gain);
		return { gain, connect() {} };
	}

	/** Something to play a theme with. */
	createBufferSource(): FakeSource {
		let source = new FakeSource();
		this.sources.push(source);
		return source;
	}
}

/** A thread that answers when the test says so. */
class FakeWorker extends EventTarget {
	static made: FakeWorker[] = [];
	asked: Theme[] = [];
	isEnded = false;

	constructor() {
		super();
		FakeWorker.made.push(this);
	}

	/** Notes the theme it was asked for. */
	postMessage(theme: Theme): void {
		this.asked.push(theme);
	}

	/** Hands over the last theme it was asked for. */
	answer(): void {
		let data = { theme: this.asked.at(-1), samples: new Float32Array(8) };
		this.dispatchEvent(new MessageEvent("message", { data }));
	}

	/** Ends for good. */
	terminate(): void {
		this.isEnded = true;
	}
}

let leaving = new AbortController();

/** Asks for some music, as the game does each frame. */
function hear(
	player: MusicPlayer,
	context: FakeContext | null,
	playing: Mood["playing"],
	{ isPaused = false, next = [] }: { isPaused?: boolean; next?: Mood["next"] } = {},
): void {
	let mood = { playing, next };
	player.play(context as unknown as AudioContext | null, mood, {
		isPaused,
		signal: leaving.signal,
	});
}

/** A player at full volume with some themes ready. */
function playerWith(...themes: Theme[]): MusicPlayer {
	let player = new MusicPlayer();
	player.volume = 10;
	for (let _ of themes) {
		hear(player, null, themes);
		FakeWorker.made[0]!.answer();
	}
	return player;
}

beforeEach(() => {
	FakeWorker.made = [];
	leaving = new AbortController();
	vi.stubGlobal("Worker", FakeWorker);
	vi.stubGlobal(
		"AudioBuffer",
		class {
			duration = SECONDS;
			/** Takes the samples. */
			copyToChannel() {}
		},
	);
});

afterEach(() => vi.unstubAllGlobals());

test("themes are rendered one at a time, first the ones that should sound", () => {
	let player = new MusicPlayer();
	player.volume = 10;
	hear(player, null, ["title"], { next: ["town"] });
	hear(player, null, ["title"], { next: ["town"] });
	expect(FakeWorker.made[0]!.asked).toEqual(["title"]);

	FakeWorker.made[0]!.answer();
	hear(player, null, ["title"], { next: ["town"] });
	expect(FakeWorker.made[0]!.asked).toEqual(["title", "town"]);
	expect(FakeWorker.made).toHaveLength(1);
});

test("a theme starts once the browser allows it, and only once", () => {
	let player = playerWith("title");
	let context = new FakeContext();
	hear(player, context, ["title"]);
	hear(player, context, ["title"]);

	expect(context.sources).toHaveLength(1);
	expect(context.sources[0]).toMatchObject({ loop: true, offset: 0 });
});

test("a theme that is late starts when it is ready", () => {
	let player = playerWith("title");
	let context = new FakeContext();
	hear(player, context, ["town"]);
	expect(context.sources).toHaveLength(0);

	FakeWorker.made[0]!.answer();
	hear(player, context, ["town"]);
	expect(context.sources).toHaveLength(1);
});

test("one place fades into the next", () => {
	let player = playerWith("town", "indoors");
	let context = new FakeContext();
	hear(player, context, ["town"], { next: ["indoors"] });
	hear(player, context, ["indoors"]);

	expect(context.sources.map(({ isStopped, level }) => [isStopped, level!.target])).toEqual([
		[true, 0],
		[false, 1],
	]);
});

test("a fight comes in on the dungeon's beat and leaves the dungeon as it was", () => {
	let player = playerWith("dungeon", "fight");
	let context = new FakeContext();
	hear(player, context, ["dungeon"], { next: ["fight"] });
	context.currentTime = SECONDS + 7;
	hear(player, context, ["dungeon", "fight"]);
	hear(player, context, ["dungeon"]);

	expect(context.sources.map(({ isStopped, offset }) => [isStopped, offset])).toEqual([
		[false, 0],
		[true, 7],
	]);
});

test("a paused game lowers the music, which goes on", () => {
	let player = playerWith("town");
	let context = new FakeContext();
	player.volume = 5;
	hear(player, context, ["town"]);
	expect(context.gains[0]!.target).toBe(0.5);

	hear(player, context, ["town"], { isPaused: true });
	expect(context.gains[0]!.target).toBeLessThan(0.5);
	expect(context.sources[0]!.isStopped).toBe(false);
});

test("music that is off renders nothing, and stops what sounds", () => {
	let silent = new MusicPlayer();
	hear(silent, new FakeContext(), ["title"], { next: ["town"] });
	expect(FakeWorker.made).toHaveLength(0);

	let player = playerWith("title");
	let context = new FakeContext();
	hear(player, context, ["title"]);
	player.volume = 0;
	hear(player, context, ["title"]);
	expect(context.sources[0]!.isStopped).toBe(true);

	player.volume = 3;
	hear(player, context, ["title"]);
	expect(context.sources).toHaveLength(2);
	expect(context.gains[0]!.target).toBe(0.3);
});

test("the music starts again on a new audio, with the themes it had", () => {
	let player = playerWith("title");
	hear(player, new FakeContext(), ["title"]);
	let context = new FakeContext();
	hear(player, context, ["title"]);

	expect(context.sources).toHaveLength(1);
	expect(FakeWorker.made[0]!.asked).toEqual(["title"]);
});

test("a theme is kept while it may sound soon, and forgotten once it is out of place", () => {
	let player = playerWith("town", "indoors");
	let { asked } = FakeWorker.made[0]!;
	hear(player, new FakeContext(), ["town"], { next: ["indoors"] });
	hear(player, new FakeContext(), ["indoors"]);
	expect(asked).toEqual(["town", "indoors"]);

	hear(player, new FakeContext(), ["town"]);
	expect(asked).toEqual(["town", "indoors", "town"]);
});

test("a theme that comes back after being forgotten goes on where its clock is", () => {
	let player = playerWith("dungeon", "fight");
	let context = new FakeContext();
	hear(player, context, ["dungeon", "fight"]);
	hear(player, context, ["dungeon"]);
	context.currentTime = 7;
	hear(player, context, ["dungeon", "fight"]);
	FakeWorker.made[0]!.answer();
	hear(player, context, ["dungeon", "fight"]);

	expect(context.sources.at(-1)!.offset).toBe(7);
});

test("the city keeps a clock of its own, apart from the rock around it", () => {
	let player = playerWith("dungeon", "city");
	let context = new FakeContext();
	hear(player, context, ["dungeon"], { next: ["city"] });
	context.currentTime = 7;
	hear(player, context, ["city"]);

	expect(context.sources.at(-1)!.offset).toBe(0);
});

test("a browser that cannot start the thread plays without music", () => {
	vi.stubGlobal(
		"Worker",
		class {
			constructor() {
				throw new Error("Refused");
			}
		},
	);
	let player = new MusicPlayer();
	player.volume = 10;
	hear(player, new FakeContext(), ["title"]);

	expect(() => hear(player, new FakeContext(), ["title"])).not.toThrow();
});

test("the thread ends with the page", () => {
	playerWith("title");
	leaving.abort();

	expect(FakeWorker.made[0]!.isEnded).toBe(true);
});
