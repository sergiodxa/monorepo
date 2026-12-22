/**
 * Air and noise fields on coarse cells. A source stamps its contribution onto the cells around
 * it and unstamps the same amounts when it changes, so a field stays current without rescanning
 * the map; fields are derived from their sources and rebuilt rather than saved.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Tiles along each side of one field cell: 40 m on a map of 10 m tiles. */
export const AIR_CELL_TILES = 4;

/** Cells from a source that its air contribution reaches; beyond it the kernel is negligible. */
export const AIR_KERNEL_RADIUS = 8;

/**
 * How deep a ground-level plume has grown per metre it has travelled: σz ≈ 0.06 r in neutral air,
 * so near-source air stays concentrated in a shallow layer.
 */
export const PLUME_VERTICAL_SPREAD = 0.06;

/**
 * A ground-level plume averaged over every wind direction: C = Q × PLUME_FACTOR ÷ (u × r²), from
 * C = √(2/π) Q ÷ (2π r u σz) with σz = PLUME_VERTICAL_SPREAD × r.
 */
export const PLUME_FACTOR = Math.sqrt(2 / Math.PI) / (2 * Math.PI * PLUME_VERTICAL_SPREAD);

/**
 * How far the month's prevailing wind leans the plume, from 0 (round) to below 1: a cell straight
 * downwind gets `1 + WIND_SKEW` times the wind-averaged concentration, one upwind `1 − WIND_SKEW`.
 */
export const WIND_SKEW = 0.5;

/** Micrograms in a kilogram, to state emissions in µg. */
const MICROGRAMS_PER_KILOGRAM = 1e9;

/** Seconds in a day, to turn daily emissions into a flux per second. */
const SECONDS_PER_DAY = 86_400;

/** m/s below which air counts as calm: dispersion still mixes it at this speed. */
export const CALM_WIND_SPEED = 1;

/** A cell's centre, and the nearest a receiver stands to a source, as a share of a cell. */
const HALF_CELL = 0.5;

/** Cells from a source that its noise reaches. */
export const NOISE_RADIUS = 12;

/** dB(A) a point source's sound power loses to spherical spreading at 1 m in free field. */
const POINT_SPREADING_LOSS = 11;

/** dB(A) a line source's power per metre loses to cylindrical spreading at 1 m in free field. */
const LINE_SPREADING_LOSS = 8;

/** Decibels per decade of distance for a point source: spherical spreading. */
const POINT_DECIBELS_PER_DECADE = 20;

/** Decibels per decade of distance for a line source: cylindrical spreading. */
const LINE_DECIBELS_PER_DECADE = 10;

/** Decibels per decade of energy, the definition of the decibel. */
const DECIBELS_PER_DECADE = 10;

/** One cell's share of a stamp: its offset from the source cell and the amount it receives. */
export interface FieldTap {
	cellX: number;
	cellY: number;
	amount: number;
}

/** A relative cell and its weight in a kernel. */
export interface KernelWeight {
	dx: number;
	dy: number;
	weight: number;
}

/** A direction and speed the air moves toward, in m/s along x (east) and y (south). */
export interface Wind {
	x: number;
	y: number;
}

/** A point in metres from the map's north-west corner. */
export interface MetrePoint {
	x: number;
	y: number;
}

/** The step a field counts in unless told otherwise: a millionth of its unit. */
export const FIELD_QUANTUM = 1e-6;

/**
 * A grid of cells holding a background value plus every stamped contribution, never below zero.
 * Taps outside the grid are dropped. Each tap is counted in whole steps of `quantum`, so
 * subtracting a stamp removes exactly what adding it put in, in any order, and a field kept up
 * to date stamp by stamp equals one rebuilt from its sources.
 */
export class Field {
	readonly width: number;
	readonly height: number;
	readonly background: number;
	readonly quantum: number;
	#steps: Float64Array;

	/**
	 * @param width Cells across.
	 * @param height Cells down.
	 * @param background What every cell holds before any source stamps it.
	 * @param quantum The smallest amount a tap adds; a smaller tap rounds to whole steps.
	 */
	constructor(width: number, height: number, background = 0, quantum = FIELD_QUANTUM) {
		this.width = width;
		this.height = height;
		this.background = background;
		this.quantum = quantum;
		this.#steps = new Float64Array(width * height);
	}

	/** The cell's value: background plus contributions; the background for a cell off the grid. */
	get(cellX: number, cellY: number): number {
		if (!this.#inBounds(cellX, cellY)) return this.background;
		return Math.max(
			0,
			this.background + (this.#steps[cellY * this.width + cellX] ?? 0) * this.quantum,
		);
	}

	/** Adds the taps with `sign` 1, or removes a previous stamp of the same taps with `sign` −1. */
	stamp(taps: ReadonlyArray<FieldTap>, sign: 1 | -1 = 1) {
		for (let tap of taps) {
			if (!this.#inBounds(tap.cellX, tap.cellY)) continue;
			let index = tap.cellY * this.width + tap.cellX;
			this.#steps[index] = (this.#steps[index] ?? 0) + sign * Math.round(tap.amount / this.quantum);
		}
	}

	/** Whether the cell lies on the grid. */
	#inBounds(cellX: number, cellY: number): boolean {
		return cellX >= 0 && cellY >= 0 && cellX < this.width && cellY < this.height;
	}
}

/**
 * The concentration a ground-level source puts in each cell within `radius`, per µg/s emitted
 * and per m/s of wind: `PLUME_FACTOR ÷ r²`, leaning downwind by `wind`. A cell nearer than half a
 * cell counts at half a cell, so the source's own cell stays finite.
 */
export function airKernel(
	cellMetres: number,
	wind: Wind = { x: 0, y: 0 },
	radius = AIR_KERNEL_RADIUS,
): KernelWeight[] {
	let speed = Math.hypot(wind.x, wind.y);
	let weights: KernelWeight[] = [];
	for (let dy = -radius; dy <= radius; dy++) {
		for (let dx = -radius; dx <= radius; dx++) {
			let cells = Math.hypot(dx, dy);
			if (cells > radius) continue;
			let alignment =
				cells === 0 || speed === 0 ? 0 : (dx * wind.x + dy * wind.y) / (cells * speed);
			let distance = Math.max(cells * cellMetres, cellMetres * HALF_CELL);
			let weight = (PLUME_FACTOR * (1 + WIND_SKEW * alignment)) / distance ** 2;
			weights.push({ dx, dy, weight });
		}
	}
	return weights;
}

/**
 * The concentration a source adds to each cell, in µg/m³: its emission in µg/s through the
 * kernel, diluted by the wind.
 *
 * @param emission kg a day.
 * @param windSpeed m/s, the month's mean; calm air is floored at `CALM_WIND_SPEED`.
 */
export function airTaps(
	cellX: number,
	cellY: number,
	emission: number,
	kernel: ReadonlyArray<KernelWeight>,
	windSpeed: number,
): FieldTap[] {
	let rate = (emission * MICROGRAMS_PER_KILOGRAM) / SECONDS_PER_DAY;
	let scale = rate / Math.max(windSpeed, CALM_WIND_SPEED);
	return kernel.map((entry) => ({
		cellX: cellX + entry.dx,
		cellY: cellY + entry.dy,
		amount: entry.weight * scale,
	}));
}

/** Sound energy, relative to the reference, of a level in dB. */
export function soundEnergy(decibels: number): number {
	return 10 ** (decibels / DECIBELS_PER_DECADE);
}

/** The level in dB of a sound energy; silence answers −Infinity. */
export function decibels(energy: number): number {
	return energy > 0 ? DECIBELS_PER_DECADE * Math.log10(energy) : -Infinity;
}

/** The level in dB(A) at `distance` metres from a point source of `soundPower` dB(A). */
export function pointSourceLevel(soundPower: number, distance: number): number {
	return soundPower - POINT_DECIBELS_PER_DECADE * Math.log10(distance) - POINT_SPREADING_LOSS;
}

/** The level in dB(A) at `distance` metres from an endless line source of `soundPower` per metre. */
export function lineSourceLevel(soundPowerPerMetre: number, distance: number): number {
	return soundPowerPerMetre - LINE_DECIBELS_PER_DECADE * Math.log10(distance) - LINE_SPREADING_LOSS;
}

/**
 * The sound energy a point source adds to each cell within `radius`, measured from cell centre
 * to cell centre and never nearer than half a cell, so the source's own cell stays finite.
 */
export function noisePointTaps(
	cellX: number,
	cellY: number,
	soundPower: number,
	cellMetres: number,
	radius = NOISE_RADIUS,
): FieldTap[] {
	let taps: FieldTap[] = [];
	for (let dy = -radius; dy <= radius; dy++) {
		for (let dx = -radius; dx <= radius; dx++) {
			let cells = Math.hypot(dx, dy);
			if (cells > radius) continue;
			let distance = Math.max(cells * cellMetres, cellMetres * HALF_CELL);
			taps.push({
				cellX: cellX + dx,
				cellY: cellY + dy,
				amount: soundEnergy(pointSourceLevel(soundPower, distance)),
			});
		}
	}
	return taps;
}

/**
 * The sound energy one straight stretch of a line source (a road tile's length of carriageway)
 * adds at `receiver`: the endless line's energy at the perpendicular distance, scaled by the
 * share of a half-turn the stretch subtends. Stretches laid end to end along a line add up to the
 * endless line's level.
 */
export function lineSegmentEnergy(
	soundPowerPerMetre: number,
	receiver: MetrePoint,
	from: MetrePoint,
	to: MetrePoint,
	minimumDistance: number,
): number {
	let ax = from.x - receiver.x;
	let ay = from.y - receiver.y;
	let bx = to.x - receiver.x;
	let by = to.y - receiver.y;
	let length = Math.hypot(to.x - from.x, to.y - from.y);
	if (length === 0) return 0;
	let perpendicular = Math.abs(ax * by - ay * bx) / length;
	let distance = Math.max(perpendicular, minimumDistance);
	let angle = Math.abs(Math.atan2(ax * by - ay * bx, ax * bx + ay * by));
	return soundEnergy(lineSourceLevel(soundPowerPerMetre, distance)) * (angle / Math.PI);
}

/**
 * The sound energy a stretch of road adds to each cell within `radius` cells of its midpoint,
 * read at each cell's centre and never nearer than half a cell.
 */
export function noiseLineTaps(
	from: MetrePoint,
	to: MetrePoint,
	soundPowerPerMetre: number,
	cellMetres: number,
	radius = NOISE_RADIUS,
): FieldTap[] {
	let centreX = Math.floor(((from.x + to.x) * HALF_CELL) / cellMetres);
	let centreY = Math.floor(((from.y + to.y) * HALF_CELL) / cellMetres);
	let taps: FieldTap[] = [];
	for (let dy = -radius; dy <= radius; dy++) {
		for (let dx = -radius; dx <= radius; dx++) {
			if (Math.hypot(dx, dy) > radius) continue;
			let cellX = centreX + dx;
			let cellY = centreY + dy;
			let receiver = {
				x: (cellX + HALF_CELL) * cellMetres,
				y: (cellY + HALF_CELL) * cellMetres,
			};
			let amount = lineSegmentEnergy(
				soundPowerPerMetre,
				receiver,
				from,
				to,
				cellMetres * HALF_CELL,
			);
			taps.push({ cellX, cellY, amount });
		}
	}
	return taps;
}
