/**
 * What tells the whelps apart besides their color: the first signs of the horns, the frill, the wings and the tail
 * their breed grows into, all still round and short.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DragonColor } from "~/app/services/game/styles/dragons/colors";

import type { CreatureDrawing } from "../../creatures/creature";
import type { Shape } from "../../creatures/figure";

import { ownCoatsOf } from "../../creatures/creature";
import { ball, flat, limb } from "../../creatures/figure";

import type { Place } from "./breeds";

/** The parts of a small one, each asked for by how far out and how far up it is from where it grows. */
export interface WhelpBreed {
	palettes: CreatureDrawing["palettes"];
	/** One of its two horns, from its root on the head. */
	horn: (on: Place) => Shape[];
	/** The frill of one cheek. */
	frill: (on: Place) => Shape[];
	/** The end of its tail. */
	tip: (on: Place) => Shape[];
	/** The edge of a wing from its tip back to the body: out, and down. */
	hem: ReadonlyArray<readonly [out: number, down: number]>;
}

/** The colors every one of them shares: its milk, the smoke of a sneeze and the inside of its mouth. */
const SHARED = { w: "#ffffff", W: "#b8b4c4", o: "#181018" } as const;

/** The five breeds. */
export const WHELP_BREEDS: Readonly<Record<DragonColor, WhelpBreed>> = {
	/** Two points for horns and a small blade. */
	red: {
		palettes: ownCoatsOf({
			...SHARED,
			a: "#ff8058",
			b: "#dc4030",
			c: "#8c2038",
			d: "#ffbc50",
			e: "#cc7430",
			y: "#ffe8b8",
			Y: "#e0a468",
			r: "#8c1c38",
			z: "#ffe068",
			x: "#a85c18",
		}),
		horn: (on) => [flat([on(-2, 0), on(2, 6), on(2, 0)], "y")],
		frill: (on) => [flat([on(0, 0), on(5, 0.6), on(2.6, -2.8), on(4, -5.4), on(-1, -6)], "e")],
		tip: (on) => [flat([on(-3.4, -1), on(0, 5), on(3.4, -1)], "d")],
		hem: [
			[7.6, 1.4],
			[5, 0.6],
			[4, 4],
		],
	},
	/** Two fins on its head and the tail of a tadpole. */
	blue: {
		palettes: ownCoatsOf({
			...SHARED,
			a: "#78c4f8",
			b: "#3c80d4",
			c: "#24448c",
			d: "#70e4d0",
			e: "#34a0a4",
			y: "#e4f8f0",
			Y: "#94c4cc",
			r: "#6c2c54",
			z: "#c4f8ff",
			x: "#2454a4",
		}),
		horn: (on) => [flat([on(-3, -1), on(-0.6, 6), on(6, 7), on(4, 3), on(5.4, 0), on(1, -2)], "d")],
		frill: (on) => [flat([on(0, -2), on(5, -4), on(3, -5.4), on(3, -8), on(-1, -6)], "e")],
		tip: (on) => [flat([on(-1.4, -2), on(-6, 4), on(0, 2.4), on(6, 4), on(1.4, -2)], "d")],
		hem: [
			[8, 1],
			[6.4, 3],
			[3.6, 4],
		],
	},
	/** Three short crystals and a snowball with points. */
	white: {
		palettes: ownCoatsOf({
			...SHARED,
			a: "#ffffff",
			b: "#c4d8f0",
			c: "#7488b4",
			d: "#8cd0f4",
			e: "#5488c4",
			y: "#d0f4fc",
			Y: "#90bcdc",
			r: "#5c3870",
			z: "#e8ffff",
			x: "#1c78c8",
		}),
		horn: (on) => [
			flat([on(0, -2), on(6, 2.4), on(3, -3)], "d"),
			flat([on(-3.4, 0), on(-1, 7), on(1.4, -1)], "y"),
		],
		frill: (on) => [flat([on(0, -1), on(5, -3), on(1.4, -4), on(2.4, -8), on(-1, -6)], "d")],
		tip: (on) => [
			flat([on(-5.6, 1), on(0, 3), on(0, -1)], "d"),
			flat([on(5.6, 1), on(0, 3), on(0, -1)], "d"),
			flat([on(-2.4, 1), on(0, 6), on(2.4, 1)], "d"),
			ball(...on(0, 0.6), 2.4, 2.4, "y"),
		],
		hem: [
			[7.8, 1.6],
			[4, 4],
		],
	},
	/** Two buns that will be the horns of a ram, and a forked tail. */
	black: {
		palettes: ownCoatsOf({
			...SHARED,
			a: "#847ca0",
			b: "#4c4464",
			c: "#282238",
			d: "#a06cc8",
			e: "#603c88",
			y: "#dcd4e8",
			Y: "#a498b8",
			r: "#48184c",
			z: "#d49cff",
			x: "#a430b4",
		}),
		horn: (on) => [limb([on(-1, 0), on(3, 2), on(5.4, -2), on(3, -4)], 2.2, 1.1, "yY")],
		frill: () => [],
		tip: (on) => [
			limb([on(0, -1), on(-3.6, 4)], 1.5, 0.6, "b"),
			limb([on(0, -1), on(3.6, 4)], 1.5, 0.6, "b"),
		],
		hem: [
			[7, -1],
			[7.4, 2.4],
			[5, 0.4],
			[4.6, 4.4],
			[2.6, 2],
		],
	},
	/** Two shoots with a bud each, and a bud for a tail. */
	green: {
		palettes: ownCoatsOf({
			...SHARED,
			a: "#acdc68",
			b: "#60a848",
			c: "#305c3c",
			d: "#ece468",
			e: "#a4a83c",
			y: "#f8f0bc",
			Y: "#ccc080",
			r: "#70283c",
			z: "#f8ff9c",
			x: "#b45418",
		}),
		horn: (on) => [
			limb([on(-1, -1), on(0, 4), on(2.6, 5.4)], 1.3, 1, "e"),
			ball(...on(3, 6), 2, 1.9, "d"),
		],
		frill: (on) => [flat([on(0, 1), on(4, 0.6), on(6, -2), on(3, -4.6), on(-1, -4)], "d")],
		tip: (on) => [
			flat([on(-1, 0), on(-5, 2.6), on(-1, 4)], "e"),
			flat([on(1, 0), on(5, 2.6), on(1, 4)], "e"),
			ball(...on(0, 2), 2.8, 3, "yd"),
		],
		hem: [
			[8.6, 0],
			[6.8, 3.4],
			[3.6, 4],
		],
	},
};
