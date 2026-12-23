/**
 * Plays the game's music through the audio of its sounds. It is told each frame what should sound, and
 * fades from what does to that. Themes are rendered on another thread, one at a time and only when
 * they are needed or about to be; until one is ready the game goes on without it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, wrap } from "@sdxc/result";

import type { Theme } from "./music";
import type { Mood } from "./music-mood";
import type { Rendered } from "./music-worker";

import { MUSIC_RATE, THEMES } from "./music";
import { LOUDEST } from "./options";

/**
 * Seconds a theme takes to get most of the way in or out, and seconds until one that leaves is gone.
 * Both start from the level the theme has, so a change of mind halfway never clicks.
 */
const FADE = { most: 0.45, gone: 3 } as const;

/** Seconds a change of volume takes to settle, so it never clicks. */
const SETTLE = 0.15;

/** How loud the music is while the game is paused, against how loud it is in play. */
const PAUSED = 0.35;

/**
 * The themes that share a clock. They last the same or half as long, so one can come in over another,
 * or take its place, on the same beat.
 */
const CLOCKS: Readonly<Record<Theme, string>> = {
	title: "title",
	town: "town",
	night: "town",
	indoors: "indoors",
	dungeon: "dungeon",
	fight: "dungeon",
};

/** A theme that sounds, and what sets its level. */
interface Voice {
	source: AudioBufferSourceNode;
	gain: GainNode;
}

/** The music of one page. */
export class MusicPlayer {
	/** How loud the music is, from 0 to {@link LOUDEST}. At 0 no theme is rendered or played. */
	volume = 0;
	#worker: Worker | null = null;
	/** The theme being rendered. */
	#rendering: Theme | null = null;
	/** Whether this browser cannot render music, which leaves the game with its sounds. */
	#failed = false;
	#buffers = new Map<Theme, AudioBuffer>();
	#context: AudioContext | null = null;
	#output: GainNode | null = null;
	#level = 0;
	#voices = new Map<Theme, Voice>();
	/** When each clock started, in the audio's time. A theme that comes back goes on from there. */
	#clocks = new Map<string, number>();

	/**
	 * Moves the music to a mood, and gets ready what it needs. It can be called on every frame.
	 *
	 * @param context The audio to play through, or null while the browser has not allowed any.
	 * @param signal Ends the thread the music is rendered on.
	 */
	play(
		context: AudioContext | null,
		{ next, playing }: Mood,
		{ isPaused, signal }: { isPaused: boolean; signal: AbortSignal },
	): void {
		let isOn = this.volume > 0;
		if (isOn) this.#prepare([...playing, ...next], signal);
		if (context !== this.#context) this.#startOver(context);
		if (context === null || this.#output === null) return;
		let level = (this.volume / LOUDEST) * (isPaused ? PAUSED : 1);
		if (isOn && level !== this.#level) {
			this.#output.gain.setTargetAtTime(level, context.currentTime, SETTLE);
			this.#level = level;
		}
		for (let theme of this.#voices.keys()) {
			if (!isOn || !playing.includes(theme)) this.#stop(context, theme);
		}
		if (!isOn) return;
		for (let theme of playing) this.#start(context, this.#output, theme);
	}

	/** Leaves the audio that ended behind; what should sound starts again on the new one. */
	#startOver(context: AudioContext | null): void {
		this.#voices.clear();
		this.#clocks.clear();
		this.#level = 0;
		this.#context = context;
		this.#output = context?.createGain() ?? null;
		if (context === null || this.#output === null) return;
		this.#output.gain.value = 0;
		this.#output.connect(context.destination);
	}

	/** Brings a theme in where its clock is, once it is ready. */
	#start(context: AudioContext, output: GainNode, theme: Theme): void {
		let buffer = this.#buffers.get(theme);
		if (buffer === undefined || this.#voices.has(theme)) return;
		let now = context.currentTime;
		let started = this.#clocks.get(CLOCKS[theme]) ?? now;
		this.#clocks.set(CLOCKS[theme], started);
		let source = context.createBufferSource();
		let gain = context.createGain();
		source.buffer = buffer;
		source.loop = true;
		gain.gain.setValueAtTime(0, now);
		gain.gain.setTargetAtTime(1, now, FADE.most);
		source.connect(gain).connect(output);
		source.start(now, (now - started) % buffer.duration);
		this.#voices.set(theme, { source, gain });
	}

	/** Lets a theme fade out from wherever its level is. */
	#stop(context: AudioContext, theme: Theme): void {
		let voice = this.#voices.get(theme);
		if (voice === undefined) return;
		let now = context.currentTime;
		this.#voices.delete(theme);
		voice.gain.gain.setTargetAtTime(0, now, FADE.most);
		voice.source.stop(now + FADE.gone);
	}

	/** Has the first theme that is missing rendered, unless one already is. */
	#prepare(themes: ReadonlyArray<Theme>, signal: AbortSignal): void {
		if (this.#rendering !== null || this.#failed) return;
		let missing = themes.find((theme) => !this.#buffers.has(theme));
		if (missing === undefined) return;
		this.#worker ??= this.#hire(signal);
		if (this.#worker === null) return;
		this.#rendering = missing;
		this.#worker.postMessage(missing);
	}

	/** Starts the thread, which ends with the page or once every theme is ready. */
	#hire(signal: AbortSignal): Worker | null {
		let started = wrap(
			() => new Worker(new URL("./music-worker.ts", import.meta.url), { type: "module" }),
		);
		if (isFailure(started)) {
			this.#failed = true;
			return null;
		}
		let worker = started.data;
		worker.addEventListener("message", ({ data }: MessageEvent<Rendered>) => {
			this.#keep(data);
			if (this.#buffers.size === THEMES.length) worker.terminate();
		});
		worker.addEventListener("error", () => {
			this.#failed = true;
			worker.terminate();
		});
		signal.addEventListener("abort", () => worker.terminate());
		return worker;
	}

	/** Keeps a theme for as long as the page lasts, also when the audio starts over. */
	#keep({ samples, theme }: Rendered): void {
		let buffer = new AudioBuffer({ length: samples.length, sampleRate: MUSIC_RATE });
		buffer.copyToChannel(samples, 0);
		this.#buffers.set(theme, buffer);
		this.#rendering = null;
	}
}
