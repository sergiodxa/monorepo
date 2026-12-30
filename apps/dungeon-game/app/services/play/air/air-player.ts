/**
 * Plays the air of a floor through the audio of the sounds and at their volume. Its beds come and go by
 * chance, twice each at speeds that keep changing, so no turn of them is ever heard again; its small
 * sounds fall at random moments and places. A bed is rendered on a thread that ends as soon as it is done.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, wrap } from "@sdxc/result";

import type { StyleId } from "~/app/services/game/world/types";

import type { SoundPlayer } from "../sound-player";

import { LOUDEST } from "../options";

import type { AirMood } from "./air-mood";
import type { Layer } from "./airs";
import type { Bed } from "./beds";
import type { Rendered } from "./worker";

import { AIRS } from "./airs";
import { BED_RATE } from "./beds";

/**
 * Seconds an air takes to get most of the way in or out, and until one that leaves is gone. They are long
 * enough for a change of floor to be felt and never noticed.
 */
const FADE = { most: 1.2, gone: 7 } as const;

/** Seconds the level takes to step back for a fight, and to return once it is over. */
const STEP = { back: 0.25, forward: 2.5 } as const;

/** How much of the air is left while it steps back for a fight, and while the game is paused. */
export const LEFT = { hushed: 0.3, paused: 0.35 } as const;

/** Seconds from one drift of a bed to the next, at least and at most. */
const DRIFT = [3, 8] as const;

/** How far the speed of a bed drifts, to each side. */
const BEND = 0.07;

/** How far to the sides the two copies of a bed are, and the small sounds can be, from 0 to 1. */
const SIDES = { bed: 0.6, detail: 0.8 } as const;

/** How low a bed goes as it drifts when its place says nothing. */
const LEAST = 0.6;

/** The quietest a small sound can be next to its closest, which is how far away it seems. */
const FARTHEST = 0.35;

/** A bed that sounds. */
interface Strand {
	layer: Layer;
	gain: GainNode;
	sources: AudioBufferSourceNode[];
	/** When it drifts again, in the audio's time. */
	again: number;
}

/** An air that sounds. */
interface Voice {
	style: StyleId;
	gain: GainNode;
	strands: Strand[];
}

/** A number by chance between two. */
function between(least: number, most: number): number {
	return least + Math.random() * (most - least);
}

/** The level a number of decibels under the whole one is. */
function levelAt(decibels: number): number {
	return 10 ** (decibels / 20);
}

/** The air of one page. */
export class AirPlayer {
	#sounds: SoundPlayer;
	#context: AudioContext | null = null;
	#output: GainNode | null = null;
	#level = 0;
	#voice: Voice | null = null;
	#buffers = new Map<Bed, AudioBuffer>();
	#worker: Worker | null = null;
	/** The bed being rendered. */
	#rendering: Bed | null = null;
	/** Whether this browser cannot render on a thread, which leaves the game without its air. */
	#failed = false;
	/** When the next small sound falls, in the audio's time. */
	#again = 0;
	/** Cuts the last small sound short. */
	#hush: (() => void) | null = null;

	/** Sounds through the audio of a player, at its volume. */
	constructor(sounds: SoundPlayer) {
		this.#sounds = sounds;
	}

	/**
	 * Moves the air to a moment. It can be called on every frame, and with the sounds off it renders and
	 * plays nothing.
	 *
	 * @param signal Ends the thread the beds are rendered on.
	 */
	play(
		mood: AirMood | null,
		{ isPaused, signal }: { isPaused: boolean; signal: AbortSignal },
	): void {
		let { context, volume } = this.#sounds;
		if (context !== this.#context) this.#startOver(context);
		let wanted = volume > 0 && context !== null ? mood : null;
		let beds = wanted === null ? [] : AIRS[wanted.style].layers.map(({ bed }) => bed);
		for (let bed of this.#buffers.keys()) if (!beds.includes(bed)) this.#buffers.delete(bed);
		this.#prepare(beds, signal);
		if (context === null || this.#output === null) return;
		if (this.#voice !== null && this.#voice.style !== wanted?.style) this.#leave(context);
		if (wanted === null) return;
		let isBack = wanted.isHushed || isPaused;
		let left = (wanted.isHushed ? LEFT.hushed : 1) * (isPaused ? LEFT.paused : 1);
		this.#settle(context, this.#output, (volume / LOUDEST) * left);
		if (this.#voice === null) this.#enter(context, this.#output, wanted.style);
		for (let strand of this.#voice?.strands ?? []) this.#drift(context, strand);
		this.#scatter(context, wanted.style, isBack);
	}

	/** Leaves the audio that ended behind; the air starts again on the new one. */
	#startOver(context: AudioContext | null): void {
		this.#voice = null;
		this.#hush = null;
		this.#again = 0;
		this.#level = 0;
		this.#context = context;
		this.#output = context?.createGain() ?? null;
		if (context === null || this.#output === null) return;
		this.#output.gain.value = 0;
		this.#output.connect(context.destination);
	}

	/** Moves everything to a level: down at once, so a fight is never late, and up little by little. */
	#settle(context: AudioContext, output: GainNode, level: number): void {
		if (level === this.#level) return;
		let time = level < this.#level ? STEP.back : STEP.forward;
		output.gain.setTargetAtTime(level, context.currentTime, time);
		this.#level = level;
	}

	/** Brings the air of a style in, once all of its beds are ready. */
	#enter(context: AudioContext, output: GainNode, style: StyleId): void {
		let { layers } = AIRS[style];
		if (!layers.every(({ bed }) => this.#buffers.has(bed))) return;
		let now = context.currentTime;
		let gain = context.createGain();
		gain.gain.setValueAtTime(0, now);
		gain.gain.setTargetAtTime(1, now, FADE.most);
		gain.connect(output);
		let strands = layers.map((layer) => this.#lay(context, gain, layer));
		this.#voice = { style, gain, strands };
		this.#again = now + FADE.most + between(...AIRS[style].gap);
	}

	/** Starts a bed twice, one copy to each side, from two moments of it chosen by chance. */
	#lay(context: AudioContext, output: GainNode, layer: Layer): Strand {
		let buffer = this.#buffers.get(layer.bed)!;
		let gain = context.createGain();
		gain.gain.value = levelAt(layer.level) * between(layer.least ?? LEAST, 1);
		gain.connect(output);
		let start = Math.random();
		let sources = [-SIDES.bed, SIDES.bed].map((side, index) => {
			let source = context.createBufferSource();
			let pan = context.createStereoPanner();
			source.buffer = buffer;
			source.loop = true;
			source.playbackRate.value = layer.rate ?? 1;
			pan.pan.value = side;
			source.connect(pan).connect(gain);
			let from = (start + index * between(0.35, 0.65)) % 1;
			source.start(context.currentTime, from * buffer.duration);
			return source;
		});
		return { layer, gain, sources, again: 0 };
	}

	/** Lets a bed swell or fall and bends each copy its own way, whenever it is its time. */
	#drift(context: AudioContext, strand: Strand): void {
		let now = context.currentTime;
		if (now < strand.again) return;
		let { gain, layer, sources } = strand;
		let time = between(...DRIFT);
		strand.again = now + time;
		let level = levelAt(layer.level) * between(layer.least ?? LEAST, 1);
		gain.gain.setTargetAtTime(level, now, time / 3);
		for (let { playbackRate } of sources) {
			let rate = (layer.rate ?? 1) * between(1 - BEND, 1 + BEND);
			playbackRate.setTargetAtTime(rate, now, time / 2);
		}
	}

	/** Lets the next small sound fall when it is its time, and none while the air steps back. */
	#scatter(context: AudioContext, style: StyleId, isBack: boolean): void {
		let now = context.currentTime;
		let { details, gap } = AIRS[style];
		if (isBack) {
			this.#hush?.();
			this.#hush = null;
			this.#again = Math.max(this.#again, now + gap[0]);
			return;
		}
		if (this.#voice === null || now < this.#again) return;
		this.#again = now + between(...gap);
		let { name, rate = 1, volume } = details[Math.floor(Math.random() * details.length)]!;
		this.#hush = this.#sounds.scatter(name, {
			volume: volume * between(FARTHEST, 1),
			pan: between(-SIDES.detail, SIDES.detail),
			rate: rate * between(1 - BEND, 1 + BEND),
		});
	}

	/** Lets the air fade out from wherever its level is. */
	#leave(context: AudioContext): void {
		let voice = this.#voice;
		if (voice === null) return;
		let now = context.currentTime;
		this.#voice = null;
		voice.gain.gain.setTargetAtTime(0, now, FADE.most);
		for (let { sources } of voice.strands) {
			for (let source of sources) source.stop(now + FADE.gone);
		}
	}

	/** Has the first bed that is missing rendered, and lets the thread go once there is none. */
	#prepare(beds: ReadonlyArray<Bed>, signal: AbortSignal): void {
		if (this.#rendering !== null || this.#failed) return;
		let missing = beds.find((bed) => !this.#buffers.has(bed));
		if (missing === undefined) {
			this.#worker?.terminate();
			this.#worker = null;
			return;
		}
		this.#worker ??= this.#hire(signal);
		if (this.#worker === null) return;
		this.#rendering = missing;
		this.#worker.postMessage(missing);
	}

	/** Starts the thread, which also ends with the page. */
	#hire(signal: AbortSignal): Worker | null {
		let started = wrap(
			() => new Worker(new URL("./worker.ts", import.meta.url), { type: "module" }),
		);
		if (isFailure(started)) {
			this.#failed = true;
			return null;
		}
		let worker = started.data;
		worker.addEventListener("message", ({ data }: MessageEvent<Rendered>) => this.#keep(data));
		worker.addEventListener("error", () => {
			this.#failed = true;
			worker.terminate();
		});
		signal.addEventListener("abort", () => this.#worker?.terminate(), { once: true });
		return worker;
	}

	/** Keeps a bed for as long as its style is around. */
	#keep({ bed, samples }: Rendered): void {
		let buffer = new AudioBuffer({ length: samples.length, sampleRate: BED_RATE });
		buffer.copyToChannel(samples, 0);
		this.#buffers.set(bed, buffer);
		this.#rendering = null;
	}
}
