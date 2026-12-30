/**
 * Plays the game's sounds. Browsers keep a page silent until the player touches it, so nothing is
 * prepared before that; then the sounds of a place are rendered on another thread before they are
 * needed, and forgotten once it is left. Equal sounds at once are few and softer, so a crowd is no noise.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, wrap } from "@sdxc/result";

import type { SoundName } from "./sounds";
import type { Ready, Wanted } from "./sounds/worker";

import { LOUDEST } from "./options";
import { renderSound, SAMPLE_RATE, SOUND_NAMES, VARIANTS } from "./sounds";

/** How long the browser has to start the audio, in milliseconds, before it counts as refused. */
const PATIENCE = 400;

/** How long the audio's clock may stand still, in milliseconds, before the audio counts as dead. */
const STALLED_AFTER = 500;

/** Milliseconds a sound still being rendered is worth waiting for; later it would answer to nothing. */
const LATE = 250;

/**
 * How equal sounds share the air: how many can overlap, the volume each keeps for every one already
 * there, and the seconds within which two of them are heard as a single one.
 */
const CROWD = { most: 3, share: 0.7, together: 0.035 } as const;

/** Seconds a sound that is cut short takes to fade. */
const HUSH = 0.05;

/** A sound that is being heard. */
interface Voice {
	source: AudioBufferSourceNode;
	gain: GainNode;
	/** The volume it was asked for, after its share of the crowd. */
	level: number;
	start: number;
	end: number;
}

/** Where and how a small sound of a place falls. */
export interface Scattered {
	volume: number;
	/** From -1, all to the left, to 1, all to the right. */
	pan: number;
	/** How fast it goes, which also makes it higher. */
	rate: number;
}

/** A sound asked for before it was ready. */
interface Latecomer {
	volume: number;
	until: number;
	/** How to cut it short once it sounds; set to silence it before that. */
	hush: (() => void) | null;
	isCancelled: boolean;
}

/** A sound about to be heard, in the middle and at its own speed unless it says otherwise. */
interface Heard extends Partial<Scattered> {
	volume: number;
	buffer: AudioBuffer;
	name: SoundName;
}

/** Nothing to cut short. */
function silence(): void {}

/** What names a variant of a sound among the ones that are ready. */
function keyOf({ name, variant }: Wanted): string {
	return `${name}:${variant}`;
}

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
	/** The sounds of the place besides the everyday ones, the soonest first. */
	#place: ReadonlyArray<SoundName> = [];
	/** The variants still to render, in order. */
	#queue: Wanted[] = [];
	#isRendering = false;
	#worker: Worker | null = null;
	/** Whether this browser cannot render on another thread, which leaves the work to the page. */
	#failed = false;
	/** Ends the thread; missing until the player touches the page. */
	#signal: AbortSignal | null = null;
	#late = new Map<SoundName, Latecomer>();
	#voices = new Map<SoundName, Voice[]>();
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
	 * Starts the audio from a key press, a click or a gamepad button, and starts preparing sounds without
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
		this.#voices.clear();
		if (known !== null) return;
		this.#signal = signal;
		this.#plan();
	}

	/**
	 * Names what the place can need besides the everyday sounds, the soonest first. What is missing is
	 * rendered in that order and what is out of place is forgotten. It can be told the same many times.
	 */
	prepare(names: ReadonlyArray<SoundName>): void {
		let place = [...new Set(names)];
		if (place.length === this.#place.length && place.every((one, at) => one === this.#place[at])) {
			return;
		}
		this.#place = place;
		let kept = new Set([...SOUND_NAMES, ...place]);
		for (let key of this.#buffers.keys()) {
			if (!kept.has(key.slice(0, key.lastIndexOf(":")) as SoundName)) this.#buffers.delete(key);
		}
		this.#plan();
	}

	/** Lists what is missing: one variant of every sound first, so all of them can be heard soonest. */
	#plan(): void {
		if (this.#signal === null) return;
		let names = [...new Set([...this.#place, ...SOUND_NAMES])];
		this.#queue = Array.from({ length: VARIANTS }, (_, variant) =>
			names.map((name) => ({ name, variant })),
		)
			.flat()
			.filter((wanted) => !this.#buffers.has(keyOf(wanted)));
		this.#render();
	}

	/** Renders the next variant that is missing, one at a time. */
	#render(): void {
		let signal = this.#signal;
		if (signal === null || signal.aborted || this.#isRendering) return;
		let wanted = this.#queue.shift();
		while (wanted !== undefined && this.#buffers.has(keyOf(wanted))) wanted = this.#queue.shift();
		if (wanted === undefined) return;
		this.#isRendering = true;
		if (!this.#failed) this.#worker ??= this.#hire(signal);
		if (this.#worker !== null) {
			this.#worker.postMessage(wanted);
			return;
		}
		this.#buffer(wanted);
		setTimeout(() => this.#goOn(), 20);
	}

	/** Goes on to the next variant. */
	#goOn(): void {
		this.#isRendering = false;
		this.#render();
	}

	/** Starts the thread the sounds are rendered on, which ends with the page. */
	#hire(signal: AbortSignal): Worker | null {
		let started = wrap(
			() => new Worker(new URL("./sounds/worker.ts", import.meta.url), { type: "module" }),
		);
		if (isFailure(started)) {
			this.#failed = true;
			return null;
		}
		let worker = started.data;
		worker.addEventListener("message", ({ data }: MessageEvent<Ready>) => {
			this.#keep(data, data.samples);
			this.#playLate(data.name);
			this.#goOn();
		});
		worker.addEventListener("error", () => {
			this.#failed = true;
			this.#worker = null;
			worker.terminate();
			this.#isRendering = false;
			this.#plan();
		});
		signal.addEventListener("abort", () => worker.terminate());
		return worker;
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

	/**
	 * Plays the next variant of a sound; quiet until the player has touched the page. One that is not
	 * ready goes to the front and is heard as soon as it is, unless it takes too long.
	 *
	 * @returns What cuts the sound short, for one that has to end before it is over.
	 */
	play(name: SoundName, volume = 0.6): () => void {
		let context = this.#context;
		if (context === null || context.state !== "running" || this.volume === 0) return silence;
		this.#next = (this.#next + 1) % VARIANTS;
		let buffer = this.#ready(name);
		if (buffer !== null) return this.#sound(context, { buffer, name, volume });
		let known = this.#late.get(name);
		let late: Latecomer = {
			volume: Math.max(volume, known?.volume ?? 0),
			until: performance.now() + LATE,
			hush: null,
			isCancelled: false,
		};
		this.#late.set(name, late);
		this.#queue.unshift({ name, variant: this.#next });
		this.#render();
		return () => {
			late.isCancelled = true;
			late.hush?.();
		};
	}

	/**
	 * Plays a small sound of the place, somewhere to the sides. One that is not ready is left out, so what
	 * the player must hear never waits behind it.
	 *
	 * @returns What cuts the sound short.
	 */
	scatter(name: SoundName, { pan, rate, volume }: Scattered): () => void {
		let context = this.#context;
		if (context === null || context.state !== "running" || this.volume === 0) return silence;
		this.#next = (this.#next + 1) % VARIANTS;
		let buffer = this.#ready(name);
		return buffer === null ? silence : this.#sound(context, { buffer, name, volume, pan, rate });
	}

	/** Plays a sound that has just become ready, if it was asked for a moment ago. */
	#playLate(name: SoundName): void {
		let late = this.#late.get(name);
		let context = this.#context;
		let buffer = this.#ready(name);
		if (late === undefined || buffer === null) return;
		this.#late.delete(name);
		if (late.isCancelled || performance.now() > late.until) return;
		if (context === null || context.state !== "running") return;
		late.hush = this.#sound(context, { buffer, name, volume: late.volume });
	}

	/** The next variant of a sound, or another one while that is missing; null while none is ready. */
	#ready(name: SoundName): AudioBuffer | null {
		if (this.#failed) return this.#buffer({ name, variant: this.#next });
		for (let turn = 0; turn < VARIANTS; turn++) {
			let buffer = this.#buffers.get(keyOf({ name, variant: (this.#next + turn) % VARIANTS }));
			if (buffer !== undefined) return buffer;
		}
		return null;
	}

	/**
	 * Lets a sound be heard among its equals. Two at the same moment are one, as loud as the loudest;
	 * after that each new one is softer, and past the limit it is left out.
	 */
	#sound(context: AudioContext, { buffer, name, pan = 0, rate = 1, volume }: Heard): () => void {
		let now = context.currentTime;
		let crowd = (this.#voices.get(name) ?? []).filter(({ end }) => end > now);
		this.#voices.set(name, crowd);
		let twin = crowd.find(({ start }) => now - start < CROWD.together);
		if (twin !== undefined) {
			twin.level = Math.max(twin.level, volume);
			twin.gain.gain.value = twin.level * (this.volume / LOUDEST);
			return silence;
		}
		if (crowd.length >= CROWD.most) return silence;
		let level = volume * CROWD.share ** crowd.length;
		let source = context.createBufferSource();
		let gain = context.createGain();
		source.buffer = buffer;
		gain.gain.value = level * (this.volume / LOUDEST);
		if (rate !== 1) source.playbackRate.value = rate;
		source.connect(gain).connect(pan === 0 ? context.destination : this.#aside(context, pan));
		source.start();
		let voice: Voice = { source, gain, level, start: now, end: now + buffer.duration / rate };
		crowd.push(voice);
		return () => {
			let end = context.currentTime + HUSH;
			if (voice.end <= end) return;
			voice.end = end;
			gain.gain.setTargetAtTime(0, context.currentTime, HUSH / 4);
			source.stop(end);
		};
	}

	/** A way out to one side. */
	#aside(context: AudioContext, pan: number): AudioNode {
		let panner = context.createStereoPanner();
		panner.pan.value = pan;
		panner.connect(context.destination);
		return panner;
	}

	/** The samples of a sound, rendered here when they are missing. */
	#buffer(wanted: Wanted): AudioBuffer {
		let known = this.#buffers.get(keyOf(wanted));
		return known ?? this.#keep(wanted, renderSound(wanted.name, wanted.variant));
	}

	/** Keeps a variant that is ready, also when the audio starts over. */
	#keep(wanted: Wanted, samples: Float32Array): AudioBuffer {
		let buffer = new AudioBuffer({ length: samples.length, sampleRate: SAMPLE_RATE });
		buffer.getChannelData(0).set(samples);
		this.#buffers.set(keyOf(wanted), buffer);
		return buffer;
	}
}
