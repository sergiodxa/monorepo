/**
 * The pieces medieval drawings are put together from: walls, roofs, windows, barrels, trees and what
 * lies around a yard. Each answers solids in tiles, so a look stays plain data in its pack.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Solid } from "./look";

/** Colors every building of the medieval game shares, so a town reads as one place. */
export const BEAM = "#5a3d25";
/** The plaster between beams. */
export const LIMEWASH = "#dccaa2";
/** Cut stone. */
export const ASHLAR = "#a19478";
/** Paler stone, for bases, sills and ledges. */
export const DRESSED = "#b3a588";
/** Stone of what is built to be attacked. */
export const FORT = "#8d8a82";
/** Roofs of clay. */
export const RED_TILE = "#8c5032";
/** Roofs of split wood. */
export const SHINGLE = "#6f5238";
/** Straw on a roof. */
export const STRAW = "#b3924f";

/** Bark between two points, thinner at the second. */
export function trunk(limb: Extract<Solid, { limb: unknown }>["limb"], end: number): Solid[] {
	return [{ limb, end, color: "#5c4631", material: "wood" }];
}

/** A round mass of leaves. */
export function crown(ball: [number, number, number, number], color: string): Solid[] {
	return [{ ball, leaf: 0.036, color, material: "leaves" }];
}

/** Four wheels. */
export function wheels(x: number, y: number, radius: number): Solid[] {
	return [
		[x, y],
		[x, -y],
		[-x, y],
		[-x, -y],
	].map(([wheelX, wheelY]) => ({
		wheel: [wheelX!, wheelY!, radius, radius],
		spokes: 8,
		color: "#6a4c30",
		material: "wood",
	}));
}

const GOODS = { apple: "#a8322c", cabbage: "#7f9a45", bread: "#c08a45" } as const;

/** The side of a wall the camera sees: the one that looks along x or the one that looks along y. */
export type Side = "x" | "y";

/** A flat piece on a wall: how far along it, how high, and its size. */
export function onWall(
	side: Side,
	[wall, along, z]: [number, number, number],
	[width, height, thick]: [number, number, number],
	paint: Pick<Solid, "color" | "material">,
): Solid {
	return side === "x"
		? { box: [wall, along, z, thick, width, height], ...paint }
		: { box: [along, wall, z, width, thick, height], ...paint };
}

/** A window of small panes in a wooden frame. */
export function windowOn(
	side: Side,
	wall: number,
	along: number,
	z: number,
	wide = 0.2,
	tall = 0.28,
) {
	let wood = { color: BEAM, material: "wood" } as const;
	return [
		onWall(side, [wall, along, z], [wide, tall, 0.03], { color: "#3d5566", material: "glass" }),
		onWall(side, [wall, along, z - 0.04], [wide + 0.12, 0.045, 0.11], wood),
		onWall(side, [wall, along, z + tall], [wide + 0.08, 0.04, 0.07], wood),
		onWall(side, [wall, along - wide / 2 - 0.02, z], [0.035, tall, 0.06], wood),
		onWall(side, [wall, along + wide / 2 + 0.02, z], [0.035, tall, 0.06], wood),
	];
}

/** The beams of a half-timbered wall, with a brace in every other field. */
export function timbers(
	side: Side,
	wall: number,
	from: number,
	to: number,
	z: number,
	tall: number,
) {
	let wood = { color: BEAM, material: "wood" } as const;
	let long = to - from;
	let count = Math.max(1, Math.round(long / 0.42));
	let solids: Solid[] = [
		onWall(side, [wall, (from + to) / 2, z], [long, 0.07, 0.06], wood),
		onWall(side, [wall, (from + to) / 2, z + tall - 0.07], [long, 0.07, 0.06], wood),
	];
	for (let index = 0; index <= count; index++) {
		let along = from + (long * index) / count;
		solids.push(onWall(side, [wall, along, z], [0.06, tall, 0.06], wood));
		if (index === count || index % 2 === 1) continue;
		let next = from + (long * (index + 1)) / count;
		let ends =
			side === "x"
				? ([wall, along, z + 0.05, wall, next, z + tall - 0.08] as const)
				: ([along, wall, z + 0.05, next, wall, z + tall - 0.08] as const);
		solids.push({ limb: [...ends, 0.026], ...wood });
	}
	return solids;
}

/** A post with braces under what it holds. */
export function post(x: number, y: number, z: number, tall: number): Solid[] {
	let wood = { color: "#74512f", material: "wood" } as const;
	return [
		{ box: [x, y, z, 0.08, 0.08, tall], ...wood },
		{ box: [x, y, z, 0.13, 0.13, 0.09], color: ASHLAR, material: "rock" },
		{ limb: [x, y, z + tall - 0.24, x + 0.2, y, z + tall - 0.02, 0.022], ...wood },
		{ limb: [x, y, z + tall - 0.24, x - 0.2, y, z + tall - 0.02, 0.022], ...wood },
	];
}

/** A barrel with its hoops. */
export function barrel(x: number, y: number, z: number, size = 1): Solid[] {
	let radius = 0.1 * size;
	let half = 0.13 * size;
	let wood = { color: "#8a6239", material: "planks" } as const;
	let hoop = { color: "#4b4640", material: "metal" } as const;
	return [
		{ tube: [x, y, z, radius * 0.82, half], end: radius, ...wood },
		{ tube: [x, y, z + half, radius, half], end: radius * 0.82, ...wood },
		{ tube: [x, y, z + half * 0.45, radius * 0.96, 0.025], ...hoop },
		{ tube: [x, y, z + half * 1.4, radius * 0.96, 0.025], ...hoop },
	];
}

/** A full sack. */
export function sack(x: number, y: number, z: number): Solid[] {
	let cloth = { color: "#b79a68", material: "cloth" } as const;
	return [
		{ ball: [x, y, z + 0.09, 0.1], stretch: [1, 0.85, 1.05], ...cloth },
		{ ball: [x, y, z + 0.2, 0.035], ...cloth },
	];
}

/** A flag of the side that hangs in folds from a tall pole. */
export function banner(x: number, y: number, z: number, tall = 0.9): Solid[] {
	let cloth = { color: "team", material: "cloth" } as const;
	return [
		{ limb: [x, y, z, x, y, z + tall, 0.02], color: "#6a4a2c", material: "wood" },
		{ ball: [x, y, z + tall + 0.03, 0.035], color: "#e0b545", material: "gold" },
		{ box: [x + 0.1, y - 0.1, z + tall - 0.34, 0.28, 0.025, 0.28], turn: -38, ...cloth },
		{ box: [x + 0.27, y - 0.27, z + tall - 0.32, 0.22, 0.025, 0.22], turn: -60, ...cloth },
	];
}

/** A long cloth of the side on a wall, under its rod. */
export function hanging(side: Side, wall: number, along: number, z: number, tall: number): Solid[] {
	return [
		onWall(side, [wall, along, z], [0.24, tall, 0.025], { color: "team", material: "cloth" }),
		onWall(side, [wall, along, z + tall * 0.42], [0.1, 0.1, 0.04], { color: "#e6c763" }),
		onWall(side, [wall, along, z + tall], [0.32, 0.03, 0.05], { color: BEAM, material: "wood" }),
	];
}

/** A market stall: a table with goods under a striped cloth on four poles. */
export function stall(x: number, y: number): Solid[] {
	let pole = { color: "#74512f", material: "wood" } as const;
	let solids: Solid[] = [
		{ box: [x, y, 0.04, 0.7, 0.3, 0.24], color: "#80592f", material: "planks" },
		{ box: [x, y, 0.28, 0.76, 0.36, 0.03], color: "#94693a", material: "wood" },
		{ roof: [x, y, 0.74, 0.92, 0.66, 0.2], along: "x", color: "team", material: "stripes" },
	];
	for (let [dx, dy] of [
		[-0.4, -0.26],
		[0.4, -0.26],
		[-0.4, 0.26],
		[0.4, 0.26],
	] as const) {
		solids.push({ limb: [x + dx, y + dy, 0, x + dx, y + dy, 0.78, 0.02], ...pole });
	}
	let kinds = Object.values(GOODS);
	for (let index = 0; index < 15; index++) {
		let place: [number, number] = [x - 0.3 + (index % 5) * 0.15, y - 0.08 + (index % 3) * 0.09];
		solids.push({ ball: [...place, 0.34, 0.045], color: kinds[Math.floor((index % 5) / 2)]! });
	}
	return solids;
}

/** A cart of hay resting on its shafts. */
export function cart(x: number, y: number): Solid[] {
	let wood = { color: "#7d5a35", material: "wood" } as const;
	let straw = { color: "#c2a04f", material: "thatch" } as const;
	return [
		{ box: [x, y, 0.17, 0.62, 0.36, 0.04], ...wood },
		{ box: [x, y + 0.18, 0.2, 0.62, 0.025, 0.1], ...wood },
		{ box: [x + 0.31, y, 0.2, 0.025, 0.36, 0.1], ...wood },
		{ ball: [x - 0.08, y, 0.27, 0.2], stretch: [1.15, 0.8, 0.85], ...straw },
		{ ball: [x + 0.12, y, 0.26, 0.17], stretch: [1.05, 0.9, 0.85], ...straw },
		{ wheel: [x + 0.03, y + 0.23, 0.17, 0.17], spokes: 8, ...wood },
		{ wheel: [x + 0.03, y - 0.23, 0.17, 0.17], spokes: 8, ...wood },
		{ limb: [x - 0.3, y + 0.13, 0.19, x - 0.78, y + 0.13, 0.03, 0.018], ...wood },
		{ limb: [x - 0.3, y - 0.13, 0.19, x - 0.78, y - 0.13, 0.03, 0.018], ...wood },
	];
}

/** A round well with its little roof. */
export function well(x: number, y: number): Solid[] {
	let wood = { color: "#74512f", material: "wood" } as const;
	return [
		{ tube: [x, y, 0, 0.23, 0.2], color: ASHLAR, material: "stone" },
		{ tube: [x, y, 0.2, 0.17, 0.004], color: "#1f2a30" },
		{ limb: [x - 0.2, y, 0.1, x - 0.2, y, 0.62, 0.025], ...wood },
		{ limb: [x + 0.2, y, 0.1, x + 0.2, y, 0.62, 0.025], ...wood },
		{ limb: [x - 0.2, y, 0.48, x + 0.2, y, 0.48, 0.03], ...wood },
		{ roof: [x, y, 0.6, 0.64, 0.5, 0.22], along: "x", color: "#7a5a3a", material: "shingles" },
	];
}

/** The color of the side in a thin beam around the two walls the camera sees. */
export function teamBand(x: number, y: number, z: number, [wide, deep]: [number, number]): Solid[] {
	return [
		onWall("y", [y + deep / 2 + 0.02, x, z], [wide + 0.08, 0.07, 0.05], {
			color: "team",
			material: "wool",
		}),
		onWall("x", [x + wide / 2 + 0.02, y, z], [deep + 0.08, 0.07, 0.05], {
			color: "team",
			material: "wool",
		}),
	];
}

/** A house on a stone base, with beams and plaster above it, from its middle. */
export function framed(
	x: number,
	y: number,
	[wide, deep]: [number, number],
	[low, tall]: [number, number],
): Solid[] {
	let [front, end] = [y + deep / 2, x + wide / 2];
	return [
		{ box: [x, y, 0, wide + 0.08, deep + 0.08, 0.1], color: DRESSED, material: "stone" },
		{ box: [x, y, 0, wide, deep, low], color: ASHLAR, material: "stone" },
		{ box: [x, y, low, wide + 0.04, deep + 0.04, tall], color: LIMEWASH, material: "plaster" },
		...timbers("y", front + 0.02, x - wide / 2, end, low, tall),
		...timbers("x", end + 0.02, y - deep / 2, front, low, tall),
	];
}

/** A plank door in its frame. */
export function doorOn(side: Side, wall: number, along: number, wide = 0.3, tall = 0.46): Solid[] {
	return [
		onWall(side, [wall, along, 0], [wide + 0.1, tall + 0.05, 0.05], {
			color: BEAM,
			material: "wood",
		}),
		onWall(side, [wall + 0.02, along, 0], [wide, tall, 0.05], {
			color: "#6d4726",
			material: "planks",
		}),
		onWall(side, [wall + 0.03, along + wide * 0.32, tall * 0.5], [0.03, 0.03, 0.06], {
			color: "#2f2a26",
		}),
	];
}

/** A dark way in, with a stone or wooden edge. */
export function openingOn(
	side: Side,
	wall: number,
	along: number,
	z: number,
	[wide, tall]: [number, number],
	edge: string,
): Solid[] {
	return [
		onWall(side, [wall, along, z], [wide + 0.12, tall + 0.06, 0.05], {
			color: edge,
			material: "stone",
		}),
		onWall(side, [wall + 0.02, along, z], [wide, tall, 0.05], { color: "#1d1712" }),
	];
}

/** A chimney with its ledge. */
export function chimney(x: number, y: number, z: number, top: number): Solid[] {
	return [
		{ box: [x, y, z, 0.2, 0.2, top - z], color: "#97806a", material: "stone" },
		{ box: [x, y, top, 0.27, 0.27, 0.06], color: DRESSED, material: "stone" },
		{ box: [x, y, top + 0.06, 0.13, 0.13, 0.02], color: "#1d1712" },
	];
}

/** Logs in a heap along x, the bark dark and the cut ends pale. */
export function logs(x: number, y: number, long: number, rows = 3, thick = 0.085): Solid[] {
	let solids: Solid[] = [];
	for (let row = 0; row < rows; row++) {
		for (let index = 0; index < rows - row; index++) {
			let across = y + (index - (rows - row - 1) / 2) * thick * 2.05;
			let z = thick + row * thick * 1.75;
			let shift = ((row * 3 + index * 5) % 4) * 0.03 - 0.045;
			let [from, to] = [x - long / 2 + shift, x + long / 2 + shift];
			solids.push({
				limb: [from, across, z, to, across, z, thick],
				color: (row + index) % 2 === 0 ? "#6b4d30" : "#775636",
				material: "wood",
			});
		}
	}
	return solids;
}

/** Broken rocks, the first of a heap being the largest. */
export function rocks(places: Array<[number, number, number, number]>, color: string): Solid[] {
	return places.map((ball): Solid => ({
		ball,
		stretch: [1, 1, 0.95],
		isJagged: true,
		color,
		material: "rock",
	}));
}

/** A low mass of leaves with its darker foot. */
export function bush(x: number, y: number, size: number, color = "#55702a"): Solid[] {
	return [
		{
			ball: [x, y, size * 0.75, size],
			stretch: [1.1, 1.1, 0.85],
			leaf: 0.032,
			color,
			material: "leaves",
		},
		{
			ball: [x + size * 0.6, y + size * 0.35, size * 0.5, size * 0.62],
			leaf: 0.032,
			color,
			material: "leaves",
		},
	];
}

/** A fence of posts and two rails between two points. */
export function fence([x1, y1]: [number, number], [x2, y2]: [number, number]): Solid[] {
	let wood = { color: "#77552f", material: "wood" } as const;
	let count = Math.max(1, Math.round(Math.hypot(x2 - x1, y2 - y1) / 0.38));
	let solids: Solid[] = [
		{ limb: [x1, y1, 0.14, x2, y2, 0.14, 0.018], ...wood },
		{ limb: [x1, y1, 0.27, x2, y2, 0.27, 0.018], ...wood },
	];
	for (let index = 0; index <= count; index++) {
		let [x, y] = [x1 + ((x2 - x1) * index) / count, y1 + ((y2 - y1) * index) / count];
		solids.push({ limb: [x, y, 0, x, y, 0.36, 0.028], ...wood });
	}
	return solids;
}

/** Merlons along the edge of a square roof. */
export function merlons(x: number, y: number, z: number, [wide, deep]: [number, number]): Solid[] {
	let solids: Solid[] = [];
	let stone = { color: ASHLAR, material: "stone" } as const;
	let size = 0.15;
	for (let [long, isWide] of [
		[wide, true],
		[deep, false],
	] as const) {
		let count = Math.max(2, Math.round(long / 0.32));
		for (let index = 0; index < count; index++) {
			let along = -long / 2 + size / 2 + ((long - size) * index) / (count - 1);
			for (let edge of [-1, 1]) {
				let across = (edge * ((isWide ? deep : wide) - 0.1)) / 2;
				let place = isWide
					? ([x + along, y + across] as const)
					: ([x + across, y + along] as const);
				solids.push({
					box: [...place, z, isWide ? size : 0.1, isWide ? 0.1 : size, 0.15],
					...stone,
				});
			}
		}
	}
	return solids;
}

/** A square tower of defence, with a ledge in the color of the side under its merlons. */
export function squareTower(x: number, y: number, side: number, tall: number): Solid[] {
	let wide = side + 0.16;
	return [
		{ box: [x, y, 0, side + 0.14, side + 0.14, 0.18], color: ASHLAR, material: "stone" },
		{ box: [x, y, 0.18, side, side, tall - 0.18], color: FORT, material: "stone" },
		...teamBand(x, y, tall - 0.12, [side, side]),
		{ box: [x, y, tall, wide, wide, 0.12], color: ASHLAR, material: "stone" },
		{
			box: [x, y, tall + 0.12, wide - 0.2, wide - 0.2, 0.02],
			color: "#77684f",
			material: "planks",
		},
		...merlons(x, y, tall + 0.12, [wide, wide]),
	];
}

/** A round tower under a pointed roof. */
export function roundTower(x: number, y: number, radius: number, tall: number): Solid[] {
	let solids: Solid[] = [
		{ tube: [x, y, 0, radius * 1.16, 0.3], end: radius, color: ASHLAR, material: "stone" },
		{ tube: [x, y, 0.2, radius, tall - 0.2], color: FORT, material: "stone" },
		{ tube: [x, y, tall - 0.16, radius * 1.02, 0.09], color: "team", material: "wool" },
		{
			tube: [x, y, tall - 0.06, radius * 1.02, 0.08],
			end: radius * 1.2,
			color: ASHLAR,
			material: "stone",
		},
		{ tube: [x, y, tall + 0.02, radius * 1.2, 0.2], color: ASHLAR, material: "stone" },
		{
			cone: [x, y, tall + 0.2, radius * 1.36, radius * 2.7],
			color: "#5d6068",
			material: "shingles",
		},
		{ ball: [x, y, tall + 0.2 + radius * 2.7, 0.035], color: "#e0b545", material: "gold" },
	];
	for (let [turn, z] of [
		[20, 0.7],
		[70, 1.15],
	] as const) {
		let angle = (turn * Math.PI) / 180;
		solids.push({
			box: [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius, z, 0.05, 0.06, 0.24],
			turn,
			color: "#1d1712",
		});
	}
	return solids;
}

/** A round straw target on its legs, facing the camera from the left. */
export function target(x: number, y: number): Solid[] {
	let wood = { color: "#74512f", material: "wood" } as const;
	return [
		{ limb: [x - 0.2, y - 0.02, 0, x - 0.08, y - 0.04, 0.72, 0.022], ...wood },
		{ limb: [x + 0.2, y - 0.02, 0, x + 0.08, y - 0.04, 0.72, 0.022], ...wood },
		{ limb: [x, y - 0.3, 0, x, y - 0.05, 0.66, 0.022], ...wood },
		{ wheel: [x, y, 0.44, 0.27], color: "#c8a65c", material: "thatch" },
		{ wheel: [x, y + 0.02, 0.44, 0.21], color: "#efe8d6", material: "cloth" },
		{ wheel: [x, y + 0.03, 0.44, 0.145], color: "team", material: "cloth" },
		{ wheel: [x, y + 0.04, 0.44, 0.07], color: "#e6c763", material: "cloth" },
		{ limb: [x + 0.03, y + 0.05, 0.45, x + 0.08, y + 0.26, 0.52, 0.01], color: "#efe6d2" },
	];
}

/** A post dressed as a soldier, to hit in training. */
export function dummy(x: number, y: number): Solid[] {
	let straw = { color: "#c2a04f", material: "thatch" } as const;
	return [
		{ limb: [x, y, 0, x, y, 0.62, 0.028], color: "#74512f", material: "wood" },
		{
			limb: [x - 0.17, y + 0.02, 0.48, x + 0.17, y + 0.02, 0.48, 0.022],
			color: "#74512f",
			material: "wood",
		},
		{ ball: [x, y, 0.4, 0.1], stretch: [1, 0.85, 1.3], ...straw },
		{ ball: [x, y, 0.62, 0.07], ...straw },
		{ dome: [x, y, 0.63, 0.078], color: "#9aa1a8", material: "metal" },
	];
}

/** Hay in a rounded heap. */
export function haystack(x: number, y: number, size: number): Solid[] {
	return [
		{ dome: [x, y, 0, size], stretch: [1, 1, 1.25], color: "#c2a04f", material: "thatch" },
		{ limb: [x, y, size, x, y, size * 1.6, 0.015], color: "#74512f", material: "wood" },
	];
}
