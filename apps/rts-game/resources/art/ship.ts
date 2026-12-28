/**
 * The pieces ships are made of: a hull with its edge and foam, masts with sails, oars, a crew, and the
 * gear on deck. A ship sails toward +x and the water is at 0.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Figure, Point, Solid } from "./look";

import { figureAt, grown, lift } from "./figure";

const SPAR = { color: "#7a5632", material: "wood" } as const;
const ROPE = "#4f4130";

/** The measures of a hull, in tiles. */
export interface Hull {
	long: number;
	/** Half of its width at its widest. */
	half: number;
	/** From the water to its edge, at the middle, the stern and the bow. */
	high: [middle: number, stern: number, bow: number];
	/** How wide its stern is beside the middle; a sharp one is near 0. */
	stern?: number;
	color: string;
	/** How far below its edge the floor is. */
	deck?: number;
	/** The band under its edge. */
	band?: string;
}

/** The height of the edge at a place from -1 at the stern to 1 at the bow. */
function edgeAt({ high: [middle, stern, bow] }: Hull, part: number): number {
	return middle + (part < 0 ? stern - middle : bow - middle) * Math.abs(part) ** 2.4;
}

/** Half of its width there. */
function halfAt({ half, stern = 0.08 }: Hull, part: number): number {
	if (part < 0) return half * (1 - (1 - stern) * (-part) ** 3);
	return half * Math.max(0.03, 1 - part ** 2.3);
}

/** The body of a ship: planks, a dark edge, a band of the side, and the foam it leaves on the water. */
export function hull(shape: Hull): Solid[] {
	let { band = "team", color, deck = 0.12, long } = shape;
	let parts = Array.from({ length: 15 }, (_, index) => index / 7 - 1);
	let ribs = (low: (edge: number) => number, high: (edge: number) => number, wide = 1, out = 0) =>
		parts.map((part): [number, number, number, number] => {
			let edge = edgeAt(shape, part);
			let at = (part * long) / 2 + (part > 0 ? part ** 6 * 0.03 : 0);
			return [at * wide, halfAt(shape, part) + out, low(edge), high(edge)];
		});
	let from: Point = [0, 0, 0];
	let zero = () => 0;
	return [
		{ hull: from, ribs: ribs(zero, (edge) => edge), deck, color, material: "planks" },
		{
			hull: from,
			ribs: ribs(
				(edge) => edge - 0.035,
				(edge) => edge + 0.012,
				1.008,
				0.012,
			),
			flare: 1,
			color: "#4a3220",
			material: "wood",
		},
		{
			hull: from,
			ribs: ribs(
				(edge) => edge - 0.115,
				(edge) => edge - 0.045,
				1.004,
				0.006,
			),
			flare: 0.985,
			color: band,
			material: "wool",
		},
		{
			hull: from,
			ribs: ribs(zero, () => 0.008, 1.05, 0.012),
			flare: 1,
			deck: 0,
			color: "#c3dbe2",
		},
	];
}

/** A mast with its ropes to both sides of the hull and a pennant of the side at its top. */
export function mast(x: number, z: number, tall: number, reach: number): Solid[] {
	let top = z + tall;
	return [
		{ limb: [x, 0, z, x, 0, top, 0.034], end: 0.02, ...SPAR },
		...[1, -1].flatMap((side) =>
			[-0.12, 0.02].map((back): Solid => ({
				limb: [x, 0, top - 0.12, x - 0.06 + back, side * reach, z + 0.1, 0.006],
				color: ROPE,
			})),
		),
		{ ball: [x, 0, top + 0.02, 0.028], color: "#e0b545", material: "gold" },
		{
			sail: [
				[x - 0.02, 0, top - 0.09],
				[x - 0.3, 0.05, top - 0.07],
				[x - 0.3, 0.05, top - 0.05],
				[x - 0.02, 0, top],
			],
			belly: 0.03,
			color: "team",
			material: "wool",
		},
	];
}

/** What a sail is made of. */
type Cloth = Pick<Solid, "color" | "material">;

/** A square sail before its mast, on a yard, with the wind behind it. */
export function squareSail(
	x: number,
	z: number,
	[wide, tall]: [number, number],
	cloth: Cloth,
): Solid[] {
	let [low, high] = [wide / 2, wide / 2.15];
	return [
		{ limb: [x + 0.04, -wide / 1.9, z + tall, x + 0.04, wide / 1.9, z + tall, 0.022], ...SPAR },
		{
			sail: [
				[x + 0.07, -low, z],
				[x + 0.07, low, z],
				[x + 0.05, high, z + tall],
				[x + 0.05, -high, z + tall],
			],
			belly: 0.17,
			...cloth,
		},
		...[1, -1].map((side): Solid => ({
			limb: [x + 0.07, side * low, z, x - 0.24, side * low * 0.7, z - 0.18, 0.005],
			color: ROPE,
		})),
	];
}

/** A sail of three corners along the ship, hanging from a long slanted yard. */
export function slantedSail(
	x: number,
	z: number,
	[long, tall]: [number, number],
	cloth: Cloth,
): Solid[] {
	let [front, back]: [Point, Point] = [
		[x + long * 0.55, 0.03, z + tall * 0.06],
		[x - long * 0.42, 0.03, z + tall],
	];
	return [
		{ limb: [...front, ...back, 0.022], end: 0.014, ...SPAR },
		{
			sail: [front, [x - long * 0.5, 0.12, z], [x - long * 0.5, 0.12, z], back],
			belly: 0.12,
			...cloth,
		},
	];
}

/** Oars on both sides, their blades in the water. */
export function oars(from: number, to: number, count: number, half: number, z: number): Solid[] {
	return Array.from({ length: count }, (_, index) => {
		let x = from + ((to - from) * index) / Math.max(1, count - 1);
		return [1, -1].flatMap((side): Solid[] => [
			{ limb: [x, side * half * 0.8, z, x - 0.09, side * (half + 0.32), 0.03, 0.012], ...SPAR },
			{
				limb: [x - 0.075, side * (half + 0.26), 0.08, x - 0.095, side * (half + 0.34), 0.02, 0.026],
				color: "#9a7446",
				material: "wood",
			},
		]);
	}).flat();
}

/** Round shields hung along the edge, one of the side and one pale. */
export function shields(from: number, to: number, count: number, half: number, z: number): Solid[] {
	return Array.from({ length: count }, (_, index) => {
		let x = from + ((to - from) * index) / (count - 1);
		return [1, -1].flatMap((side): Solid[] => [
			{
				ball: [x, side * (half + 0.02), z, 0.085],
				stretch: [1, 0.28, 1],
				color: index % 2 === 0 ? "team" : "#e4d8b8",
				material: "wool",
			},
			{ ball: [x, side * (half + 0.045), z, 0.028], color: "#c9ced4", material: "metal" },
		]);
	}).flat();
}

/** A crew is a little smaller than who walks ashore, or a ship would look like a toy. */
const CREW_SIZE = 0.74;

/** Someone on deck, turned as many degrees from the bow. */
export function crew(figure: Figure, [x, y, z]: Point, turn = 0, isActing = false): Solid[] {
	let pose = { action: isActing ? "act" : "idle", at: 0.3 } as const;
	let body = grown(figureAt(figure, pose), CREW_SIZE);
	return lift(turned(body, (turn * Math.PI) / 180), [x, y, z]);
}

/** Turns what a figure is made of around an upright line. What is not round keeps its sides. */
function turned(solids: Solid[], angle: number): Solid[] {
	if (angle === 0) return solids;
	let [cos, sin] = [Math.cos(angle), Math.sin(angle)];
	let spin = (x: number, y: number): [number, number] => [x * cos - y * sin, x * sin + y * cos];
	return solids.map((solid): Solid => {
		if ("limb" in solid) {
			let [x1, y1, z1, x2, y2, z2, radius] = solid.limb;
			return { ...solid, limb: [...spin(x1, y1), z1, ...spin(x2, y2), z2, radius] };
		}
		if ("ball" in solid) {
			let [x, y, ...rest] = solid.ball;
			return { ...solid, ball: [...spin(x, y), ...rest] };
		}
		if ("box" in solid) {
			let [x, y, ...rest] = solid.box;
			return { ...solid, box: [...spin(x, y), ...rest], turn: (angle * 180) / Math.PI };
		}
		if ("tube" in solid) {
			let [x, y, ...rest] = solid.tube;
			return { ...solid, tube: [...spin(x, y), ...rest] };
		}
		if ("dome" in solid) {
			let [x, y, ...rest] = solid.dome;
			return { ...solid, dome: [...spin(x, y), ...rest] };
		}
		return solid;
	});
}

/** A house on deck with a railed roof, as wide as the ship there. */
export function castle(
	x: number,
	z: number,
	[long, wide, tall]: [number, number, number],
): Solid[] {
	let planks = { color: "#80592f", material: "planks" } as const;
	let rail = { color: "#5a3d25", material: "wood" } as const;
	return [
		{ box: [x, 0, z, long, wide, tall], ...planks },
		{ box: [x, 0, z + tall, long + 0.06, wide + 0.06, 0.03], ...rail },
		...[1, -1].flatMap((side): Solid[] => [
			{ box: [x, side * (wide / 2 + 0.01), z + tall + 0.03, long + 0.06, 0.025, 0.1], ...planks },
			{
				box: [x, side * (wide / 2 + 0.02), z + tall + 0.07, long + 0.07, 0.025, 0.05],
				color: "team",
				material: "wool",
			},
			{
				box: [x + side * (long / 2 + 0.01), 0, z + tall + 0.03, 0.025, wide + 0.06, 0.1],
				...planks,
			},
			{
				box: [x + side * (long / 2 + 0.02), 0, z + tall + 0.07, 0.025, wide + 0.07, 0.05],
				color: "team",
				material: "wool",
			},
		]),
	];
}

/** A cannon that points along x, on a low carriage. */
export function cannon(x: number, y: number, z: number, size = 1): Solid[] {
	let bronze = { color: "#8a6a35", material: "metal" } as const;
	let wood = { color: "#6a4a2c", material: "wood" } as const;
	return [
		{ box: [x - 0.08 * size, y, z, 0.34 * size, 0.16 * size, 0.08 * size], ...wood },
		{
			limb: [x - 0.18 * size, y, z + 0.13 * size, x + 0.28 * size, y, z + 0.17 * size, 0.07 * size],
			end: 0.05 * size,
			...bronze,
		},
		{
			limb: [
				x + 0.26 * size,
				y,
				z + 0.168 * size,
				x + 0.3 * size,
				y,
				z + 0.171 * size,
				0.064 * size,
			],
			...bronze,
		},
		{ ball: [x - 0.27 * size, y, z + 0.125 * size, 0.03 * size], ...bronze },
		{ ball: [x + 0.345 * size, y, z + 0.175 * size, 0.034 * size], color: "#1d1712" },
	];
}

/** A flame over a pan of embers. */
export function fire(x: number, y: number, z: number, size = 1): Solid[] {
	return [
		{
			tube: [x, y, z, 0.06 * size, 0.07 * size],
			end: 0.1 * size,
			color: "#4b4640",
			material: "metal",
		},
		{ ball: [x, y, z + 0.1 * size, 0.085 * size], color: "#ff8a2a", material: "glow" },
		{
			limb: [x, y, z + 0.13 * size, x - 0.04 * size, y, z + 0.32 * size, 0.06 * size],
			end: 0.008,
			color: "#ffb13d",
			material: "glow",
		},
		{
			limb: [
				x + 0.03 * size,
				y + 0.02,
				z + 0.1 * size,
				x + 0.02 * size,
				y + 0.03,
				z + 0.24 * size,
				0.04 * size,
			],
			end: 0.006,
			color: "#ffe08a",
			material: "glow",
		},
	];
}
