/**
 * The air of each style of floors: which beds lie under its music and which small sounds come now and
 * then. Styles that are alike share them. None uses a sound close to a warning of its own style.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleId } from "~/app/services/game/world/types";

import type { SoundName } from "../sounds";

import type { Bed } from "./beds";

/** A bed as a place plays it. */
export interface Layer {
	bed: Bed;
	/** Decibels under the level every bed is rendered at. */
	level: number;
	/** How fast it goes, which also makes it higher; 1 when missing. */
	rate?: number;
	/** How far down it goes as it comes and goes, from 0 to 1; 0.6 when missing. */
	least?: number;
}

/** A small sound of a place. */
export interface Detail {
	name: SoundName;
	/** How loud it is at its closest, from 0 to 1. */
	volume: number;
	/** How fast it goes, which also makes it higher; 1 when missing. */
	rate?: number;
}

/** The air of a style. */
export interface Air {
	layers: ReadonlyArray<Layer>;
	details: ReadonlyArray<Detail>;
	/** The least and the most seconds from one small sound to the next. */
	gap: readonly [number, number];
}

/** The air of every style. */
export const AIRS: Readonly<Record<StyleId, Air>> = {
	caves: {
		layers: [{ bed: "cave", level: -18 }],
		details: [
			{ name: "air-drop", volume: 0.3 },
			{ name: "air-drop", volume: 0.2, rate: 0.8 },
			{ name: "air-drop", volume: 0.25, rate: 1.2 },
			{ name: "air-pebble", volume: 0.2 },
		],
		gap: [1.5, 6],
	},
	burrow: {
		layers: [{ bed: "cave", level: -17, rate: 0.75 }],
		details: [
			{ name: "air-sift", volume: 0.3 },
			{ name: "air-sift", volume: 0.25, rate: 0.75 },
		],
		gap: [3, 9],
	},
	catacombs: {
		layers: [
			{ bed: "cave", level: -20, rate: 1.25 },
			{ bed: "wind", level: -25, rate: 0.7, least: 0.3 },
		],
		details: [
			{ name: "air-sift", volume: 0.2, rate: 1.2 },
			{ name: "air-drop", volume: 0.18, rate: 0.7 },
		],
		gap: [5, 14],
	},
	mine: {
		layers: [{ bed: "cave", level: -18, rate: 0.9 }],
		details: [
			{ name: "air-timber", volume: 0.3 },
			{ name: "air-pebble", volume: 0.25 },
			{ name: "air-pebble", volume: 0.2, rate: 0.8 },
			{ name: "air-sift", volume: 0.2 },
		],
		gap: [3, 9],
	},
	labyrinth: {
		layers: [
			{ bed: "wind", level: -18, rate: 0.65, least: 0.35 },
			{ bed: "fire", level: -27, rate: 1.1 },
		],
		details: [{ name: "air-ember", volume: 0.18 }],
		gap: [4, 11],
	},
	forest: {
		layers: [{ bed: "leaves", level: -19, least: 0.35 }],
		details: [
			{ name: "air-rustle", volume: 0.18 },
			{ name: "air-cricket", volume: 0.12 },
			{ name: "air-timber", volume: 0.22, rate: 1.2 },
		],
		gap: [3, 9],
	},
	garden: {
		layers: [{ bed: "leaves", level: -20, rate: 1.2, least: 0.3 }],
		details: [
			{ name: "air-cricket", volume: 0.14 },
			{ name: "air-cricket", volume: 0.1, rate: 0.88 },
			{ name: "air-rustle", volume: 0.15 },
		],
		gap: [1.5, 6],
	},
	marsh: {
		layers: [
			{ bed: "water", level: -21, rate: 0.75 },
			{ bed: "leaves", level: -26, rate: 0.8 },
		],
		details: [
			{ name: "air-cricket", volume: 0.12, rate: 0.75 },
			{ name: "air-drop", volume: 0.2, rate: 0.65 },
		],
		gap: [2, 7],
	},
	aerie: {
		layers: [
			{ bed: "wind", level: -20, rate: 1.1, least: 0.3 },
			{ bed: "leaves", level: -28, least: 0.3 },
		],
		details: [
			{ name: "air-rustle", volume: 0.18, rate: 1.2 },
			{ name: "air-timber", volume: 0.2, rate: 1.4 },
		],
		gap: [4, 11],
	},
	loom: {
		layers: [
			{ bed: "cave", level: -20, rate: 1.4 },
			{ bed: "leaves", level: -30, rate: 0.7, least: 0.2 },
		],
		details: [{ name: "air-rustle", volume: 0.14, rate: 0.65 }],
		gap: [5, 14],
	},
	ruins: {
		layers: [{ bed: "water", level: -19 }],
		details: [
			{ name: "air-drop", volume: 0.28 },
			{ name: "air-drop", volume: 0.2, rate: 0.75 },
		],
		gap: [2, 7],
	},
	swamp: {
		layers: [{ bed: "water", level: -20, rate: 0.6 }],
		details: [
			{ name: "air-cricket", volume: 0.12, rate: 0.7 },
			{ name: "air-cricket", volume: 0.1, rate: 0.8 },
			{ name: "air-rustle", volume: 0.12, rate: 0.7 },
		],
		gap: [2, 7],
	},
	temple: {
		layers: [
			{ bed: "cave", level: -20, rate: 1.1 },
			{ bed: "water", level: -28, rate: 1.1 },
		],
		details: [
			{ name: "air-drop", volume: 0.28, rate: 0.9 },
			{ name: "air-drop", volume: 0.2, rate: 1.15 },
		],
		gap: [3, 10],
	},
	serpents: {
		layers: [
			{ bed: "cave", level: -19, rate: 0.9 },
			{ bed: "water", level: -31, rate: 0.8 },
		],
		details: [
			{ name: "air-pebble", volume: 0.2, rate: 0.9 },
			{ name: "air-drop", volume: 0.2, rate: 0.65 },
		],
		gap: [4, 12],
	},
	reef: {
		layers: [{ bed: "surge", level: -15, least: 0.35 }],
		details: [
			{ name: "air-ember", volume: 0.12, rate: 1.5 },
			{ name: "air-pebble", volume: 0.16, rate: 1.3 },
		],
		gap: [2, 7],
	},
	forge: {
		layers: [{ bed: "fire", level: -17 }],
		details: [
			{ name: "air-ember", volume: 0.3 },
			{ name: "air-ember", volume: 0.25, rate: 0.8 },
		],
		gap: [1.5, 6],
	},
	fortress: {
		layers: [
			{ bed: "fire", level: -21, rate: 1.1 },
			{ bed: "wind", level: -25, rate: 0.9, least: 0.3 },
		],
		details: [
			{ name: "air-cloth", volume: 0.25 },
			{ name: "air-ember", volume: 0.22 },
			{ name: "air-timber", volume: 0.2 },
		],
		gap: [3, 9],
	},
	rivers: {
		layers: [{ bed: "fire", level: -16, rate: 0.5, least: 0.5 }],
		details: [
			{ name: "air-ember", volume: 0.25, rate: 0.6 },
			{ name: "air-pebble", volume: 0.18, rate: 0.7 },
		],
		gap: [3, 9],
	},
	gate: {
		layers: [
			{ bed: "wind", level: -19, rate: 0.55, least: 0.3 },
			{ bed: "fire", level: -23, rate: 0.8 },
		],
		details: [{ name: "air-ember", volume: 0.22, rate: 0.75 }],
		gap: [3, 10],
	},
	bronze: {
		layers: [{ bed: "works", level: -20 }],
		details: [
			{ name: "air-cog", volume: 0.3 },
			{ name: "air-cog", volume: 0.25, rate: 0.75 },
			{ name: "air-cog", volume: 0.2, rate: 1.3 },
		],
		gap: [1.5, 6],
	},
	frozen: {
		layers: [{ bed: "wind", level: -18, least: 0.3 }],
		details: [
			{ name: "air-ice", volume: 0.2 },
			{ name: "air-ice", volume: 0.15, rate: 0.8 },
		],
		gap: [4, 12],
	},
	castle: {
		layers: [{ bed: "wind", level: -17, rate: 0.75, least: 0.25 }],
		details: [
			{ name: "air-cloth", volume: 0.25 },
			{ name: "air-cloth", volume: 0.2, rate: 0.75 },
		],
		gap: [5, 13],
	},
	crypt: {
		layers: [{ bed: "cave", level: -19, rate: 1.15 }],
		details: [
			{ name: "air-ice", volume: 0.2, rate: 0.7 },
			{ name: "air-ice", volume: 0.18 },
			{ name: "air-drop", volume: 0.15, rate: 1.3 },
		],
		gap: [4, 11],
	},
	mountain: {
		layers: [{ bed: "wind", level: -17, rate: 1.25, least: 0.25 }],
		details: [
			{ name: "air-cloth", volume: 0.28, rate: 1.3 },
			{ name: "air-timber", volume: 0.2 },
		],
		gap: [4, 11],
	},
	lair: {
		layers: [
			{ bed: "wind", level: -19, rate: 0.9, least: 0.3 },
			{ bed: "cave", level: -22, rate: 0.8 },
		],
		details: [
			{ name: "air-chain", volume: 0.2 },
			{ name: "air-chain", volume: 0.15, rate: 0.8 },
			{ name: "air-ice", volume: 0.15, rate: 0.75 },
		],
		gap: [5, 14],
	},
	dragons: {
		layers: [
			{ bed: "cave", level: -16, rate: 0.6, least: 0.3 },
			{ bed: "fire", level: -26, rate: 0.7 },
		],
		details: [
			{ name: "air-pebble", volume: 0.2, rate: 0.7 },
			{ name: "air-ember", volume: 0.18, rate: 0.8 },
		],
		gap: [4, 11],
	},
};

/** The small sounds of a style, each once, to have them ready. */
export function detailsOfAir(style: StyleId): SoundName[] {
	return [...new Set(AIRS[style].details.map(({ name }) => name))];
}
