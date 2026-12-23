/**
 * Plays the game's sounds. Browsers keep a page silent until the player touches it, so nothing is
 * prepared before that; then each sound is rendered the first time it is needed, or in idle moments.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { wrap } from "@sdxc/result";

import type { SoundName } from "./sounds";

import { LOUDEST } from "./options";
import { renderSound, SAMPLE_RATE, SOUND_NAMES, VARIANTS } from "./sounds";

/** How long the browser has to start the audio, in milliseconds, before it counts as refused. */
const PATIENCE = 400;

/** How long the audio's clock may stand still, in milliseconds, before the audio counts as dead. */
const STALLED_AFTER = 500;

/** The sounds of one page. */
export class SoundPlayer {
	/** How loud everything is, from 0 to {@link LOUDEST}. */
	volume = LOUDEST;
	/**
	 * Whether the browser refused to start the audio the last time it was asked. Some browsers only
	 * accept a key or a click, so a player with a gamepad needs to be told; it clears once it runs.
	 */
	blocked = false;
	#context: AudioContext | null = null;
	#buffers = new Map<string, AudioBuffer>();
	#next = 0;
	/** The audio's clock the last time it was looked at, and when that was. */
	#clock = { audio: 0, page: 0 };

	/** The audio in use, for the music to play through; null until the player touches the page. */
	get context(): AudioContext | null {
		return this.#context;
	}

	/** Stops all sound while the page is out of sight, and goes on from the same place once it is back. */
	rest(isHidden: boolean): void {
		let context = this.#context;
		if (context === null || context.state === "closed") return;
		this.#clock = { audio: -1, page: performance.now() };
		if (isHidden) void wrap(() => context.suspend());
		else this.#resume(context);
	}

	/**
	 * Starts the audio from a key press, a click or a gamepad button, and prepares every sound without
	 * blocking. It can be asked on every press, since only the browser knows which one it accepts.
	 */
	unlock(signal: AbortSignal): void {
		let known = this.#context;
		if (known !== null && !this.#isDead(known)) {
			if (known.state !== "running") this.#resume(known);
			return;
		}
		if (known === null) {
			signal.addEventListener("abort", () => void wrap(() => this.#context?.close()));
		} else if (known.state !== "closed") void wrap(() => known.close());
		let context = new AudioContext();
		context.addEventListener("statechange", () => {
			if (context.state === "running") this.blocked = false;
		});
		this.#clock = { audio: 0, page: performance.now() };
		this.#context = context;
		this.#resume(context);
		if (known !== null) return;
		let waiting = SOUND_NAMES.flatMap((name) =>
			Array.from({ length: VARIANTS }, (_, variant) => ({ name, variant })),
		);
		let prepare = () => {
			let sound = waiting.shift();
			if (sound === undefined || signal.aborted) return;
			this.#buffer(sound.name, sound.variant);
			setTimeout(prepare, 20);
		};
		prepare();
	}

	/**
	 * Whether the audio needs starting over: closed, refused on the last press, or running with its
	 * clock stopped, as a browser leaves it after headphones connect or change mode.
	 */
	#isDead(context: AudioContext): boolean {
		if (context.state === "closed") return true;
		if (context.state !== "running") return this.blocked;
		let now = performance.now();
		if (now - this.#clock.page < STALLED_AFTER) return false;
		let isStalled = context.currentTime === this.#clock.audio;
		this.#clock = { audio: context.currentTime, page: now };
		return isStalled;
	}

	/** Asks for the audio, and notes when the browser leaves the request waiting. */
	#resume(context: AudioContext): void {
		void wrap(() => context.resume());
		setTimeout(() => {
			if (context === this.#context) this.blocked = context.state !== "running";
		}, PATIENCE);
	}

	/** Plays the next variant of a sound; quiet until the player has touched the page. */
	play(name: SoundName, volume = 0.6): void {
		let context = this.#context;
		if (context === null || context.state !== "running" || this.volume === 0) return;
		this.#next = (this.#next + 1) % VARIANTS;
		let source = context.createBufferSource();
		let gain = context.createGain();
		source.buffer = this.#buffer(name, this.#next);
		gain.gain.value = volume * (this.volume / LOUDEST);
		source.connect(gain).connect(context.destination);
		source.start();
	}

	/** The samples of a sound, rendered once and kept when the audio starts over. */
	#buffer(name: SoundName, variant: number): AudioBuffer {
		let key = `${name}:${variant}`;
		let known = this.#buffers.get(key);
		if (known !== undefined) return known;
		let samples = renderSound(name, variant);
		let buffer = new AudioBuffer({ length: samples.length, sampleRate: SAMPLE_RATE });
		buffer.getChannelData(0).set(samples);
		this.#buffers.set(key, buffer);
		return buffer;
	}
}
