/**
 * Measures how well the game runs, for whoever turned its panel on: how often a frame comes, how long
 * the page works on each, and which part of that is the rules and which the drawing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** How far back a reading looks, in milliseconds. */
export const SPAN = 4000;

/** How often there is a new reading, in milliseconds. */
export const READ_EVERY = 250;

/** The frames it remembers: a whole span at 240 a second, with some to spare. */
const KEPT = 1024;

/** The frames it takes to know how often this screen asks for one. */
const ENOUGH = 30;

/** How many times the usual wait makes a frame late, so one whole turn of the screen was missed. */
const LATE = 1.5;

/** A part of the work on a frame. */
export type Part = "engine" | "drawing" | "rest";

/** How the game ran over the last seconds, with every time in milliseconds. */
export interface Reading {
	/** Frames a second. */
	rate: number;
	/** The work of the page on a frame, on average and in the worst one. */
	work: { average: number; worst: number };
	/** The average of each part of that work. */
	parts: Readonly<Record<Part, number>>;
	/** The frames that missed a turn of the screen, and the longest wait between two frames. */
	late: { count: number; longest: number };
}

/** The gauge of one page. It writes over the same memory, so measuring leaves nothing to clean up. */
export class Gauge {
	/** Hears that there is a new reading to show, a few times a second. */
	onReading: (() => void) | null = null;
	#waits = new Float64Array(KEPT);
	#works = new Float64Array(KEPT);
	#parts: Readonly<Record<Part, Float64Array>> = {
		engine: new Float64Array(KEPT),
		drawing: new Float64Array(KEPT),
		rest: new Float64Array(KEPT),
	};
	#sorted = new Float64Array(KEPT);
	/** Where the next frame goes, and how many there are. */
	#next = 0;
	#count = 0;
	/** When the last frame came, or null when the wait for the next one says nothing. */
	#last: number | null = null;
	#began = 0;
	#lapped = 0;
	#told = 0;
	/** The usual wait between frames when all goes well, which tells a screen of 120 Hz from one of 60. */
	#usual = Number.POSITIVE_INFINITY;

	/** Starts a frame that came at a time, which can be a little before the page gets to it. */
	begin(frame: number, at = performance.now()): void {
		this.#waits[this.#next] = this.#last === null ? 0 : frame - this.#last;
		this.#last = frame;
		this.#parts.engine[this.#next] = 0;
		this.#parts.drawing[this.#next] = 0;
		this.#parts.rest[this.#next] = 0;
		this.#began = at;
		this.#lapped = at;
	}

	/** Gives a part of the frame the time since the last lap. */
	lap(part: Part, at = performance.now()): void {
		this.#parts[part][this.#next]! += at - this.#lapped;
		this.#lapped = at;
	}

	/** Ends the frame, and tells when it is time for a new reading. */
	end(at = performance.now()): void {
		this.lap("rest", at);
		this.#works[this.#next] = at - this.#began;
		this.#next = (this.#next + 1) % KEPT;
		this.#count = Math.min(KEPT, this.#count + 1);
		if (at - this.#told < READ_EVERY) return;
		this.#told = at;
		this.onReading?.();
	}

	/** Leaves out the time until the next frame, for a page that goes to the background. */
	pause(): void {
		this.#last = null;
	}

	/** Reads the last seconds. */
	read(): Reading {
		let frames = 0;
		let waits = 0;
		let span = 0;
		let longest = 0;
		let work = { average: 0, worst: 0 };
		let parts = { engine: 0, drawing: 0, rest: 0 };
		for (; frames < this.#count && span < SPAN; frames++) {
			let at = this.#before(frames);
			let wait = this.#waits[at]!;
			if (wait > 0) this.#sorted[waits++] = wait;
			span += wait;
			longest = Math.max(longest, wait);
			work.average += this.#works[at]!;
			work.worst = Math.max(work.worst, this.#works[at]!);
			parts.engine += this.#parts.engine[at]!;
			parts.drawing += this.#parts.drawing[at]!;
			parts.rest += this.#parts.rest[at]!;
		}
		let share = 1 / Math.max(1, frames);
		return {
			rate: span === 0 ? 0 : (waits * 1000) / span,
			work: { average: work.average * share, worst: work.worst },
			parts: {
				engine: parts.engine * share,
				drawing: parts.drawing * share,
				rest: parts.rest * share,
			},
			late: { count: this.#countLate(waits), longest },
		};
	}

	/** Where the frame some frames before the next one is. */
	#before(frames: number): number {
		return (this.#next - 1 - frames + KEPT) % KEPT;
	}

	/**
	 * Counts the late ones among the waits just gathered. The best the page has done is the measure, so a
	 * game that falls to half the turns of the screen has them late instead of usual.
	 */
	#countLate(waits: number): number {
		if (waits < ENOUGH) return 0;
		let sorted = this.#sorted.subarray(0, waits).sort();
		this.#usual = Math.min(this.#usual, sorted[Math.floor(waits / 2)]!);
		return sorted.reduce((late, wait) => late + Number(wait > this.#usual * LATE), 0);
	}
}
