/**
 * Traffic assignment over a road network held in typed arrays: nodes are indices, every origin
 * routes its whole demand vector at once over its shortest-path tree, and successive averages
 * blend the rounds. It is what lets the peak hour scale from a village to a metropolis.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ASSIGNMENT_ITERATIONS, BPR_ALPHA, BPR_BETA } from "./traffic";

/**
 * A road network by index. Nodes are numbered in id order, so ties between equal routes break
 * toward the lower node id; `edgeFrom`/`edgeTo` hold node indices, one link per road segment.
 */
export interface IndexedNetwork {
	nodeCount: number;
	edgeFrom: Int32Array;
	edgeTo: Int32Array;
	/** Free-flow minutes per edge; Infinity closes it. */
	freeFlow: Float64Array;
	/** Passenger-car units an hour per edge and direction. */
	capacity: Float64Array;
	/** For each node, the offsets of its incident edges in `incident`. */
	firstIncident: Int32Array;
	incident: Int32Array;
}

/**
 * The hour's demand by district. Origin `o` sends `rows[r][j] * share` trips to district `j` for
 * each `[r, share]` of its `rows`, split among district `j`'s destination nodes by their
 * `pulls`, plus `toNode` trips to one fixed node. Every vector is shared, so memory stays linear.
 */
export interface DistrictDemand {
	/** Trips per district of destination, one row per kind of origin. */
	rows: ReadonlyArray<Float64Array>;
	/** For each district, its destination nodes and the share of its trips each draws. */
	pulls: ReadonlyArray<ReadonlyArray<readonly [node: number, share: number]>>;
	/** The node every origin's `toNode` trips go to, or -1 for none. */
	sink: number;
	origins: ReadonlyArray<OriginDemand>;
}

/** One origin node, as shares of demand rows plus trips straight to the sink. */
export interface OriginDemand {
	node: number;
	rows: ReadonlyArray<readonly [row: number, share: number]>;
	toSink: number;
}

/** Per-edge flows of an assignment, `forward` from `edgeFrom` to `edgeTo`. */
export interface EdgeFlows {
	forward: Float64Array;
	back: Float64Array;
}

/** Builds the indexed network from links in a fixed order, each node's links kept in that order. */
export function indexedNetwork(
	nodeCount: number,
	links: ReadonlyArray<{ from: number; to: number; freeFlow: number; capacity: number }>,
): IndexedNetwork {
	let edgeFrom = new Int32Array(links.length);
	let edgeTo = new Int32Array(links.length);
	let freeFlow = new Float64Array(links.length);
	let capacity = new Float64Array(links.length);
	let degree = new Int32Array(nodeCount + 1);
	links.forEach((link, index) => {
		edgeFrom[index] = link.from;
		edgeTo[index] = link.to;
		freeFlow[index] = link.freeFlow;
		capacity[index] = link.capacity;
		degree[link.from + 1] = (degree[link.from + 1] ?? 0) + 1;
		if (link.to !== link.from) degree[link.to + 1] = (degree[link.to + 1] ?? 0) + 1;
	});
	let firstIncident = new Int32Array(nodeCount + 1);
	for (let node = 0; node < nodeCount; node++) {
		firstIncident[node + 1] = (firstIncident[node] ?? 0) + (degree[node + 1] ?? 0);
	}
	let incident = new Int32Array(firstIncident[nodeCount] ?? 0);
	let fill = firstIncident.slice(0, nodeCount);
	links.forEach((link, index) => {
		incident[take(fill, link.from)] = index;
		if (link.to !== link.from) incident[take(fill, link.to)] = index;
	});
	return { nodeCount, edgeFrom, edgeTo, freeFlow, capacity, firstIncident, incident };
}

/**
 * Routes every origin's demand by successive averages: each round loads all trips on their
 * shortest routes at the current congested times and blends that load in with weight 1 / round.
 * Every run starts from free flow, so the result depends only on the network and the demand.
 */
export function assignOrigins(
	network: IndexedNetwork,
	demand: DistrictDemand,
	iterations = ASSIGNMENT_ITERATIONS,
): EdgeFlows {
	let edges = network.edgeFrom.length;
	let flows: EdgeFlows = { forward: new Float64Array(edges), back: new Float64Array(edges) };
	let tree = shortestTree(network.nodeCount);
	for (let round = 1; round <= iterations; round++) {
		let minutes = congested(network, flows);
		let load: EdgeFlows = { forward: new Float64Array(edges), back: new Float64Array(edges) };
		for (let origin of demand.origins) {
			let trips = tripsOf(demand, origin, network.nodeCount, tree.trips);
			loadOrigin(network, minutes, origin.node, trips, tree, load);
		}
		let weight = 1 / round;
		for (let edge = 0; edge < edges; edge++) {
			let forward = flows.forward[edge] ?? 0;
			let back = flows.back[edge] ?? 0;
			flows.forward[edge] = forward + weight * ((load.forward[edge] ?? 0) - forward);
			flows.back[edge] = back + weight * ((load.back[edge] ?? 0) - back);
		}
	}
	return flows;
}

/** The slot `cursor` holds for `node`, moving the cursor past it. */
function take(cursor: Int32Array, node: number): number {
	let slot = cursor[node] ?? 0;
	cursor[node] = slot + 1;
	return slot;
}

/** Spreads one origin's district rows over destination nodes, into the reused `trips`. */
function tripsOf(
	demand: DistrictDemand,
	origin: OriginDemand,
	nodes: number,
	trips: Float64Array,
): Float64Array {
	trips.fill(0, 0, nodes);
	let districts = demand.pulls.length;
	for (let district = 0; district < districts; district++) {
		let sent = 0;
		for (let [row, share] of origin.rows) sent += (demand.rows[row]?.[district] ?? 0) * share;
		if (sent === 0) continue;
		for (let [node, pull] of demand.pulls[district] ?? []) {
			trips[node] = (trips[node] ?? 0) + sent * pull;
		}
	}
	if (demand.sink >= 0) trips[demand.sink] = (trips[demand.sink] ?? 0) + origin.toSink;
	return trips;
}

/** Congested minutes per edge and direction under `flows`, by the BPR curve. */
function congested(network: IndexedNetwork, flows: EdgeFlows): EdgeFlows {
	let edges = network.edgeFrom.length;
	let forward = new Float64Array(edges);
	let back = new Float64Array(edges);
	for (let edge = 0; edge < edges; edge++) {
		let free = network.freeFlow[edge] ?? Infinity;
		let capacity = network.capacity[edge] ?? 0;
		forward[edge] = delayed(free, flows.forward[edge] ?? 0, capacity);
		back[edge] = delayed(free, flows.back[edge] ?? 0, capacity);
	}
	return { forward, back };
}

/** BPR minutes on one direction; a link without capacity closes once anything uses it. */
function delayed(free: number, flow: number, capacity: number): number {
	if (capacity <= 0) return flow > 0 ? Infinity : free;
	return free * (1 + BPR_ALPHA * (flow / capacity) ** BPR_BETA);
}

/** Scratch arrays for one shortest-path tree, reused across sources. */
export interface Tree {
	distance: Float64Array;
	via: Int32Array;
	order: Int32Array;
	settled: Uint8Array;
	carried: Float64Array;
	trips: Float64Array;
	heap: IndexHeap;
}

/** Allocates the scratch for trees over `nodes` nodes. */
export function shortestTree(nodes: number): Tree {
	return {
		distance: new Float64Array(nodes),
		via: new Int32Array(nodes),
		order: new Int32Array(nodes),
		settled: new Uint8Array(nodes),
		carried: new Float64Array(nodes),
		trips: new Float64Array(nodes),
		heap: new IndexHeap(),
	};
}

/**
 * Grows the origin's shortest-path tree, ties to the lower node, then walks it leaves first so
 * each edge carries every trip bound beyond it. Trips to the origin itself or to unreached
 * nodes stay off the roads.
 */
function loadOrigin(
	network: IndexedNetwork,
	minutes: EdgeFlows,
	source: number,
	trips: Float64Array,
	tree: Tree,
	load: EdgeFlows,
) {
	let count = growTree(network, minutes, source, tree);
	let { via, order, carried } = tree;
	for (let index = 0; index < count; index++) {
		let node = order[index] ?? 0;
		carried[node] = node === source ? 0 : (trips[node] ?? 0);
	}
	for (let index = count - 1; index > 0; index--) {
		let node = order[index] ?? 0;
		let amount = carried[node] ?? 0;
		if (amount === 0) continue;
		let edge = via[node] ?? -1;
		let from = network.edgeFrom[edge] ?? 0;
		let forward = network.edgeTo[edge] === node && from !== node;
		let side = forward ? load.forward : load.back;
		side[edge] = (side[edge] ?? 0) + amount;
		let parent = forward ? from : (network.edgeTo[edge] ?? 0);
		carried[parent] = (carried[parent] ?? 0) + amount;
	}
}

/**
 * Grows the least-cost tree from `source` over every reachable node, ties to the lower node id,
 * leaving each node's `distance` and the edge it is reached by in `tree`, and the nodes in the
 * order they settled in `order`; returns how many settled.
 */
export function growTree(
	network: IndexedNetwork,
	minutes: EdgeFlows,
	source: number,
	tree: Tree,
): number {
	let { distance, via, order, settled, heap } = tree;
	distance.fill(Infinity);
	via.fill(-1);
	settled.fill(0);
	let count = 0;
	distance[source] = 0;
	heap.push(0, source);
	while (heap.size > 0) {
		let node = heap.popNode();
		let current = heap.lastCost;
		if (settled[node] === 1 || current > (distance[node] ?? Infinity)) continue;
		settled[node] = 1;
		order[count++] = node;
		let end = network.firstIncident[node + 1] ?? 0;
		for (let slot = network.firstIncident[node] ?? 0; slot < end; slot++) {
			let edge = network.incident[slot] ?? 0;
			let from = network.edgeFrom[edge] ?? 0;
			let other = from === node ? (network.edgeTo[edge] ?? 0) : from;
			if (settled[other] === 1) continue;
			let cost = from === node ? minutes.forward[edge] : minutes.back[edge];
			let next = current + (cost ?? Infinity);
			if (next === Infinity || next >= (distance[other] ?? Infinity)) continue;
			distance[other] = next;
			via[other] = edge;
			heap.push(next, other);
		}
	}
	return count;
}

/** A binary min-heap of node indices by cost, ties to the lower index. */
class IndexHeap {
	#costs: number[] = [];
	#nodes: number[] = [];
	/** The cost of the node `popNode` returned last. */
	lastCost = 0;

	get size(): number {
		return this.#nodes.length;
	}

	push(cost: number, node: number): void {
		let costs = this.#costs;
		let nodes = this.#nodes;
		let index = nodes.length;
		costs.push(cost);
		nodes.push(node);
		while (index > 0) {
			let parent = (index - 1) >> 1;
			let parentCost = costs[parent] ?? 0;
			let parentNode = nodes[parent] ?? 0;
			if (parentCost < cost || (parentCost === cost && parentNode < node)) break;
			costs[index] = parentCost;
			nodes[index] = parentNode;
			index = parent;
		}
		costs[index] = cost;
		nodes[index] = node;
	}

	popNode(): number {
		let costs = this.#costs;
		let nodes = this.#nodes;
		let top = nodes[0] ?? 0;
		this.lastCost = costs[0] ?? 0;
		let cost = costs.pop() ?? 0;
		let node = nodes.pop() ?? 0;
		let size = nodes.length;
		if (size === 0) return top;
		let index = 0;
		for (;;) {
			let left = index * 2 + 1;
			if (left >= size) break;
			let right = left + 1;
			let child = left;
			if (right < size) {
				let lc = costs[left] ?? 0;
				let rc = costs[right] ?? 0;
				if (rc < lc || (rc === lc && (nodes[right] ?? 0) < (nodes[left] ?? 0))) child = right;
			}
			let childCost = costs[child] ?? 0;
			let childNode = nodes[child] ?? 0;
			if (cost < childCost || (cost === childCost && node < childNode)) break;
			costs[index] = childCost;
			nodes[index] = childNode;
			index = child;
		}
		costs[index] = cost;
		nodes[index] = node;
		return top;
	}
}
