/**
 * The air waits for the browser and for its beds, crosses from one style to another, steps back for a
 * fight, goes with the volume of the sounds, and holds only what its floor needs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { SoundPlayer } from "../sound-player";

import type { AirMood } from "./air-mood";
import type { Bed } from "./beds";

import { AirPlayer, LEFT } from "./air-player";
import { AIRS } from "./airs";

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

/** A bed as it was started. */
class FakeSource {
	buffer: { duration: number } | null = null;
	loop = false;
	playbackRate = new FakeLevel();
	from = 0;
	isStopped = false;

	/** Passes through the next one. */
	connect<Next>(next: Next): Next {
		return next;
	}

	/** Notes where in the bed it starts. */
	start(_when: number, from: number): void {
		this.from = from;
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
	/** Every level made, the first of which is the one of all the air. */
	gains: FakeLevel[] = [];
	sources: FakeSource[] = [];

	/** A level. */
	createGain() {
		let gain = new FakeLevel();
		this.gains.push(gain);
		return { gain, connect: <Next>(next: Next) => next };
	}

	/** A place to the sides. */
	createStereoPanner() {
		return { pan: new FakeLevel(), connect: <Next>(next: Next) => next };
	}

	/** Something to play a bed with. */
	createBufferSource(): FakeSource {
		let source = new FakeSource();
		this.sources.push(source);
		return source;
	}
}

/** A thread that answers when the test says so. */
class FakeWorker extends EventTarget {
	static made: FakeWorker[] = [];
	asked: Bed[] = [];
	isEnded = false;

	constructor() {
		super();
		FakeWorker.made.push(this);
	}

	/** Notes the bed it was asked for. */
	postMessage(bed: Bed): void {
		this.asked.push(bed);
	}

	/** Hands over the last bed it was asked for. */
	answer(): void {
		let data = { bed: this.asked.at(-1), samples: new Float32Array(8) };
		this.dispatchEvent(new MessageEvent("message", { data }));
	}

	/** Ends for good. */
	terminate(): void {
		this.isEnded = true;
	}
}

/** What the air of one page sounds through. */
interface Page {
	air: AirPlayer;
	context: FakeContext;
	sounds: SoundPlayer;
	scattered: string[];
	hushed: string[];
}

let leaving = new AbortController();

/** A page whose audio runs, with a player of sounds that only notes what falls. */
function openPage(): Page {
	let context = new FakeContext();
	let sounds = new SoundPlayer();
	let scattered: string[] = [];
	let hushed: string[] = [];
	vi.spyOn(sounds, "context", "get").mockReturnValue(context as unknown as AudioContext);
	vi.spyOn(sounds, "scatter").mockImplementation((name) => {
		scattered.push(name);
		return () => void hushed.push(name);
	});
	return { air: new AirPlayer(sounds), context, sounds, scattered, hushed };
}

/** Lets a frame pass, as the game does. */
function hear({ air }: Page, mood: AirMood | null, isPaused = false): void {
	air.play(mood, { isPaused, signal: leaving.signal });
}

/** Lets frames pass until every bed of a mood is ready and sounds. */
function settle(page: Page, mood: AirMood): void {
	hear(page, mood);
	for (let _ of AIRS[mood.style].layers) {
		FakeWorker.made.at(-1)?.answer();
		hear(page, mood);
	}
}

/** The air of a style with nobody around. */
function calm(style: AirMood["style"]): AirMood {
	return { style, isHushed: false };
}

beforeEach(() => {
	FakeWorker.made = [];
	leaving = new AbortController();
	vi.stubGlobal("Worker", FakeWorker);
	vi.stubGlobal(
		"AudioBuffer",
		class {
			duration = 14;
			/** Somewhere to write the samples. */
			copyToChannel(): void {}
		},
	);
});

afterEach(() => {
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
});

test("a bed sounds as two copies from different moments of it, once it is ready", () => {
	let page = openPage();
	hear(page, calm("caves"));
	expect(page.context.sources).toHaveLength(0);

	settle(page, calm("caves"));

	let [one, other] = page.context.sources;
	expect(page.context.sources).toHaveLength(2);
	expect(one!.loop && other!.loop).toBe(true);
	expect(Math.abs(one!.from - other!.from)).toBeGreaterThan(4);
});

test("the thread ends as soon as the beds of the floor are ready", () => {
	let page = openPage();
	settle(page, calm("catacombs"));

	expect(FakeWorker.made).toHaveLength(1);
	expect(FakeWorker.made[0]!.asked).toEqual(["cave", "wind"]);
	expect(FakeWorker.made[0]!.isEnded).toBe(true);
});

test("from room to room of a style nothing starts again", () => {
	let page = openPage();
	settle(page, calm("caves"));
	for (let frame = 0; frame < 100; frame++) hear(page, calm("caves"));

	expect(page.context.sources).toHaveLength(2);
});

test("another style takes the place of the one before, which is let go", () => {
	let page = openPage();
	settle(page, calm("caves"));
	settle(page, calm("frozen"));

	expect(page.context.sources.map(({ isStopped }) => isStopped)).toEqual([
		true,
		true,
		false,
		false,
	]);
	settle(page, calm("caves"));
	expect(FakeWorker.made.flatMap(({ asked }) => asked)).toEqual(["cave", "wind", "cave"]);
});

test("the air goes with the volume of the sounds, lower in a fight and in a pause", () => {
	let page = openPage();
	page.sounds.volume = 5;
	settle(page, calm("caves"));
	let output = page.context.gains[0]!;
	expect(output.target).toBeCloseTo(0.5);

	hear(page, { style: "caves", isHushed: true });
	expect(output.target).toBeCloseTo(0.5 * LEFT.hushed);
	hear(page, calm("caves"), true);
	expect(output.target).toBeCloseTo(0.5 * LEFT.paused);
	hear(page, calm("caves"));
	expect(output.target).toBeCloseTo(0.5);
});

test("with the sounds off nothing is rendered, and what sounded ends", () => {
	let page = openPage();
	page.sounds.volume = 0;
	hear(page, calm("caves"));
	expect(FakeWorker.made).toHaveLength(0);

	page.sounds.volume = 8;
	settle(page, calm("caves"));
	page.sounds.volume = 0;
	hear(page, calm("caves"));
	expect(page.context.sources.every(({ isStopped }) => isStopped)).toBe(true);
});

test("away from the dungeon there is no air", () => {
	let page = openPage();
	settle(page, calm("caves"));
	hear(page, null);

	expect(page.context.sources.every(({ isStopped }) => isStopped)).toBe(true);
});

test("small sounds fall now and then, and never in a fight", () => {
	let page = openPage();
	settle(page, calm("caves"));
	let pass = (seconds: number, mood: AirMood) => {
		for (let step = 0; step < seconds * 10; step++) {
			page.context.currentTime += 0.1;
			hear(page, mood);
		}
	};
	pass(60, calm("caves"));
	let fallen = page.scattered.length;
	let [least, most] = AIRS.caves.gap;
	expect(fallen).toBeGreaterThan(60 / most - 2);
	expect(fallen).toBeLessThan(60 / least + 1);

	pass(60, { style: "caves", isHushed: true });
	expect(page.scattered).toHaveLength(fallen);
	expect(page.hushed).toEqual([page.scattered.at(-1)]);
});

test("each copy of a bed drifts to a speed of its own", () => {
	let page = openPage();
	settle(page, calm("frozen"));
	let speeds = new Set<number>();
	for (let step = 0; step < 300; step++) {
		page.context.currentTime += 0.1;
		hear(page, calm("frozen"));
		for (let { playbackRate } of page.context.sources) speeds.add(playbackRate.target);
	}

	expect(speeds.size).toBeGreaterThan(6);
	expect(Math.min(...speeds)).toBeGreaterThan(0.9);
	expect(Math.max(...speeds)).toBeLessThan(1.1);
});

test("a browser without threads plays on without the air", () => {
	vi.stubGlobal("Worker", undefined);
	let page = openPage();
	hear(page, calm("caves"));
	hear(page, calm("caves"));

	expect(page.context.sources).toHaveLength(0);
});
