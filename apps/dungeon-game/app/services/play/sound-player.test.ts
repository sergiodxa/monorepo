/**
 * The audio comes back on the next press after the browser refuses it, closes it or lets its clock
 * stop, and stays as it is while it works, so changing headphones never silences the game for good.
 * Sounds are rendered on a thread before they are needed, and a crowd of equal ones stays bearable.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import type { SoundName } from "./sounds";
import type { Wanted } from "./sounds/worker";

import { SoundPlayer } from "./sound-player";
import { SOUND_NAMES, VARIANTS } from "./sounds";

/** The audio of a browser, whose state and clock each test moves by hand. */
class FakeContext extends EventTarget {
	static made: FakeContext[] = [];
	/** The state a new one reaches when asked to start. */
	static answer = "running";
	state = "suspended";
	currentTime = 0;
	destination = {};
	/** The level of each sound played, in order. */
	levels: { value: number }[] = [];
	/** When each sound was told to end before its time. */
	cuts: number[] = [];

	constructor() {
		super();
		FakeContext.made.push(this);
	}

	/** The level of a sound. */
	createGain() {
		let gain = { value: 1, setTargetAtTime() {} };
		this.levels.push(gain);
		return { gain, connect() {} };
	}

	/** How far to the sides each sound that falls apart is. */
	sides: { value: number }[] = [];

	/** A way out to one side. */
	createStereoPanner() {
		let pan = { value: 0 };
		this.sides.push(pan);
		return { pan, connect() {} };
	}

	/** Something to play a sound with. */
	createBufferSource() {
		return {
			buffer: null,
			playbackRate: { value: 1 },
			connect: (next: unknown) => next,
			start() {},
			stop: (when: number) => this.cuts.push(when),
		};
	}

	/** Starts when the browser allows it. */
	async resume(): Promise<void> {
		this.state = FakeContext.answer;
		this.dispatchEvent(new Event("statechange"));
	}

	/** Stands still until it is resumed. */
	async suspend(): Promise<void> {
		this.state = "suspended";
	}

	/** Ends for good. */
	async close(): Promise<void> {
		this.state = "closed";
	}
}

/** A thread that answers when the test says so. */
class FakeWorker extends EventTarget {
	static made: FakeWorker[] = [];
	asked: Wanted[] = [];
	isEnded = false;

	constructor() {
		super();
		FakeWorker.made.push(this);
	}

	/** Notes what it was asked for. */
	postMessage(wanted: Wanted): void {
		this.asked.push(wanted);
	}

	/** Hands over the last variant it was asked for. */
	answer(): void {
		let data = { ...this.asked.at(-1)!, samples: new Float32Array(8) };
		this.dispatchEvent(new MessageEvent("message", { data }));
	}

	/** Hands over everything it is asked for, until there is nothing left. */
	finish(): void {
		for (let count = 0; count !== this.asked.length;) {
			count = this.asked.length;
			this.answer();
		}
	}

	/** Ends for good. */
	terminate(): void {
		this.isEnded = true;
	}
}

beforeEach(() => {
	FakeWorker.made = [];
	FakeContext.made = [];
	FakeContext.answer = "running";
	vi.useFakeTimers();
	vi.stubGlobal("AudioContext", FakeContext);
	vi.stubGlobal(
		"AudioBuffer",
		class {
			duration = 1;
			/** Somewhere to write the samples. */
			getChannelData() {
				return { set() {} };
			}
		},
	);
});

afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllGlobals();
});

test("audio that works is kept across presses", () => {
	let player = new SoundPlayer();
	let { signal } = new AbortController();
	player.unlock(signal);
	for (let press = 1; press <= 3; press++) {
		vi.advanceTimersByTime(600);
		FakeContext.made[0]!.currentTime = press * 0.6;
		player.unlock(signal);
	}

	expect(FakeContext.made).toHaveLength(1);
});

test("audio whose clock stopped starts over on the next press", () => {
	let player = new SoundPlayer();
	let { signal } = new AbortController();
	player.unlock(signal);
	FakeContext.made[0]!.currentTime = 1;
	vi.advanceTimersByTime(600);
	player.unlock(signal);
	vi.advanceTimersByTime(600);
	player.unlock(signal);

	expect(FakeContext.made.map(({ state }) => state)).toEqual(["closed", "running"]);
});

test("audio the browser refused starts over on the next press, and says so meanwhile", () => {
	FakeContext.answer = "suspended";
	let player = new SoundPlayer();
	let { signal } = new AbortController();
	player.unlock(signal);
	vi.advanceTimersByTime(500);
	expect(player.blocked).toBe(true);

	FakeContext.answer = "running";
	player.unlock(signal);
	expect(player.blocked).toBe(false);
	expect(FakeContext.made).toHaveLength(2);
});

test("leaving the page closes the audio in use", () => {
	let player = new SoundPlayer();
	let leaving = new AbortController();
	player.unlock(leaving.signal);
	leaving.abort();

	expect(FakeContext.made[0]!.state).toBe("closed");
});

test("the audio rests while the page is out of sight, and goes on after it", () => {
	let player = new SoundPlayer();
	let { signal } = new AbortController();
	player.rest(true);
	expect(player.context).toBeNull();

	player.unlock(signal);
	player.rest(true);
	expect(FakeContext.made[0]!.state).toBe("suspended");

	player.rest(false);
	vi.advanceTimersByTime(600);
	player.unlock(signal);
	expect(FakeContext.made.map(({ state }) => state)).toEqual(["running"]);
	expect(player.blocked).toBe(false);
});

describe("with a thread of its own", () => {
	let page = new AbortController();

	beforeEach(() => {
		page = new AbortController();
		vi.stubGlobal("Worker", FakeWorker);
	});

	/** A player the browser already lets sound, with its thread and its audio. */
	function playing(...place: SoundName[]) {
		let player = new SoundPlayer();
		player.prepare(place);
		player.unlock(page.signal);
		return { player, context: FakeContext.made[0]!, worker: FakeWorker.made[0]! };
	}

	test("the place's sounds come first, one variant of each before the rest", () => {
		let { worker } = playing("wolf-signal", "wolf-attack");
		expect(worker.asked).toEqual([{ name: "wolf-signal", variant: 0 }]);

		worker.finish();
		expect(worker.asked.slice(0, 3).map(({ name }) => name)).toEqual([
			"wolf-signal",
			"wolf-attack",
			SOUND_NAMES[0],
		]);
		expect(worker.asked).toHaveLength((SOUND_NAMES.length + 2) * VARIANTS);
	});

	test("another place renders only what is new, and forgets what it left", () => {
		let { player, worker } = playing("wolf-signal", "wolf-attack");
		worker.finish();
		worker.asked = [];
		player.prepare(["wolf-attack", "eel-attack"]);
		worker.finish();
		expect(new Set(worker.asked.map(({ name }) => name))).toEqual(new Set(["eel-attack"]));

		worker.asked = [];
		player.prepare(["wolf-signal", "eel-attack"]);
		worker.finish();
		expect(new Set(worker.asked.map(({ name }) => name))).toEqual(new Set(["wolf-signal"]));
	});

	test("the same place again asks for nothing", () => {
		let { player, worker } = playing("wolf-signal");
		worker.finish();
		let { length } = worker.asked;
		player.prepare(["wolf-signal"]);
		expect(worker.asked).toHaveLength(length);
	});

	test("a sound that is not ready is heard as soon as it is, unless it takes too long", () => {
		let { context, player, worker } = playing();
		player.play("talos-roar", 0.8);
		expect(context.levels).toHaveLength(0);
		worker.answer();
		expect(worker.asked.at(-1)!.name).toBe("talos-roar");
		worker.answer();
		expect(context.levels.map(({ value }) => value)).toEqual([0.8]);

		player.play("hydra-roar", 0.8);
		vi.advanceTimersByTime(300);
		worker.answer();
		worker.answer();
		expect(context.levels).toHaveLength(1);
	});

	test("a sound silenced before it is ready is never heard", () => {
		let { context, player, worker } = playing();
		player.play("chant")();
		worker.answer();
		worker.answer();
		expect(context.levels).toHaveLength(0);
	});

	test("equal sounds at once are one, as loud as the loudest", () => {
		let { context, player, worker } = playing();
		worker.finish();
		for (let volume of [0.2, 0.6, 0.4, 0.1]) player.play("shot", volume);
		expect(context.levels.map(({ value }) => value)).toEqual([0.6]);
	});

	test("equal sounds that overlap get softer, and no more than three", () => {
		let { context, player, worker } = playing();
		worker.finish();
		for (let turn = 0; turn < 6; turn++) {
			context.currentTime = turn * 0.05;
			player.play("shot", 0.5);
		}
		let levels = context.levels.map(({ value }) => value);
		expect(levels).toHaveLength(3);
		expect(levels[0]).toBe(0.5);
		expect(levels[1]).toBeLessThan(levels[0]!);
		expect(levels[2]).toBeLessThan(levels[1]!);

		context.currentTime = 5;
		player.play("shot", 0.5);
		expect(context.levels.at(-1)!.value).toBe(0.5);
	});

	test("different sounds do not count against each other", () => {
		let { context, player, worker } = playing();
		worker.finish();
		for (let name of ["shot", "hit", "wound", "fall"] as const) player.play(name, 0.5);
		expect(context.levels.map(({ value }) => value)).toEqual([0.5, 0.5, 0.5, 0.5]);
	});

	test("a sound can be cut short", () => {
		let { context, player, worker } = playing("chant");
		worker.finish();
		let hush = player.play("chant");
		context.currentTime = 0.3;
		hush();
		expect(context.cuts).toHaveLength(1);
		expect(context.cuts[0]).toBeCloseTo(0.35);
	});

	test("a thread that breaks leaves the page to render by itself", () => {
		let { context, player, worker } = playing();
		worker.dispatchEvent(new Event("error"));
		player.play("shot", 0.5);
		expect(context.levels).toHaveLength(1);
		expect(worker.isEnded).toBe(true);
	});

	test("the thread ends with the page", () => {
		let { worker } = playing();
		page.abort();
		expect(worker.isEnded).toBe(true);
	});

	test("a small sound of the place falls to one side, and is left out while it is not ready", () => {
		let { context, player, worker } = playing();
		let how = { volume: 0.2, pan: -0.5, rate: 0.8 };
		player.scatter("air-drop", how);
		worker.finish();
		expect(context.levels).toHaveLength(0);
		expect(worker.asked.some(({ name }) => name === "air-drop")).toBe(false);

		player.prepare(["air-drop"]);
		worker.finish();
		player.volume = 5;
		player.scatter("air-drop", how);
		expect(context.levels.map(({ value }) => value)).toEqual([0.1]);
		expect(context.sides.map(({ value }) => value)).toEqual([-0.5]);
	});
});
