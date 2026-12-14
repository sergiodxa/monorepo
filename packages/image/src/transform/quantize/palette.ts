/**
 * Chooses a palette for a histogram: median cut splits the box with the largest squared error
 * at its mean along its widest axis until there are enough boxes, then k-means passes move each
 * entry to the weighted mean of the colors nearest it, which median cut alone leaves off-center.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { isFailure, success } from "@sdxc/result";

import type { ImageError } from "../../image.js";
import type { Slicer } from "../../slicer.js";

import { Nearest } from "./nearest.js";

/** Histogram points a k-means pass handles between checks of the slicer. */
const POINTS_PER_CHECK = 1 << 12;

/** A pass that improves the total error by less than this fraction ends the refinement. */
const CONVERGED = 1e-3;

/** The histogram's buckets: four coordinates and a pixel count each. */
export interface Points {
	lab: Float32Array;
	weights: Float64Array;
}

/** A range of the point order median cut treats as one color, with its statistics. */
interface Box {
	start: number;
	end: number;
	mean: Float64Array;
	/** The weighted squared distance of the box's points from its mean. */
	error: number;
	/** The coordinate along which the points spread most. */
	axis: number;
}

/** A chosen palette and how well it fits. */
export interface Chosen {
	/** Four coordinates per entry. */
	palette: Float32Array;
	/** The mean squared distance from a pixel to its nearest entry. */
	error: number;
}

/**
 * A palette of at most `count` entries for `points`, refined by up to `passes` k-means passes.
 * Yields through `slicer` and fails only when it aborts.
 */
export async function choosePalette(
	points: Points,
	count: number,
	passes: number,
	slicer: Slicer,
): Promise<Result<Chosen, ImageError>> {
	let size = points.weights.length;
	let order = Uint32Array.from({ length: size }, (_, index) => index);
	let boxes = [measure(points, order, 0, size)];
	while (boxes.length < count) {
		let widest = worstBox(boxes);
		if (widest < 0) break;
		let box = boxes[widest] as Box;
		let halves = split(points, order, box);
		if (!halves) {
			box.error = 0;
			continue;
		}
		boxes.splice(widest, 1, ...halves);
		if (slicer.due(box.end - box.start)) {
			let resumed = await slicer.yield();
			if (isFailure(resumed)) return resumed;
		}
	}
	let palette = new Float32Array(boxes.length * 4);
	let assigned = new Uint16Array(size);
	for (let [entry, box] of boxes.entries()) {
		palette.set(box.mean, entry * 4);
		for (let index = box.start; index < box.end; index++) assigned[order[index] as number] = entry;
	}
	return await refine(points, palette, boxes.length, assigned, passes, slicer);
}

/** The index of the box whose split removes the most error, or -1 when none can split. */
function worstBox(boxes: Box[]): number {
	let worst = -1;
	let error = 0;
	for (let [index, box] of boxes.entries()) {
		if (box.end - box.start > 1 && box.error > error) {
			error = box.error;
			worst = index;
		}
	}
	return worst;
}

/** The mean, error and widest axis of the points `order[start..end)`. */
function measure(points: Points, order: Uint32Array, start: number, end: number): Box {
	let { lab, weights } = points;
	let sums = new Float64Array(4);
	let squares = new Float64Array(4);
	let total = 0;
	for (let index = start; index < end; index++) {
		let point = order[index] as number;
		let weight = weights[point] as number;
		total += weight;
		for (let axis = 0; axis < 4; axis++) {
			let value = lab[point * 4 + axis] as number;
			sums[axis] = (sums[axis] as number) + value * weight;
			squares[axis] = (squares[axis] as number) + value * value * weight;
		}
	}
	let mean = new Float64Array(4);
	let error = 0;
	let axis = 0;
	let spread = -1;
	for (let channel = 0; channel < 4; channel++) {
		mean[channel] = (sums[channel] as number) / total;
		let variance = Math.max(
			0,
			(squares[channel] as number) - (sums[channel] as number) * (mean[channel] as number),
		);
		error += variance;
		if (variance > spread) {
			spread = variance;
			axis = channel;
		}
	}
	return { start, end, mean, error, axis };
}

/**
 * Partitions `box` at its mean along its widest axis; `undefined` when every point falls on one
 * side, which rounding can cause in a box of nearly equal points.
 */
function split(points: Points, order: Uint32Array, box: Box): [Box, Box] | undefined {
	let { lab } = points;
	let threshold = box.mean[box.axis] as number;
	let low = box.start;
	let high = box.end - 1;
	while (low <= high) {
		if ((lab[(order[low] as number) * 4 + box.axis] as number) < threshold) low++;
		else {
			let swap = order[low] as number;
			order[low] = order[high] as number;
			order[high] = swap;
			high--;
		}
	}
	if (low === box.start || low === box.end) return undefined;
	return [measure(points, order, box.start, low), measure(points, order, low, box.end)];
}

/**
 * Moves every entry of `palette` to the weighted mean of the points nearest it, up to `passes`
 * times or until a pass barely lowers the total error; an entry no point is nearest stays put.
 * A last assignment measures the error of the palette returned.
 */
async function refine(
	points: Points,
	palette: Float32Array,
	count: number,
	assigned: Uint16Array,
	passes: number,
	slicer: Slicer,
): Promise<Result<Chosen, ImageError>> {
	let { lab, weights } = points;
	let previous = Infinity;
	let total = weights.reduce((sum, weight) => sum + weight, 0);
	for (let pass = 0; ; pass++) {
		let nearest = new Nearest(palette, count);
		let sums = new Float64Array(count * 4);
		let totals = new Float64Array(count);
		let error = 0;
		for (let point = 0; point < weights.length; point++) {
			let at = point * 4;
			let v0 = lab[at] as number;
			let v1 = lab[at + 1] as number;
			let v2 = lab[at + 2] as number;
			let v3 = lab[at + 3] as number;
			let entry = nearest.find(lab, at, assigned[point] as number);
			assigned[point] = entry;
			let weight = weights[point] as number;
			let to = entry * 4;
			let d0 = v0 - (palette[to] as number);
			let d1 = v1 - (palette[to + 1] as number);
			let d2 = v2 - (palette[to + 2] as number);
			let d3 = v3 - (palette[to + 3] as number);
			error += weight * (d0 * d0 + d1 * d1 + d2 * d2 + d3 * d3);
			totals[entry] = (totals[entry] as number) + weight;
			sums[to] = (sums[to] as number) + v0 * weight;
			sums[to + 1] = (sums[to + 1] as number) + v1 * weight;
			sums[to + 2] = (sums[to + 2] as number) + v2 * weight;
			sums[to + 3] = (sums[to + 3] as number) + v3 * weight;
			if ((point & (POINTS_PER_CHECK - 1)) === 0 && slicer.due(POINTS_PER_CHECK)) {
				let resumed = await slicer.yield();
				if (isFailure(resumed)) return resumed;
			}
		}
		if (pass === passes || previous - error <= previous * CONVERGED) {
			return success({ palette, error: error / total });
		}
		for (let entry = 0; entry < count; entry++) {
			let weight = totals[entry] as number;
			if (weight === 0) continue;
			for (let axis = 0; axis < 4; axis++) {
				palette[entry * 4 + axis] = (sums[entry * 4 + axis] as number) / weight;
			}
		}
		previous = error;
	}
}
