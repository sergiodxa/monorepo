/**
 * The painted sheets of a match, by look and color. Each is painted the first time it is asked for, a few
 * milliseconds in each frame, and all of them again when the browser drops its canvases.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";

import type { Look } from "~/resources/art/look";
import type { Sheet } from "~/resources/art/sheet";

import { paintSheet } from "~/resources/art/sheet";

/** Milliseconds of each frame that go to painting. */
const BUDGET = 6;

/** Milliseconds between two looks at whether the browser kept the canvases. */
const LOOK_EVERY = 1000;

/** A sheet ready to be drawn from. */
export type Sprite = Omit<Sheet, "data"> & { canvas: HTMLCanvasElement };

/** Makes a canvas of a size with its context. */
export function canvasOf(width: number, height: number) {
	let canvas = document.createElement("canvas");
	canvas.width = Math.max(1, Math.ceil(width));
	canvas.height = Math.max(1, Math.ceil(height));
	return { canvas, context: canvas.getContext("2d")! };
}

/** The least alpha of what counts as the thing itself, over the one of its shadow. */
const SOLID = 170;

/** The smallest square of a sheet with everything solid of the cell at a height, a pixel around it. */
function bodyOf(
	sheet: HTMLCanvasElement,
	top: number,
	{ height, width }: { height: number; width: number },
): { size: number; x: number; y: number } {
	let { data } = sheet.getContext("2d")!.getImageData(0, top, width, height);
	let [left, right, first, last] = [width, 0, height, 0];
	for (let pixel = 0; pixel < width * height; pixel++) {
		if (data[pixel * 4 + 3]! < SOLID) continue;
		let [x, y] = [pixel % width, Math.floor(pixel / width)];
		[left, right] = [Math.min(left, x), Math.max(right, x)];
		[first, last] = [Math.min(first, y), Math.max(last, y)];
	}
	if (right < left) return { size: Math.max(width, height), x: 0, y: top };
	let size = Math.max(right - left, last - first) + 3;
	return {
		size,
		x: Math.round((left + right - size) / 2),
		y: top + Math.round((first + last - size) / 2),
	};
}

/**
 * The bytes of sheets to keep. One side with everything takes some 200 MB, and a browser that has given
 * too much to canvases refuses the next one.
 */
const MOST_BYTES = 256_000_000;

/** Milliseconds without being drawn that make a sheet one that can go. */
const IDLE = 5000;

/** Milliseconds before a sheet that could not be painted is tried again. */
const RETRY = 2000;

/** A sheet to paint. */
interface Wanted {
	look: string;
	team: string;
}

/** A sheet that is kept, and when it was last asked for. */
interface Kept {
	sprite: Sprite;
	usedAt: number;
}

/** Every sheet of a match. */
export class Sprites {
	/** Counts the times every canvas had to be painted again, for whoever keeps canvases of its own. */
	age = 0;
	#kept = new Map<string, Kept>();
	#icons = new Map<string, string>();
	/** What is on the map waits in front of what only a button shows. */
	#waiting = { now: new Map<string, Wanted>(), later: new Map<string, Wanted>() };
	/** When each sheet that failed can be tried again. */
	#failed = new Map<string, number>();
	#isPainting = false;
	#lookedAt = 0;
	#now = 0;
	#bytes = 0;
	/** A dot that vanishes with the rest when the browser drops canvases. */
	#witness = canvasOf(1, 1);

	/** The sheets of the looks of a pack, which take up to some bytes. */
	constructor(
		private readonly looks: Record<string, unknown>,
		private readonly most = MOST_BYTES,
	) {
		this.#mark();
	}

	/** The bytes the kept sheets take. */
	get bytes(): number {
		return this.#bytes;
	}

	/** The sheet of a look in a color, or null until it is painted. */
	get(look: string, team: string, when: "now" | "later" = "now"): Sprite | null {
		let name = `${look}/${team}`;
		let kept = this.#kept.get(name);
		if (kept !== undefined) {
			kept.usedAt = this.#now;
			return kept.sprite;
		}
		if (when === "now") this.#waiting.later.delete(name);
		else if (this.#waiting.now.has(name)) return null;
		this.#waiting[when].set(name, { look, team });
		return null;
	}

	/** Its first frame as an address an image can show, or null until it is painted. */
	icon(look: string, team: string): string | null {
		let name = `${look}/${team}`;
		let known = this.#icons.get(name);
		if (known !== undefined) return known;
		let sprite = this.get(look, team, "later");
		if (sprite === null) return null;
		let { cell, rows } = sprite;
		/** Facing the lower left, which shows both its front and its side. */
		let row = rows > 1 ? 1 : 0;
		let { size, x, y } = bodyOf(sprite.canvas, row * cell.height, cell);
		let { canvas, context } = canvasOf(size, size);
		context.drawImage(sprite.canvas, x, y, size, size, 0, 0, size, size);
		let address = canvas.toDataURL();
		this.#icons.set(name, address);
		return address;
	}

	/** Whether nothing is left to paint. */
	get isReady(): boolean {
		let { later, now } = this.#waiting;
		return now.size === 0 && later.size === 0 && !this.#isPainting;
	}

	/** Paints what was asked for until the time of a frame runs out. One that fails waits for its next try. */
	async work(now: number): Promise<void> {
		this.#now = now;
		if (now - this.#lookedAt > LOOK_EVERY) this.#check(now);
		if (this.#isPainting) return;
		this.#isPainting = true;
		let until = performance.now() + BUDGET;
		for (let next = this.#next(); next !== null; next = this.#next()) {
			let [name, { look, team }] = next;
			let isPainted = false;
			try {
				let sheet = await paintSheet({ name, look: this.looks[look] as Look, team });
				if (!isFailure(sheet)) {
					this.#keep(sheet.data);
					isPainted = true;
				}
			} catch {
				isPainted = false;
			}
			if (isPainted) this.#failed.delete(name);
			else this.#failed.set(name, this.#now + RETRY);
			this.#waiting.now.delete(name);
			this.#waiting.later.delete(name);
			if (performance.now() > until) break;
		}
		this.#isPainting = false;
	}

	/** The next sheet to paint, or null when all that is left failed a moment ago. */
	#next(): [string, Wanted] | null {
		for (let wanted of [this.#waiting.now, this.#waiting.later]) {
			for (let one of wanted) if ((this.#failed.get(one[0]) ?? 0) <= this.#now) return one;
		}
		return null;
	}

	/** Makes room for a sheet and puts it on a canvas. */
	#keep({ data, ...sheet }: Sheet): void {
		this.#free(data.byteLength);
		let { canvas, context } = canvasOf(sheet.width, sheet.height);
		context.putImageData(new ImageData(data, sheet.width, sheet.height), 0, 0);
		this.#kept.set(sheet.name, { sprite: { ...sheet, canvas }, usedAt: this.#now });
		this.#bytes += data.byteLength;
	}

	/** Lets go of the sheets nobody draws, the oldest first, until some bytes fit. */
	#free(bytes: number): void {
		let old = [...this.#kept].filter(([, { usedAt }]) => this.#now - usedAt > IDLE);
		for (let [name, { sprite }] of old.toSorted((one, other) => one[1].usedAt - other[1].usedAt)) {
			if (this.#bytes + bytes <= this.most) return;
			this.#kept.delete(name);
			this.#bytes -= sprite.width * sprite.height * 4;
			/** Safari gives the memory back at once only when the canvas is empty. */
			Object.assign(sprite.canvas, { width: 0, height: 0 });
		}
	}

	#mark(): void {
		this.#witness = canvasOf(1, 1);
		this.#witness.context.fillRect(0, 0, 1, 1);
	}

	#check(now: number): void {
		this.#lookedAt = now;
		if (this.#witness.context.getImageData(0, 0, 1, 1).data[3] !== 0) return;
		this.#mark();
		this.#kept.clear();
		this.#bytes = 0;
		this.age += 1;
	}
}
