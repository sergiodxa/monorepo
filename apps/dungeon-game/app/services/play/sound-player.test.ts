/**
 * The audio comes back on the next press after the browser refuses it, closes it or lets its clock
 * stop, and stays as it is while it works, so changing headphones never silences the game for good.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { SoundPlayer } from "./sound-player";

/** The audio of a browser, whose state and clock each test moves by hand. */
class FakeContext extends EventTarget {
	static made: FakeContext[] = [];
	/** The state a new one reaches when asked to start. */
	static answer = "running";
	state = "suspended";
	currentTime = 0;

	constructor() {
		super();
		FakeContext.made.push(this);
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

beforeEach(() => {
	FakeContext.made = [];
	FakeContext.answer = "running";
	vi.useFakeTimers();
	vi.stubGlobal("AudioContext", FakeContext);
	vi.stubGlobal(
		"AudioBuffer",
		class {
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
