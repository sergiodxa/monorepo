/**
 * Soil: a catalog of classes, each a set of physical properties that foundations, drainage,
 * on-site sanitation and crops read, and the rules that lay soil over generated ground from its
 * height and its water. The soil layer stores one class code per tile, with loess as its fill.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Random } from "@sdxc/random";

import type { Point } from "./geometry";

/** Soil class codes stored in the soil layer; codes never change once saves hold them. */
export const SOIL = { loess: 0, alluvial: 1, hydromorphic: 2, sand: 3, madeGround: 4 } as const;

/** One soil class code. */
export type SoilCode = (typeof SOIL)[keyof typeof SOIL];

/** What a soil class does for the rules that read it. */
export interface SoilClass {
	code: SoilCode;
	id: string;
	name: string;
	/** Share of rain on open ground that soaks in rather than running off. */
	infiltration: number;
	/** Load the ground bears without piling, kPa. */
	bearingCapacity: number;
	/** Extra cost of piled foundations per m² of footprint where a building outweighs it. */
	foundationCost: number;
	/** Wastewater a cesspit or septic field absorbs, m³ a day per m² of footprint. */
	onSiteSanitation: number;
	/** Rain-fed grain yield in a normal year, tonnes per hectare. */
	cropYield: number;
	/** Water a crop can draw from the ground between rains, mm. */
	waterHolding: number;
}

/**
 * The soil classes of a coastal pampa city. Illustrative magnitudes: loess drains and bears
 * well, river silts and wet clays bear little and drain badly, beach sand drains fast, and graded
 * fill bears little until it settles.
 */
export const SOIL_CLASSES: Readonly<Record<SoilCode, SoilClass>> = {
	[SOIL.loess]: {
		code: SOIL.loess,
		id: "loess",
		name: "Pampa loess",
		infiltration: 0.12,
		bearingCapacity: 150,
		foundationCost: 0,
		onSiteSanitation: 0.02,
		cropYield: 7,
		waterHolding: 150,
	},
	[SOIL.alluvial]: {
		code: SOIL.alluvial,
		id: "alluvial",
		name: "River silt",
		infiltration: 0.08,
		bearingCapacity: 60,
		foundationCost: 180,
		onSiteSanitation: 0.01,
		cropYield: 6,
		waterHolding: 180,
	},
	[SOIL.hydromorphic]: {
		code: SOIL.hydromorphic,
		id: "hydromorphic",
		name: "Wet clay",
		infiltration: 0.03,
		bearingCapacity: 40,
		foundationCost: 260,
		onSiteSanitation: 0.002,
		cropYield: 2,
		waterHolding: 200,
	},
	[SOIL.sand]: {
		code: SOIL.sand,
		id: "sand",
		name: "Beach sand",
		infiltration: 0.3,
		bearingCapacity: 100,
		foundationCost: 60,
		onSiteSanitation: 0.05,
		cropYield: 1,
		waterHolding: 40,
	},
	[SOIL.madeGround]: {
		code: SOIL.madeGround,
		id: "made-ground",
		name: "Made ground",
		infiltration: 0.1,
		bearingCapacity: 50,
		foundationCost: 220,
		onSiteSanitation: 0.01,
		cropYield: 0,
		waterHolding: 60,
	},
};

/** Land at or below this height, metres, is lowland: the coastal strip and the river valley. */
export const LOWLAND_TOP = 8;

/** Lowland at or below this height that touches water is wet enough for clay to form, metres. */
export const WETLAND_TOP = 4;

/** Chance that lowland one tile further from the water is wet clay too, so wetlands are patchy. */
export const WETLAND_SPREAD = 0.4;

/** The ground generation reads to lay soil, tile by tile. */
export interface SoilGround {
	width: number;
	height: number;
	/** Height in metres above sea level. */
	elevation(point: Point): number;
	isWater(point: Point): boolean;
	isSand(point: Point): boolean;
}

/** The class of `code`, or loess for a code no class has. */
export function soilClass(code: number): SoilClass {
	return SOIL_CLASSES[code as SoilCode] ?? SOIL_CLASSES[SOIL.loess];
}

/**
 * Lays soil over generated ground, row by row, calling `set` for every tile that is not loess.
 * Sand stays sand; water beds are river silt; lowland is silt, with wet clay beside low water and
 * in patches a tile further out; the plateau is loess. Draws one value per lowland tile beside
 * the wet band, so the stream's use depends only on the ground.
 */
export function generateSoil(
	ground: SoilGround,
	random: Random,
	set: (point: Point, code: SoilCode) => void,
) {
	for (let y = 0; y < ground.height; y++) {
		for (let x = 0; x < ground.width; x++) {
			let point = { x, y };
			let code = soilAt(ground, point, random);
			if (code !== SOIL.loess) set(point, code);
		}
	}
}

/** The soil one tile gets from its ground, drawing for the patchy edge of a wetland. */
function soilAt(ground: SoilGround, point: Point, random: Random): SoilCode {
	if (ground.isSand(point)) return SOIL.sand;
	if (ground.isWater(point)) return SOIL.alluvial;
	let elevation = ground.elevation(point);
	if (elevation > LOWLAND_TOP) return SOIL.loess;
	if (elevation <= WETLAND_TOP && waterWithin(ground, point, 1)) return SOIL.hydromorphic;
	if (elevation <= WETLAND_TOP && waterWithin(ground, point, 2)) {
		return random.bool(WETLAND_SPREAD) ? SOIL.hydromorphic : SOIL.alluvial;
	}
	return SOIL.alluvial;
}

/** Whether a water tile lies within `distance` steps along rows and columns of the point. */
function waterWithin(ground: SoilGround, point: Point, distance: number): boolean {
	for (let dy = -distance; dy <= distance; dy++) {
		for (let dx = -distance; dx <= distance; dx++) {
			if (Math.abs(dx) + Math.abs(dy) > distance || (dx === 0 && dy === 0)) continue;
			let near = { x: point.x + dx, y: point.y + dy };
			if (near.x < 0 || near.y < 0 || near.x >= ground.width || near.y >= ground.height) continue;
			if (ground.isWater(near)) return true;
		}
	}
	return false;
}

/** How many times its bearing capacity a soil carries on piles. */
export const PILE_FACTOR = 4;

/**
 * The heaviest load, in kPa, the ground under a footprint carries even on piles: the weakest
 * soil's bearing capacity times the pile factor. Infinity for an empty list.
 */
export function carryingLimit(codes: ReadonlyArray<number>): number {
	let weakest = Infinity;
	for (let code of codes) weakest = Math.min(weakest, soilClass(code).bearingCapacity);
	return weakest * PILE_FACTOR;
}

/**
 * The extra foundation cost of a footprint: where the building's load exceeds the weakest soil
 * under it, its area pays that soil's piling cost per m². Zero on ground that bears the load.
 */
export function foundationSurcharge(
	load: number,
	codes: ReadonlyArray<number>,
	area: number,
): number {
	let weakest: SoilClass | undefined;
	for (let code of codes) {
		let soil = soilClass(code);
		if (weakest === undefined || soil.bearingCapacity < weakest.bearingCapacity) weakest = soil;
	}
	if (weakest === undefined || load <= weakest.bearingCapacity) return 0;
	return weakest.foundationCost * area;
}
