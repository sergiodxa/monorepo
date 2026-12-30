/**
 * What tells the dragons apart besides their color: the horns, the frill, the plates of the back, the edge of the wings
 * and the end of the tail. The body is one for all of them, so a breed is only the parts that change its outline.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DragonColor } from "~/app/services/game/styles/dragons/colors";

import type { CreatureDrawing } from "../../creatures/creature";
import type { Point, Shape } from "../../creatures/figure";

import { ownCoatsOf } from "../../creatures/creature";
import { ball, flat, limb } from "../../creatures/figure";

/** A place told from the part being drawn: first along it, or away from the middle, and then down or out of it. */
export type Place = (along: number, out: number) => Point;

/** The parts of a breed, each asked for where it goes on the body. */
export interface Breed {
	palettes: CreatureDrawing["palettes"];
	/** How high the top of its head is, with its horns, in units of the game. */
	head: number;
	/** A horn from the side, from its root: ahead, and down. */
	horn: (on: Place, tones: string) => Shape[];
	/** A horn from the front, from the middle of the head: out, and down. */
	lyre: (on: Place, tones: string) => Shape[];
	/** The frill of its cheek from the side, and from the front. */
	frill: (on: Place) => Shape[];
	ruff: (on: Place) => Shape[];
	/** One of the plates of its back, half as wide as `half`, as tall as `tall` and leaning back by `lean`. */
	plate: (on: Place, size: { half: number; tall: number; lean: number }) => Shape[];
	/** The end of its tail, ahead of its last joint. */
	tip: (on: Place) => Shape[];
	/** The edge of a wing between two of its fingers, as shares of the way from one to the next and in to the wrist. */
	hem: ReadonlyArray<readonly [along: number, inward: number]>;
}

/** The five breeds. */
export const BREEDS: Readonly<Record<DragonColor, Breed>> = {
	/** Swept horns, plates like flames and a blade at the end of the tail. */
	red: {
		head: 100,
		palettes: ownCoatsOf({
			a: "#f0604c",
			b: "#c02c38",
			c: "#701830",
			d: "#ffd878",
			e: "#e89838",
			f: "#a05028",
			i: "#fff4d8",
			I: "#c8a888",
			r: "#7c1c30",
			w: "#ffffff",
			y: "#fff0a0",
			x: "#ffe860",
		}),
		horn: (on, tones) => [limb([on(0, 0), on(-7, -3), on(-13, -8), on(-15, -16)], 4.6, 0.9, tones)],
		lyre: (on, tones) => [limb([on(6, -6), on(13, -13), on(13, -24)], 4.4, 0.9, tones)],
		frill: (on) => [flat([on(-4, 0), on(-15, 3), on(-10, 6), on(-13, 12), on(-2, 9)], "e")],
		ruff: (on) => [flat([on(7, -3), on(19, -4), on(14.6, 2), on(17, 8), on(7, 7)], "e")],
		plate: (on, { half, lean, tall }) => [flat([on(-half, 0), on(-lean, tall), on(half, 0)], "e")],
		tip: (on) => [flat([on(-2, 0), on(0, 7.4), on(13, 0), on(0, -7.4)], "e")],
		hem: [[0.5, 0.3]],
	},
	/** Fins where the others have horns, a sail along the back and the tail of a fish. */
	blue: {
		head: 100,
		palettes: ownCoatsOf({
			a: "#5cb0f0",
			b: "#2c68c0",
			c: "#1c3474",
			d: "#dcf4ec",
			e: "#4cd4c4",
			f: "#28808c",
			i: "#f0fcf8",
			I: "#8cb4c4",
			r: "#6c2c54",
			w: "#ffffff",
			y: "#c4f8ff",
			x: "#ffe860",
		}),
		horn: (on, tones) => [
			flat(
				[on(2, 2), on(-3, -7), on(-17, -13), on(-13, -6), on(-18, -3), on(-6, 5)],
				tones.at(0) === "i" ? "e" : "f",
			),
			limb([on(0, 0), on(-7, -5), on(-16, -12)], 1.9, 0.9, "b"),
		],
		lyre: (on) => [
			flat([on(5, -5), on(12, -16), on(27, -20), on(22, -12), on(27, -5), on(9, 2)], "e"),
			limb([on(6, -5), on(14, -11), on(26, -19)], 1.9, 0.9, "b"),
		],
		frill: (on) => [flat([on(-3, 3), on(-14, 7), on(-9, 9), on(-10, 15), on(-1, 10)], "e")],
		ruff: (on) => [flat([on(8, 1), on(19, 5), on(14, 8), on(15, 14), on(6, 9)], "e")],
		plate: (on, { half, lean, tall }) => [
			flat(
				[
					on(-half * 1.5, 0),
					on(-half * 1.4 - lean, tall * 0.94),
					on(-lean * 0.5, tall * 0.76),
					on(half - lean, tall * 0.98),
					on(half * 1.5, 0),
				],
				"e",
			),
			limb([on(0, 0), on(-lean * 0.5, tall * 0.7)], 1, 0.7, "f"),
		],
		tip: (on) => [
			flat([on(-3, 0), on(3, 4), on(9, 11.4), on(7, 3), on(7, -3), on(9, -11.4), on(3, -4)], "e"),
			limb([on(0, 0), on(6, 0)], 2.4, 1.2, "b"),
		],
		hem: [
			[0.24, 0.1],
			[0.5, 0.02],
			[0.76, 0.1],
		],
	},
	/** A crown of straight ice, shards along the back and a star of them at the end of the tail. */
	white: {
		head: 100,
		palettes: ownCoatsOf({
			a: "#f8fcff",
			b: "#b4cce8",
			c: "#6478a8",
			d: "#a4e4f4",
			e: "#70b8ec",
			f: "#4470b0",
			i: "#dcfaff",
			I: "#7cb4dc",
			r: "#5c3870",
			w: "#ffffff",
			y: "#f0ffff",
			x: "#40c8ff",
		}),
		horn: (on, tones) => [
			flat([on(-7, -1), on(-18, -3), on(-6, 6)], tones.at(-1)!),
			flat([on(-6, 1), on(-13, -13), on(1, 0)], tones.at(0)!),
			flat([on(-1, 1), on(-3, -16), on(7, 1)], tones.at(0)!),
		],
		lyre: (on, tones) => [
			flat([on(9, -2), on(24, -10), on(10, 4)], tones.at(-1)!),
			flat([on(6, -7), on(17, -22), on(10, -3)], tones.at(0)!),
			flat([on(1, -9), on(5, -24), on(8, -7)], tones.at(0)!),
		],
		frill: (on) => [flat([on(-4, 3), on(-15, 9), on(-6, 8), on(-8, 16), on(0, 10)], "e")],
		ruff: (on) => [flat([on(8, 2), on(19, 8), on(11, 7), on(13, 16), on(5, 9)], "e")],
		plate: (on, { half, lean, tall }) => [
			flat([on(-half * 0.9, 0), on(-half * 1.2 - lean, tall * 0.7), on(half * 0.2, 0)], "f"),
			flat([on(-half * 0.4, 0), on(-lean * 0.4, tall * 1.2), on(half * 0.8, 0)], "e"),
		],
		tip: (on) => [
			flat([on(-3, 3), on(1, 15), on(5, 3)], "f"),
			flat([on(-3, -3), on(1, -15), on(5, -3)], "f"),
			flat([on(-2, 5), on(16, 0), on(-2, -5)], "e"),
			ball(...on(2, 0), 5, 5, "ie"),
		],
		hem: [[0.5, 0.14]],
	},
	/** The horns of a ram, a back worn smooth, torn wings and a tail that ends in two. */
	black: {
		head: 100,
		palettes: ownCoatsOf({
			a: "#6c6484",
			b: "#3c3450",
			c: "#201c30",
			d: "#9c8cb8",
			e: "#7c50a4",
			f: "#48306c",
			i: "#dcd4e8",
			I: "#8c809c",
			r: "#48184c",
			w: "#ffffff",
			y: "#d49cff",
			x: "#f8a8ff",
		}),
		horn: (on, tones) => [
			limb([on(0, 0), on(-9, -5), on(-15, 2), on(-12, 11), on(-4, 13)], 5, 1.2, tones),
		],
		lyre: (on, tones) => [
			limb([on(6, -7), on(16, -10), on(22, -1), on(18, 8), on(12, 7)], 4.8, 1.2, tones),
		],
		frill: () => [],
		ruff: () => [],
		plate: (on, { half, tall }) => [
			flat([on(-half * 0.9, 0), on(-half * 1.5, tall * 0.5), on(half * 0.7, 0)], "I"),
		],
		tip: (on) => [
			limb([on(-3, 0), on(5, 4), on(13, 4)], 2.8, 0.6, "b"),
			limb([on(-3, 0), on(5, -4), on(12, -8)], 2.8, 0.6, "b"),
		],
		hem: [
			[0.2, 0.32],
			[0.36, 0.04],
			[0.55, 0.42],
			[0.72, 0.08],
			[0.86, 0.26],
		],
	},
	/** Horns that branch like a tree, leaves along the back and a pod full of spores for a tail. */
	green: {
		head: 102,
		palettes: ownCoatsOf({
			a: "#94d050",
			b: "#4c9440",
			c: "#245038",
			d: "#f4ecac",
			e: "#e0d858",
			f: "#8c9434",
			i: "#d4a468",
			I: "#885c40",
			r: "#70283c",
			w: "#ffffff",
			y: "#f8ff9c",
			x: "#ff9c48",
		}),
		horn: (on, tones) => [
			limb([on(-6, -7), on(1, -12), on(1, -18)], 2, 1.2, tones),
			limb([on(-7, -9), on(-14, -12)], 2, 1.2, tones),
			limb([on(0, 0), on(-6, -6), on(-8, -13), on(-7, -21)], 3.4, 1.4, tones),
			ball(...on(1, -19), 2.8, 2.6, "e"),
			ball(...on(-14, -12), 2.8, 2.6, "e"),
		],
		lyre: (on, tones) => [
			limb([on(12, -13), on(23, -14)], 2, 1.2, tones),
			limb([on(11, -12), on(6, -17)], 2, 1.2, tones),
			limb([on(6, -6), on(12, -13), on(16, -22)], 3.4, 1.4, tones),
			ball(...on(24, -14), 2.8, 2.6, "e"),
			ball(...on(6, -18), 2.8, 2.6, "e"),
		],
		frill: (on) => [flat([on(-3, 1), on(-10, -1), on(-16, 5), on(-9, 10), on(-1, 9)], "e")],
		ruff: (on) => [flat([on(7, -2), on(15, -4), on(21, 2), on(14, 7), on(7, 6)], "e")],
		plate: (on, { half, lean, tall }) => [
			flat(
				[
					on(-half * 0.5, 0),
					on(-half * 1.5 - lean, tall * 0.5),
					on(-half - lean, tall),
					on(half * 0.4 - lean * 0.4, tall * 0.7),
					on(half * 0.6, 0),
				],
				"e",
			),
		],
		tip: (on) => [
			flat([on(-3, 2), on(2, 12), on(9, 5)], "f"),
			flat([on(-3, -2), on(2, -12), on(9, -5)], "f"),
			ball(...on(7, 0), 7.4, 7, "de"),
		],
		hem: [
			[0.3, -0.02],
			[0.55, 0.16],
			[0.76, 0.02],
		],
	},
};
