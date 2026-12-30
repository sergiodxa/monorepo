/**
 * Where the necks and the heads of Tiamat are in each of her poses, told from the middle of her feet. The rules hit a
 * head where it is and the drawings paint it there, so both of them read it from here.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Facing, Vector } from "../types";

/** How much of her is out of the circle: her heads, her chest and claws too, or all of her. */
export type Emergence = 0 | 1 | 2;

/** What a head does: it waits, draws back before it strikes, strikes, flinches or stays low after it. */
export type HeadPose = "rest" | "signal" | "strike" | "hurt" | "tired";

/** The sides she is drawn from; the left one is the right one turned over. */
export type TiamatView = "down" | "side" | "up";

/** The pixels of the room each measure of her body takes. */
export const SCALE = 1.2;

/** A place told from the middle of her feet, in measures: how far across, and how far up the screen. */
export type Spot = readonly [across: number, up: number];

/** A neck as it waits, and where its head goes. */
export interface Neck {
	/** Where it comes out, its two bends and its head as it waits. */
	base: Spot;
	mid: Spot;
	bend: Spot;
	head: Spot;
	/** The head as it gathers its breath, as it strikes, and the last bend and the head as it stays low. */
	back: Spot;
	far: Spot;
	low: readonly [bend: Spot, head: Spot];
	/** How much the head turns seen from the side, in degrees. */
	turn: number;
}

/** How high her body stands over the floor once she is out whole, in measures. */
export const LIFT = 14;

/** A place on the other side of her. */
function across([x, up]: Spot): Spot {
	return [-x, up];
}

/** A neck on the other side of her. */
function mirrored({ back, base, bend, far, head, low, mid, turn }: Neck): Neck {
	return {
		base: across(base),
		mid: across(mid),
		bend: across(bend),
		head: across(head),
		back: across(back),
		far: across(far),
		low: [across(low[0]), across(low[1])],
		turn,
	};
}

/** The five necks from a pair at each side and the one in the middle. */
function five(outer: Neck, inner: Neck, middle: Neck): Neck[] {
	return [mirrored(outer), mirrored(inner), middle, inner, outer];
}

/** Changes where the heads of some necks strike and stay low. */
function reaching(
	necks: ReadonlyArray<Neck>,
	places: ReadonlyArray<Pick<Neck, "far" | "low">>,
): Neck[] {
	return necks.map((neck, index) => ({ ...neck, ...places[index]! }));
}

/** The places of a pair at each side and the one in the middle. */
function reaches(
	outer: Pick<Neck, "far" | "low">,
	inner: Pick<Neck, "far" | "low">,
	middle: Pick<Neck, "far" | "low">,
): Pick<Neck, "far" | "low">[] {
	let turned = ({ far, low }: Pick<Neck, "far" | "low">) => ({
		far: across(far),
		low: [across(low[0]), across(low[1])] as const,
	});
	return [turned(outer), turned(inner), middle, inner, outer];
}

/** Her heads alone, seen from the front. */
const ALONE = five(
	{
		base: [46, 1],
		mid: [54, 32],
		bend: [68, 62],
		head: [80, 46],
		back: [72, 68],
		far: [84, 20],
		low: [
			[66, 34],
			[82, 8],
		],
		turn: 0,
	},
	{
		base: [24, 7],
		mid: [33, 42],
		bend: [33, 80],
		head: [45, 98],
		back: [38, 110],
		far: [46, 34],
		low: [
			[38, 48],
			[48, 12],
		],
		turn: 0,
	},
	{
		base: [0, -1],
		mid: [9, 36],
		bend: [-7, 76],
		head: [0, 112],
		back: [0, 124],
		far: [0, 30],
		low: [
			[12, 40],
			[4, 10],
		],
		turn: 0,
	},
);

/** Her heads alone, seen from a side. */
const ALONE_SIDE: ReadonlyArray<Neck> = [
	{
		base: [46, 1],
		mid: [49, 20],
		bend: [62, 42],
		head: [82, 34],
		back: [66, 48],
		far: [96, 14],
		low: [
			[62, 22],
			[80, 4],
		],
		turn: 2,
	},
	{
		base: [25, 5],
		mid: [30, 38],
		bend: [50, 68],
		head: [77, 72],
		back: [58, 84],
		far: [98, 34],
		low: [
			[50, 40],
			[72, 14],
		],
		turn: 0,
	},
	{
		base: [2, -1],
		mid: [10, 38],
		bend: [18, 82],
		head: [50, 104],
		back: [32, 116],
		far: [88, 52],
		low: [
			[24, 42],
			[40, 12],
		],
		turn: 0,
	},
	{
		base: [-22, 6],
		mid: [-28, 46],
		bend: [-16, 88],
		head: [8, 122],
		back: [-6, 128],
		far: [64, 72],
		low: [
			[-10, 48],
			[8, 16],
		],
		turn: -2,
	},
	{
		base: [-46, 1],
		mid: [-62, 28],
		bend: [-68, 62],
		head: [-54, 88],
		back: [-64, 98],
		far: [22, 88],
		low: [
			[-62, 32],
			[-52, 8],
		],
		turn: -4,
	},
];

/** Her necks once her chest is out, seen from the front. */
const CHEST = five(
	{
		base: [24, 46],
		mid: [40, 70],
		bend: [64, 82],
		head: [78, 66],
		back: [72, 84],
		far: [88, 20],
		low: [
			[74, 48],
			[88, 8],
		],
		turn: 0,
	},
	{
		base: [13, 48],
		mid: [21, 76],
		bend: [34, 96],
		head: [44, 106],
		back: [40, 118],
		far: [42, 34],
		low: [
			[36, 62],
			[42, 14],
		],
		turn: 0,
	},
	{
		base: [0, 49],
		mid: [5, 76],
		bend: [-4, 98],
		head: [0, 115],
		back: [0, 126],
		far: [0, 28],
		low: [
			[10, 58],
			[2, 12],
		],
		turn: 0,
	},
);

/** Her necks once her chest is out, seen from a side. */
const CHEST_SIDE: ReadonlyArray<Neck> = [
	{
		base: [30, 34],
		mid: [48, 40],
		bend: [64, 52],
		head: [80, 46],
		back: [66, 58],
		far: [98, 18],
		low: [
			[62, 36],
			[84, 6],
		],
		turn: 2,
	},
	{
		base: [26, 42],
		mid: [44, 58],
		bend: [60, 74],
		head: [78, 78],
		back: [64, 78],
		far: [100, 40],
		low: [
			[66, 54],
			[92, 18],
		],
		turn: 0,
	},
	{
		base: [20, 48],
		mid: [32, 72],
		bend: [42, 94],
		head: [64, 104],
		back: [48, 116],
		far: [94, 62],
		low: [
			[54, 70],
			[80, 26],
		],
		turn: 0,
	},
	{
		base: [11, 51],
		mid: [13, 78],
		bend: [8, 104],
		head: [19, 125],
		back: [6, 129],
		far: [78, 84],
		low: [
			[40, 84],
			[68, 34],
		],
		turn: -2,
	},
	{
		base: [0, 52],
		mid: [-10, 74],
		bend: [-32, 88],
		head: [-32, 106],
		back: [-42, 114],
		far: [44, 100],
		low: [
			[-34, 74],
			[-52, 22],
		],
		turn: -4,
	},
];

/** Where the heads go when whoever they strike is behind her, farther up the screen. */
const BEHIND = reaches(
	{
		far: [86, 78],
		low: [
			[62, 72],
			[84, 62],
		],
	},
	{
		far: [46, 112],
		low: [
			[32, 88],
			[46, 82],
		],
	},
	{
		far: [0, 122],
		low: [
			[-4, 92],
			[0, 88],
		],
	},
);

/** Her necks by how much of her is out and the side she is seen from. */
const NECKS: Readonly<
	Record<"alone" | "chest", Readonly<Record<TiamatView, ReadonlyArray<Neck>>>>
> = {
	alone: { down: ALONE, side: ALONE_SIDE, up: reaching(ALONE, BEHIND) },
	chest: { down: CHEST, side: CHEST_SIDE, up: reaching(CHEST, BEHIND) },
};

/** The five necks as they are now, in the order of her heads. */
export function necksOf(phase: Emergence, view: TiamatView): ReadonlyArray<Neck> {
	return NECKS[phase === 0 ? "alone" : "chest"][view];
}

/** Where a head is in a pose, from her feet. Standing on her legs lifts all of it but what strikes the floor. */
export function headSpot(
	{ phase, view }: { phase: Emergence; view: TiamatView },
	index: number,
	pose: HeadPose,
): Spot {
	let { back, far, head, low } = necksOf(phase, view)[index]!;
	let lift = phase === 2 ? LIFT : 0;
	switch (pose) {
		case "signal":
			return [back[0], back[1] + lift];
		case "strike":
			return far;
		case "tired":
			return low[1];
		case "hurt":
			return [head[0] * 0.94, head[1] + 4 + lift];
		case "rest":
			return [head[0], head[1] + lift];
	}
}

/** The side she is seen from as she faces a way. */
export function viewOf(facing: Facing): TiamatView {
	return facing === "up" || facing === "down" ? facing : "side";
}

/** A spot as a place of the room, turned over when she faces left. */
export function placeOf(at: Vector, facing: Facing, [x, up]: Spot): Vector {
	return { x: at.x + (facing === "left" ? -x : x) * SCALE, y: at.y - up * SCALE };
}
