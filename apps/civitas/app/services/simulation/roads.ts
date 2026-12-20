/**
 * Road designs and the geometry of a road segment: how long it is, how fast and how much it
 * carries, and how its deck sits against the ground, as an embankment, viaduct, bridge, cutting
 * or tunnel. A road may leave the ground wherever the player pays for a structure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, success } from "@sdxc/result";

import { toCentavos } from "./money";

/** How a stretch of road meets the ground beneath it. */
export type RoadStructure = "at-grade" | "embankment" | "viaduct" | "bridge" | "cutting" | "tunnel";

/** A road standard: what it carries, how fast, how steep it may climb and what it costs. */
export interface RoadDesign {
	/** Stable once saves reference it. */
	id: string;
	name: string;
	lanesPerDirection: number;
	/** Free-flow speed in km/h. */
	speedKmh: number;
	/** Passenger-car units an hour one lane carries at capacity. */
	capacityPerLane: number;
	/** The steepest rise over run a deck may take, as a fraction (0.05 is 5%). */
	maxGrade: number;
	/** Construction at grade, in currency units per metre; structures multiply it. */
	costPerMeter: number;
}

/**
 * The designs a road may be built to. Capacities follow common planning values per lane
 * (about 800 pcu/h on a signalised street, 1,900 on a motorway); every figure is illustrative
 * and is scenario data once scenarios carry designs.
 */
export const ROAD_DESIGNS: Readonly<Record<string, RoadDesign>> = {
	"street-2": {
		id: "street-2",
		name: "Street",
		lanesPerDirection: 1,
		speedKmh: 40,
		capacityPerLane: 800,
		maxGrade: 0.12,
		costPerMeter: 22,
	},
	"avenue-4": {
		id: "avenue-4",
		name: "Avenue",
		lanesPerDirection: 2,
		speedKmh: 50,
		capacityPerLane: 900,
		maxGrade: 0.08,
		costPerMeter: 48,
	},
	"arterial-6": {
		id: "arterial-6",
		name: "Arterial",
		lanesPerDirection: 3,
		speedKmh: 60,
		capacityPerLane: 1_000,
		maxGrade: 0.07,
		costPerMeter: 75,
	},
	"motorway-6": {
		id: "motorway-6",
		name: "Motorway",
		lanesPerDirection: 3,
		speedKmh: 100,
		capacityPerLane: 1_900,
		maxGrade: 0.05,
		costPerMeter: 140,
	},
	"motorway-8": {
		id: "motorway-8",
		name: "Wide motorway",
		lanesPerDirection: 4,
		speedKmh: 100,
		capacityPerLane: 1_900,
		maxGrade: 0.05,
		costPerMeter: 180,
	},
};

/** A deck within this many metres of the ground follows it, absorbing the 2 m elevation steps. */
export const AT_GRADE_TOLERANCE = 1;

/** The highest a deck stands on fill before a viaduct is cheaper and frees the ground, in metres. */
export const EMBANKMENT_MAX_HEIGHT = 6;

/** Headroom a vehicle needs beneath a deck, in metres. */
export const ROAD_CLEARANCE = 5;

/** Headroom a vessel needs beneath a bridge over navigable water, in metres. */
export const NAVIGATION_CLEARANCE = 10;

/** Ground a bored tunnel needs above its roof, in metres. */
export const TUNNEL_MIN_COVER = 6;

/** Width of one traffic lane, in metres, which sets how much earth a road moves. */
export const LANE_WIDTH = 3.5;

/** Shoulders and verges on both sides together, in metres. */
export const SHOULDER_WIDTH = 3;

/**
 * Construction per metre of each structure as a multiple of the design's at-grade price: a
 * viaduct or bridge needs piers and a deck, a tunnel boring and lining. Earthworks for fill and
 * cut are priced on top.
 */
export const STRUCTURE_COST_FACTOR: Readonly<Record<RoadStructure, number>> = {
	"at-grade": 1,
	embankment: 1.2,
	viaduct: 6,
	bridge: 8,
	cutting: 1.4,
	tunnel: 15,
};

/** Each metre a deck stands above the ground, or a tunnel runs below it, adds this share. */
export const DEPTH_COST_SHARE = 0.04;

/** What lies on one tile of a road's path, which decides the structures the deck may take there. */
export interface PathTile {
	/** Ground elevation in metres, or the water surface on water. */
	ground: number;
	water?: "water" | "navigable";
	/** Another road passes this tile at grade. */
	road?: boolean;
	/** A building stands on this tile. */
	building?: boolean;
}

/** What a refused deck ran into. */
export type DeckRefusalCode =
	| "exceeds-grade"
	| "insufficient-clearance"
	| "structure-over-building"
	| "occupied"
	| "unbuildable-terrain";

/** Why a deck cannot take the path asked of it, with the figure the rule measured and allows. */
export class DeckRefusal extends Error {
	readonly code: DeckRefusalCode;
	/** Index of the tile along the path that decides it. */
	readonly tile: number;
	readonly measured: number;
	readonly allowed: number;

	constructor(code: DeckRefusalCode, tile: number, measured: number, allowed: number) {
		super(`${code} at tile ${tile}: measured ${measured}, allowed ${allowed}`);
		this.name = "DeckRefusal";
		this.code = code;
		this.tile = tile;
		this.measured = measured;
		this.allowed = allowed;
	}
}

/** A deck laid along a path: its height and structure at each tile, its length and its cost. */
export interface DeckProfile {
	decks: number[];
	structures: RoadStructure[];
	lengthMeters: number;
	/** Construction plus earthworks, in centavos. */
	cost: number;
}

/** What a deck profile needs besides its path. */
export interface DeckInput {
	design: RoadDesign;
	path: ReadonlyArray<PathTile>;
	/** Deck elevation at the first and last tile, in metres. */
	start: number;
	end: number;
	tileSizeMeters: number;
	/** Currency units per m³ of earth cut or filled. */
	earthworksPrice: number;
}

/**
 * Lays a straight deck from `start` to `end` along a path and classifies each tile by the deck's
 * height over the ground. The path is refused at its first tile where the grade, a clearance or
 * an occupant forbids the structure the deck needs there.
 */
export function deckProfile(input: DeckInput): Result<DeckProfile, DeckRefusal> {
	let { design, path, start, end, tileSizeMeters } = input;
	let run = Math.max(0, path.length - 1) * tileSizeMeters;
	let rise = end - start;
	if (run > 0 && Math.abs(rise) / run > design.maxGrade) {
		return failure(
			new DeckRefusal(
				"exceeds-grade",
				rise > 0 ? path.length - 1 : 0,
				Math.abs(rise) / run,
				design.maxGrade,
			),
		);
	}
	let decks: number[] = [];
	let structures: RoadStructure[] = [];
	let units = 0;
	let width = design.lanesPerDirection * 2 * LANE_WIDTH + SHOULDER_WIDTH;
	for (let [index, tile] of path.entries()) {
		let deck = path.length === 1 ? start : start + (rise * index) / (path.length - 1);
		let structure = classifyTile(deck, tile);
		let refusal = checkTile(deck, tile, structure, index);
		if (refusal !== null) return failure(refusal);
		decks.push(deck);
		structures.push(structure);
		let share = index === 0 || index === path.length - 1 ? 0.5 : 1;
		let metres = path.length === 1 ? tileSizeMeters : tileSizeMeters * share;
		let depth = Math.abs(deck - tile.ground);
		units += metres * design.costPerMeter * STRUCTURE_COST_FACTOR[structure];
		if (structure === "viaduct" || structure === "bridge" || structure === "tunnel") {
			units +=
				metres * design.costPerMeter * STRUCTURE_COST_FACTOR[structure] * DEPTH_COST_SHARE * depth;
		}
		if (structure === "embankment" || structure === "cutting") {
			units += metres * width * depth * input.earthworksPrice;
		}
	}
	return success({
		decks,
		structures,
		lengthMeters: Math.hypot(run, rise),
		cost: toCentavos(units),
	});
}

/**
 * The structure a deck needs over one tile: water takes a bridge, a deck high above the ground
 * a viaduct, a deck deep below it a tunnel, and anything near the ground follows it.
 */
export function classifyTile(deck: number, tile: PathTile): RoadStructure {
	let height = deck - tile.ground;
	if (tile.water !== undefined) return height > AT_GRADE_TOLERANCE ? "bridge" : "at-grade";
	if (height > EMBANKMENT_MAX_HEIGHT) return "viaduct";
	if (height > AT_GRADE_TOLERANCE) return "embankment";
	if (height >= -AT_GRADE_TOLERANCE) return "at-grade";
	if (-height >= TUNNEL_MIN_COVER + ROAD_CLEARANCE) return "tunnel";
	return "cutting";
}

/** The refusal one tile raises against the structure it would carry, or null when it may. */
function checkTile(
	deck: number,
	tile: PathTile,
	structure: RoadStructure,
	index: number,
): DeckRefusal | null {
	let height = deck - tile.ground;
	if (tile.water !== undefined) {
		if (structure !== "bridge") {
			return new DeckRefusal("unbuildable-terrain", index, height, AT_GRADE_TOLERANCE);
		}
		let clearance = tile.water === "navigable" ? NAVIGATION_CLEARANCE : ROAD_CLEARANCE;
		if (height < clearance) {
			return new DeckRefusal("insufficient-clearance", index, height, clearance);
		}
		return null;
	}
	if (structure === "tunnel") return null;
	if (tile.building === true) {
		return structure === "viaduct"
			? new DeckRefusal("structure-over-building", index, height, 0)
			: new DeckRefusal("occupied", index, height, 0);
	}
	if (tile.road === true && (structure !== "viaduct" || height < ROAD_CLEARANCE)) {
		return new DeckRefusal("insufficient-clearance", index, height, ROAD_CLEARANCE);
	}
	return null;
}

/** Minutes to cross a segment at free flow, slowed by `speedFactor` when worn (1 when new). */
export function freeFlowMinutes(design: RoadDesign, lengthMeters: number, speedFactor = 1): number {
	let metresPerMinute = (design.speedKmh * 1_000 * speedFactor) / 60;
	return metresPerMinute > 0 ? lengthMeters / metresPerMinute : Infinity;
}

/** Passenger-car units an hour one direction carries, scaled by `capacityFactor` when worn. */
export function directionCapacity(design: RoadDesign, capacityFactor = 1): number {
	return design.lanesPerDirection * design.capacityPerLane * capacityFactor;
}
