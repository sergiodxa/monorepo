/**
 * Several bitmaps of one size as the frames of a character, with the animations that play them.
 * It answers which frame a moment shows; the clock and the drawing stay with the game.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { isFailure, success } from "@sdxc/result";

import type { Expectations, PixelArtError, StoredFrame } from "./stored.js";

import { Bitmap } from "./bitmap.js";
import { BitmapParts } from "./parts.js";
import {
	DEFAULT_MAX_PIXELS,
	invalid,
	isRecord,
	readCollection,
	readFrame,
	readPixels,
} from "./stored.js";

export { PixelArtError } from "./stored.js";

/** Whether two bitmaps can be frames of one sprite: same size, anchor, palettes and colors. */
function isAlike(one: Bitmap<any, any>, other: Bitmap<any, any>): boolean {
	let { anchor, height, width } = one;
	if (width !== other.width || height !== other.height) return false;
	if (anchor.x !== other.anchor.x || anchor.y !== other.anchor.y) return false;
	let isSame = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b);
	return isSame(one.palettes, other.palettes) && isSame(one.colors, other.colors);
}

/** What is wrong with an animation, or `null`. */
function flawOf(
	{ duration, frames, loop }: Sprite.Animation,
	known: { has(frame: string): boolean },
): string | null {
	if (frames.length === 0) return "needs a frame";
	let missing = frames.find((frame) => !known.has(frame));
	if (missing !== undefined) return `has no frame ${missing}`;
	if (!Number.isFinite(duration) || duration <= 0) return "needs a duration over 0";
	return loop === undefined || typeof loop === "boolean"
		? null
		: "has a loop that is not a boolean";
}

/** Whether a stored value has the fields of an animation. */
function isAnimation(value: unknown): value is Sprite.Animation {
	if (!isRecord(value) || !Array.isArray(value["frames"])) return false;
	let areNames = value["frames"].every((frame) => typeof frame === "string");
	return areNames && typeof value["duration"] === "number";
}

/**
 * Named frames and the animations made of them.
 *
 * @template Frame - The names of its frames
 * @template Animation - The names of its animations
 * @template Color - The color names of its palette
 * @template Name - The names of its palettes, `default` among them
 * @example new Sprite({ frames: { stand, low }, animations: { idle: { frames: ["stand", "low"], duration: 400 } } })
 */
export class Sprite<
	Frame extends string = string,
	Animation extends string = string,
	Color extends string = string,
	Name extends string = string,
> {
	readonly width: number;
	readonly height: number;
	/** The point that goes where the sprite is put, the same in every frame. */
	readonly anchor: Bitmap["anchor"];
	readonly animations: Readonly<Record<Animation, Readonly<Sprite.Animation<Frame>>>>;
	#frames: ReadonlyMap<string, Bitmap<Color, Name>>;

	/**
	 * Copies the frames, so drawing on one afterwards leaves the sprite as it was. Throws a
	 * `RangeError` for frames that differ in size, anchor or colors, and for an animation that
	 * cannot play.
	 */
	constructor({ animations, frames }: Sprite.Options<Frame, Animation, Color, Name>) {
		let entries = Object.entries<Bitmap<Color, Name>>(frames);
		let first = entries[0]?.[1];
		if (first === undefined) throw new RangeError("A sprite needs a frame");
		for (let [name, frame] of entries) {
			if (isAlike(first, frame)) continue;
			throw new RangeError(`Frame ${name} differs from the first in size, anchor or colors`);
		}
		this.#frames = new Map(entries.map(([name, frame]) => [name, frame.clone()]));
		for (let frame of this.#frames.values()) Object.freeze(frame);
		this.width = first.width;
		this.height = first.height;
		this.anchor = first.anchor;
		let moves = Object.entries<Sprite.Animation<Frame>>(animations ?? {});
		for (let [name, animation] of moves) {
			let flaw = flawOf(animation, this.#frames);
			if (flaw !== null) throw new RangeError(`Animation ${name} ${flaw}`);
		}
		this.animations = Object.freeze(
			Object.fromEntries(
				moves.map(([name, { duration, frames: played, loop = true }]) => [
					name,
					Object.freeze({ frames: Object.freeze([...played]), duration, loop }),
				]),
			),
		) as Readonly<Record<Animation, Sprite.Animation<Frame>>>;
	}

	/**
	 * Reads what `toJSON` wrote. The frames, animations, colors and palettes asked for are checked
	 * in the file, and become the types of the sprite.
	 *
	 * @example let slime = Sprite.fromJSON(await response.json(), { animations: ["idle", "attack"] });
	 */
	static fromJSON<
		const Frame extends string = string,
		const Animation extends string = string,
		const Color extends string = string,
		const Name extends string = string,
	>(
		json: unknown,
		options: Sprite.Expected<Frame, Animation, Color, Name> = {},
	): Result<Sprite<Frame, Animation, Color, Name | "default">, PixelArtError> {
		let { animations = [], frames = [], maxPixels = DEFAULT_MAX_PIXELS } = options;
		let fields = readFrame(json, options as Expectations);
		if (isFailure(fields)) return fields;
		let { frames: images, animations: moves } = json as Record<string, unknown>;
		if (!isRecord(images)) return invalid("frames must be an object of pixels");
		if (!isRecord(moves)) return invalid("animations must be an object");
		let { anchor, height, look, width } = fields.data;
		let entries = Object.entries(images);
		if (entries.length === 0) return invalid("frames needs a frame");
		if (width * height * entries.length > maxPixels)
			return invalid(
				`${entries.length} frames of ${width}×${height} exceed maxPixels ${maxPixels}`,
			);
		for (let name of frames)
			if (!Object.hasOwn(images, name)) return invalid(`frames has no ${name}`);
		for (let name of animations)
			if (!Object.hasOwn(moves, name)) return invalid(`animations has no ${name}`);
		let known = new Set(Object.keys(images));
		for (let [name, animation] of Object.entries(moves)) {
			let flaw = isAnimation(animation) ? flawOf(animation, known) : "needs frames and a duration";
			if (flaw !== null) return invalid(`Animation ${name} ${flaw}`);
		}
		let bitmaps: [string, Bitmap][] = [];
		for (let [name, stored] of entries) {
			let pixels = readPixels(`frames.${name}`, stored, fields.data);
			if (isFailure(pixels)) return pixels;
			let parts = new BitmapParts(width, height, { ...anchor }, look, pixels.data);
			bitmaps.push([name, new Bitmap(parts as unknown as Bitmap.Options)]);
		}
		return success(
			new Sprite({
				frames: Object.fromEntries(bitmaps),
				animations: moves,
			} as unknown as Sprite.Options<Frame, Animation, Color, Name | "default">),
		);
	}

	/**
	 * Reads many sprites from one file, which is what `JSON.stringify({ slime, bat })` writes. One
	 * that cannot be read fails the whole collection, and the error names it.
	 */
	static fromCollection<const Item extends string = string>(
		json: unknown,
		options: Bitmap.Collection<Item> = {},
	): Result<Record<Item, Sprite>, PixelArtError> {
		let { maxPixels = DEFAULT_MAX_PIXELS, names = [] } = options;
		return readCollection(json, names, maxPixels, (stored, left) =>
			Sprite.fromJSON(stored, { maxPixels: left }),
		);
	}

	/** How many pixels its frames have together. */
	get pixelCount(): number {
		return this.width * this.height * this.#frames.size;
	}

	/** The names of its frames, in their order. */
	get frames(): Frame[] {
		return [...this.#frames.keys()] as Frame[];
	}

	/**
	 * A frame by its name. The same name always answers the same object, so a game can keep the
	 * canvas it painted for each. It is read-only: drawing on it throws a `TypeError`, and `clone()`
	 * makes one to draw on. Throws a `RangeError` for a name it does not have.
	 */
	frame(name: Frame): Bitmap<Color, Name> {
		let frame = this.#frames.get(name);
		if (frame === undefined) throw new RangeError(`There is no frame named ${name}`);
		return frame;
	}

	/**
	 * Each frame with its name, in the order of `frames`. They are the read-only bitmaps `frame`
	 * answers, so a canvas kept for one is found again.
	 *
	 * @example for (let [name, frame] of sprite) paint(name, frame.toImage());
	 */
	[Symbol.iterator](): IterableIterator<[Frame, Bitmap<Color, Name>]> {
		return this.#frames.entries() as IterableIterator<[Frame, Bitmap<Color, Name>]>;
	}

	/**
	 * The frame an animation shows some milliseconds after it began. One that loops starts over, and
	 * any other stays on its last frame; before its beginning, it shows the first.
	 *
	 * @example sprite.frameAt("attack", now - attackStartedAt)
	 */
	frameAt(animation: Animation, elapsed: number): Bitmap<Color, Name> {
		if (!Object.hasOwn(this.animations, animation))
			throw new RangeError(`There is no animation named ${animation}`);
		let { duration, frames, loop } = this.animations[animation];
		let turn = Math.max(0, Math.floor(elapsed / duration)) || 0;
		let index = loop ? turn % frames.length : Math.min(turn, frames.length - 1);
		return this.frame((frames[index] ?? frames[frames.length - 1]) as Frame);
	}

	/** Every frame in one of its palettes, or in colors given on the spot. */
	recolor(
		palette: Name | "default" | Readonly<Partial<Record<Color, string>>>,
	): Sprite<Frame, Animation, Color, Name> {
		return this.map((frame) => frame.recolor(palette));
	}

	/**
	 * Every frame through a change, with the same animations. Each comes as a copy to draw on or
	 * transform. They have to come out of one size, so `trim` suits a bitmap alone.
	 *
	 * @example sprite.map((frame) => frame.flipX().scale(2))
	 */
	map(
		change: (frame: Bitmap<Color, Name>, name: Frame) => Bitmap<Color, Name>,
	): Sprite<Frame, Animation, Color, Name> {
		let frames = Object.fromEntries(
			[...this.#frames].map(([name, frame]) => [name, change(frame.clone(), name as Frame)]),
		) as Record<Frame, Bitmap<Color, Name>>;
		return new Sprite({ frames, animations: this.animations });
	}

	/** What `JSON.stringify` stores: the palettes once, and the finished pixels of each frame. */
	toJSON(): Sprite.JSON {
		let stored = [...this.#frames].map(([name, frame]) => [name, frame.toJSON()] as const);
		let { pixels: _, ...shared } = stored[0]![1];
		return {
			...shared,
			frames: Object.fromEntries(stored.map(([name, { pixels }]) => [name, pixels])),
			animations: this.animations,
		};
	}
}

/** The types {@link Sprite} takes and answers. */
export namespace Sprite {
	/** Frames played in order, each for the same time. */
	export interface Animation<Frame extends string = string> {
		readonly frames: ReadonlyArray<Frame>;
		/** Milliseconds each frame is shown. */
		readonly duration: number;
		/** @default true */
		readonly loop?: boolean;
	}

	/** What a new sprite needs. */
	export interface Options<
		Frame extends string,
		Animation extends string,
		Color extends string,
		Name extends string,
	> {
		frames: Readonly<Record<Frame, Bitmap<Color, Name>>>;
		animations?: Readonly<Record<Animation, Sprite.Animation<NoInfer<Frame>>>>;
	}

	/** What `fromJSON` checks in a file. */
	export interface Expected<
		Frame extends string = string,
		Animation extends string = string,
		Color extends string = string,
		Name extends string = string,
	> extends Bitmap.Expected<Color, Name> {
		/** Frames the file must have. */
		frames?: ReadonlyArray<Frame>;
		/** Animations the file must have. */
		animations?: ReadonlyArray<Animation>;
	}

	/** A stored sprite. */
	export interface JSON extends StoredFrame {
		/** The pixels of each frame, as a stored bitmap keeps them. */
		frames: Readonly<Record<string, string>>;
		animations: Readonly<Record<string, Animation>>;
	}
}
