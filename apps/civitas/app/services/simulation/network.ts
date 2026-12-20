/**
 * The road network as a graph: every road tile is a node joined to its orthogonal road
 * neighbours, labelled into connected components by a breadth-first walk. Utilities follow the
 * roads in this prototype, so a component is also the reach of a power or water network.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, Rect } from "./geometry";
import type { TileLayer } from "./layer";

import { ROAD } from "./catalog";
import { neighbors, rectEdgeNeighbors } from "./geometry";

/**
 * Connected road components, derived from the transport layer and rebuilt when it changes.
 * Component ids count up from 0 in row-major order of each component's first tile, so the
 * same roads always produce the same ids.
 */
export class RoadNetwork {
	readonly width: number;
	readonly height: number;
	readonly componentCount: number;
	#labels: Int32Array;

	private constructor(width: number, height: number, labels: Int32Array, count: number) {
		this.width = width;
		this.height = height;
		this.#labels = labels;
		this.componentCount = count;
	}

	/** Labels every road tile of `transport` with its component. */
	static build(transport: TileLayer): RoadNetwork {
		let { width, height } = transport;
		let labels = new Int32Array(width * height).fill(-1);
		let count = 0;
		for (let y = 0; y < height; y++) {
			for (let x = 0; x < width; x++) {
				if (transport.get({ x, y }) === ROAD.none || labels[y * width + x] !== -1) continue;
				label(transport, labels, { x, y }, count);
				count++;
			}
		}
		return new RoadNetwork(width, height, labels, count);
	}

	/** The component of the road on `point`, or null where there is no road. */
	componentOf(point: Point): number | null {
		if (point.x < 0 || point.y < 0 || point.x >= this.width || point.y >= this.height) return null;
		let label = this.#labels[point.y * this.width + point.x] ?? -1;
		return label === -1 ? null : label;
	}

	/** The lowest-numbered component touching the footprint's edges, or null with no road beside it. */
	accessOf(footprint: Rect): number | null {
		let best: number | null = null;
		for (let tile of rectEdgeNeighbors(footprint)) {
			let component = this.componentOf(tile);
			if (component !== null && (best === null || component < best)) best = component;
		}
		return best;
	}
}

/** Breadth-first flood of one component from `start`, writing `id` on each road tile reached. */
function label(transport: TileLayer, labels: Int32Array, start: Point, id: number) {
	let queue: Point[] = [start];
	labels[start.y * transport.width + start.x] = id;
	for (let head = 0; head < queue.length; head++) {
		let current = queue[head];
		if (current === undefined) break;
		for (let next of neighbors(current)) {
			if (!transport.inBounds(next) || transport.get(next) === ROAD.none) continue;
			let index = next.y * transport.width + next.x;
			if (labels[index] !== -1) continue;
			labels[index] = id;
			queue.push(next);
		}
	}
}
