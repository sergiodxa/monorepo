/**
 * What every creature shares: the poses it is drawn in and how long each frame lasts, its size and
 * where its feet are, and the colors that tell a common one from a stronger or a rare one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art";

import type { SlimeSpecies } from "~/app/services/game/styles/slimes/species";
import type { WeaponKind } from "~/app/services/game/types";

import type { FoeCoat } from "../foe";
import type { View } from "../hero";
import type { Palette } from "../sprite";

import type { Coats, Figure, Point, Rest } from "./figure";

import { dress, lay, marginOf, only } from "./figure";

/** What every creature can be drawn doing. */
export type CommonPose = "idle" | "walk" | "signal" | "attack" | "stagger" | "tired" | "fall";

/** What only those who fight as adventurers do: roll, drink, cover themselves and give up. */
export type RarePose = "roll" | "drink" | "guard" | "yield";

/**
 * What only some of those who guard stairs do, between the frames every creature has: gather a blow and give it all its
 * strength, swing it and put their weight on it, come back from it, and run while they charge.
 */
export type HeavyPose = "gather" | "swing" | "recover" | "rush";

/** What a creature can be drawn doing. */
export type CreaturePose = CommonPose | RarePose | HeavyPose;

/** The poses of one who strikes standing, for a list of what a creature has besides the common ones. */
export const HEAVY = ["gather", "swing", "recover"] as const satisfies ReadonlyArray<HeavyPose>;

/** How a pose plays: its frames, how many show each second, and whether it starts over. */
export interface PoseTiming {
	frames: number;
	/** Frames a second. A walk can also go by the distance covered: one frame every seven units. */
	rate: number;
	loops: boolean;
}

/** The poses in the order they are drawn, with their timing. The last frame of one that ends stays. */
export const POSES = {
	idle: { frames: 2, rate: 2, loops: true },
	walk: { frames: 4, rate: 8, loops: true },
	signal: { frames: 2, rate: 6, loops: false },
	attack: { frames: 2, rate: 10, loops: false },
	stagger: { frames: 1, rate: 1, loops: false },
	tired: { frames: 2, rate: 3, loops: true },
	fall: { frames: 2, rate: 7, loops: false },
	roll: { frames: 4, rate: 15, loops: true },
	drink: { frames: 2, rate: 3, loops: false },
	guard: { frames: 1, rate: 1, loops: false },
	yield: { frames: 2, rate: 1, loops: true },
	gather: { frames: 2, rate: 6, loops: false },
	swing: { frames: 2, rate: 20, loops: false },
	recover: { frames: 2, rate: 8, loops: false },
	rush: { frames: 4, rate: 12, loops: true },
} as const satisfies Record<CreaturePose, PoseTiming>;

/** The sides a creature is drawn from. The side one faces right. */
export const VIEWS = ["down", "side", "up"] as const satisfies ReadonlyArray<View>;

/** One moment of a creature, as numbers its drawing places its joints by. */
export interface Moment {
	view: View;
	pose: CreaturePose;
	frame: number;
	/** How far the legs are apart: 1 with one forward, -1 with the other, 0 together. */
	step: number;
	/** How far the body sinks, in pixels. */
	sink: number;
	/** How far an attack is: below zero while it gathers, below -1 with all its strength, 1 when it lands. */
	thrust: number;
	/** How far back to rest it is after a blow, from 0 to 1. */
	eased: number;
	/** Whether it has just been hurt, which closes its eyes. */
	isHurt: boolean;
	/** Whether it is out of breath, which leaves it open. */
	isTired: boolean;
	/** Which phase of the fight a boss is in, from 0. */
	phase: number;
	/** Whether its shield, its bark or its plates are gone. */
	isBare: boolean;
	/** The weapon of someone who can have several, or their bare hands. */
	weapon: WeaponKind | "fists";
	/** The slime a slime king is made of. */
	variant: SlimeSpecies;
}

/** What makes the same creature look another way for a whole fight. */
export type Condition = Partial<Pick<Moment, "phase" | "isBare" | "variant" | "weapon">>;

/**
 * The numbers of each frame of each pose. The ones between two others name the pose they belong to, so a drawing
 * that changes with the signal or the blow does it in all of them.
 */
const MOMENTS: Readonly<Record<CreaturePose, ReadonlyArray<Partial<Moment>>>> = {
	idle: [{}, { sink: 1 }],
	walk: [{}, { step: 1, sink: 1 }, {}, { step: -1, sink: 1 }],
	signal: [
		{ thrust: -0.6, sink: 1 },
		{ thrust: -1, sink: 1 },
	],
	attack: [{ thrust: 0.6 }, { thrust: 1 }],
	stagger: [{ isHurt: true, thrust: -0.3 }],
	tired: [
		{ isTired: true, sink: 2 },
		{ isTired: true, sink: 3 },
	],
	fall: [
		{ isHurt: true, sink: 2 },
		{ isHurt: true, sink: 1 },
	],
	roll: [{ sink: 2 }, { sink: 2 }, { sink: 2 }, { sink: 2 }],
	drink: [{}, { sink: 1 }],
	guard: [{ sink: 1 }],
	yield: [
		{ isTired: true, sink: 3 },
		{ isTired: true, sink: 4 },
	],
	gather: [
		{ pose: "signal", thrust: -0.3 },
		{ pose: "signal", thrust: -1.2, sink: 2 },
	],
	swing: [
		{ pose: "attack", thrust: 0.3 },
		{ pose: "attack", thrust: 1, sink: 2 },
	],
	recover: [
		{ thrust: 0.6, eased: 0.35, sink: 2 },
		{ thrust: 0.25, eased: 0.75, sink: 1 },
	],
	rush: [
		{ pose: "attack", thrust: 1, step: 2 },
		{ pose: "attack", thrust: 0.92, sink: 2 },
		{ pose: "attack", thrust: 1, step: -2 },
		{ pose: "attack", thrust: 0.92, sink: 2 },
	],
};

/** The numbers of a frame of a pose. */
export function momentOf(
	pose: CreaturePose,
	frame: number,
	view: View,
	condition: Condition = {},
): Moment {
	let base: Moment = {
		view,
		pose,
		frame,
		phase: 0,
		isBare: false,
		weapon: "long-sword",
		variant: "slime",
		step: 0,
		sink: 0,
		thrust: 0,
		eased: 0,
		isHurt: false,
		isTired: false,
	};
	return { ...base, ...MOMENTS[pose][frame], ...condition };
}

/** What a creature without a pose of its own does instead. */
const NEAREST: Readonly<Record<RarePose | HeavyPose, CommonPose>> = {
	roll: "walk",
	drink: "idle",
	guard: "idle",
	yield: "tired",
	gather: "signal",
	swing: "attack",
	recover: "idle",
	rush: "attack",
};

/** Whether a pose is one of the few that only some have. */
function isRare(pose: CreaturePose): pose is RarePose | HeavyPose {
	return pose in NEAREST;
}

/** The pose a creature is drawn in for one it is asked for, which it may lack. */
export function poseFor(
	{ extras = [] }: Pick<CreatureDrawing, "extras">,
	pose: CreaturePose,
): CreaturePose {
	return isRare(pose) && !extras.includes(pose) ? NEAREST[pose] : pose;
}

/** Every pose a creature has, in the order they are drawn. */
export function posesOf(creature: Pick<CreatureDrawing, "extras">): CreaturePose[] {
	return (Object.keys(POSES) as CreaturePose[]).filter((pose) => poseFor(creature, pose) === pose);
}

/** How a creature is drawn, in pixels of its drawing, one for each unit of the game, inside its margin. */
export interface CreatureDrawing {
	width: number;
	height: number;
	/** The place of its feet. */
	feet: Point;
	/** How wide its shadow is, as a share of a person's. */
	shadow: number;
	/** How high over the floor it is drawn, for one that flies; its shadow stays at its feet. */
	lift?: number;
	/** How it ends on the floor, or null for one whose drawing already covers its end. */
	rest: Rest | null;
	/** The poses it has besides the ones every creature does. */
	extras?: ReadonlyArray<RarePose | HeavyPose>;
	draw: (moment: Moment) => Figure;
	palettes: Readonly<Record<FoeCoat, Palette>>;
	/** Its colors in a condition, for one that changes them with it. */
	paletteFor?: (condition: Condition, coat: FoeCoat) => Palette;
}

/** The colors of a creature in a condition. */
export function paletteOf(
	{ paletteFor, palettes }: Pick<CreatureDrawing, "paletteFor" | "palettes">,
	condition: Condition,
	coat: FoeCoat,
): Palette {
	return paletteFor?.(condition, coat) ?? palettes[coat];
}

/** The size of every picture of a creature, in units of the game. */
export function sizeOfCreature(
	{ height, width }: CreatureDrawing,
	isGiant = false,
): { width: number; height: number } {
	let margin = marginOf(isGiant);
	return { width: width + margin * 2, height: height + margin * 2 };
}

/** The point of a creature's pictures that goes on its place in the room, in units of the game. */
export function feetOf({ feet }: CreatureDrawing, isGiant = false): Point {
	let margin = marginOf(isGiant);
	return [feet[0] + margin, feet[1] + margin];
}

/** Draws one frame of a creature, with its own head or a giant one. */
export function drawMoment(creature: CreatureDrawing, moment: Moment, isGiant = false): string[] {
	let grid = creature.draw(moment).grid(isGiant);
	let isDown = moment.pose === "fall" && moment.frame === 1;
	if (!isDown || creature.rest === null) return grid;
	return lay(grid, creature.rest, feetOf(creature, isGiant));
}

/** Draws one frame of a creature as a bitmap that can wear any of its coats, with its feet as the anchor. */
export function drawBitmap(
	creature: CreatureDrawing,
	moment: Moment,
	palettes: Coats,
	isGiant = false,
): Bitmap {
	return dress(drawMoment(creature, moment, isGiant), palettes, feetOf(creature, isGiant));
}

/** One frame of a creature in one of its coats, without the anchor of its feet, ready to lay on a picture. */
export function drawCreature(creature: CreatureDrawing, moment: Moment, coat: FoeCoat): Bitmap {
	return dress(drawMoment(creature, moment), only(paletteOf(creature, moment, coat)), [0, 0]);
}

/** The outline every creature shares. */
const OUTLINE = "#1d1626";

/** A main color from light to shade, and a second one. */
type Ramp = readonly [light: string, middle: string, dark: string];

/** The main and second colors of the coats that read alike in every species. */
const COATS: Readonly<
	Record<Exclude<FoeCoat, "common">, { main: Ramp; second: Ramp; eye: string }>
> = {
	strong: {
		main: ["#a3b4dc", "#66769f", "#3b4468"],
		second: ["#e08078", "#a83848", "#5e2038"],
		eye: "#ff4b4b",
	},
	rare: {
		main: ["#dcfff0", "#84dcc8", "#3c98a4"],
		second: ["#ffe9a0", "#e8a848", "#9a5c38"],
		eye: "#ff6be0",
	},
	"rare-strong": {
		main: ["#f6dcff", "#bc88e4", "#7448ac"],
		second: ["#fff0a8", "#e8b040", "#985830"],
		eye: "#ffe26b",
	},
};

/**
 * The palettes of a species from its common colors. `a`, `b` and `c` are its main color from light to
 * shade, `d`, `e` and `f` its second one, `x` its eyes and `w` white; any other key stays in every coat.
 */
export function coatsOf(
	common: Palette,
	changes: Partial<Record<FoeCoat, Palette>> = {},
): Readonly<Record<FoeCoat, Palette>> {
	let base: Palette = { o: OUTLINE, w: "#ffffff", x: "#ffcf5a", ...common };
	let coat = (name: Exclude<FoeCoat, "common">): Palette => {
		let { eye, main, second } = COATS[name];
		return {
			...base,
			a: main[0],
			b: main[1],
			c: main[2],
			d: second[0],
			e: second[1],
			f: second[2],
			x: eye,
			...changes[name],
		};
	};
	return {
		common: base,
		strong: coat("strong"),
		rare: coat("rare"),
		"rare-strong": coat("rare-strong"),
	};
}

/**
 * The palettes of a species whose color says what it is, such as a dragon. A strong or a rare one keeps every color of
 * its own, and only its eyes tell it apart.
 */
export function ownCoatsOf(common: Palette): Readonly<Record<FoeCoat, Palette>> {
	let eyed = (name: Exclude<FoeCoat, "common">): Palette => ({ ...common, x: COATS[name].eye });
	return coatsOf(common, {
		strong: eyed("strong"),
		rare: eyed("rare"),
		"rare-strong": eyed("rare-strong"),
	});
}
