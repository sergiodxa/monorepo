/**
 * Flow on one component of a utility network: a shortest-loss tree from every source, re-routed
 * around full segments in a few rounds, giving each node the share its lines can carry and the
 * segment that limits it, plus the losses and the single points of failure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** How many tree rounds may re-route around full segments before the best is kept. */
export const FLOW_ROUNDS = 5;

/** A segment as the flow sees it: its ends, what it carries at most and the share it loses. */
export interface FlowSegment {
	id: string;
	from: string;
	to: string;
	capacity: number;
	/** The share of what enters the segment that never leaves it, from 0 up to below 1. */
	loss: number;
}

/** Supply entering the network at `node`; a higher `cost` is drawn on after cheaper sources. */
export interface FlowSource {
	node: string;
	supply: number;
	cost: number;
}

/** One component to solve: every node and segment of it, its sources and its demand by node. */
export interface FlowInput {
	nodes: ReadonlyArray<string>;
	segments: ReadonlyArray<FlowSegment>;
	sources: ReadonlyArray<FlowSource>;
	demand: ReadonlyMap<string, number>;
}

/** What a component's lines and sources deliver. */
export interface FlowSolution {
	/** Each node's share of its demand that arrives; nodes with no demand are left out. */
	served: Map<string, number>;
	/** The full segment that limits a node, for every node its lines leave short. */
	limitedBy: Map<string, string>;
	/** The share of demand the pooled supply covers once the lines' losses are added. */
	supplyShare: number;
	/** What the sources give, sorted by their cost: each source's draw, in input order. */
	drawn: number[];
	/** What the segments lose on the way. */
	losses: number;
	/** Segments carrying their full capacity in the kept round, in id order. */
	full: string[];
}

/** A tree round: each node's parent segment and the order the tree reached them. */
interface Tree {
	parent: Int32Array;
	order: number[];
}

/**
 * Solves one component. A node no source reaches gets nothing. Ties between equal paths go to
 * the earlier node and segment in input order, so the same input always gives the same flow.
 */
export function solveFlow(input: FlowInput): FlowSolution {
	let index = new Map(input.nodes.map((node, position) => [node, position]));
	let count = input.nodes.length;
	let segments = input.segments.filter(
		(segment) => index.has(segment.from) && index.has(segment.to),
	);
	let ends = new Int32Array(segments.length * 2);
	segments.forEach((segment, edge) => {
		ends[edge * 2] = index.get(segment.from) ?? 0;
		ends[edge * 2 + 1] = index.get(segment.to) ?? 0;
	});
	let around = adjacency(count, ends);
	let demand = new Float64Array(count);
	for (let [node, amount] of input.demand) {
		let position = index.get(node);
		if (position !== undefined) demand[position] = (demand[position] ?? 0) + Math.max(0, amount);
	}
	let roots = new Map<number, number>();
	for (let source of input.sources) {
		let position = index.get(source.node);
		if (position === undefined || source.supply <= 0) continue;
		roots.set(position, Math.min(roots.get(position) ?? Infinity, source.cost));
	}
	let other = (edge: number, node: number) => {
		let from = ends[edge * 2] ?? 0;
		return from === node ? (ends[edge * 2 + 1] ?? 0) : from;
	};
	let weight = Float64Array.from(segments, (segment) => segment.loss);
	let best: Round | null = null;
	for (let round = 0; round < FLOW_ROUNDS; round++) {
		let tree = grow(count, roots, around, weight, other);
		let result = carry(tree, demand, segments, other);
		if (best === null || result.delivered > best.delivered) best = result;
		if (result.full.length === 0) break;
		for (let edge of result.full) {
			let segment = segments[edge];
			let over = segment === undefined ? 0 : (result.through[edge] ?? 0) / segment.capacity - 1;
			weight[edge] = (weight[edge] ?? 0) + Math.max(over, 0) + Number.EPSILON;
		}
	}
	return settle(
		input,
		best ?? carry(grow(count, roots, around, weight, other), demand, segments, other),
		segments,
		index,
	);
}

/** One round's outcome: what reaches each node and what each segment carries. */
interface Round {
	share: Float64Array;
	limit: Int32Array;
	through: Float64Array;
	full: number[];
	delivered: number;
	load: Float64Array;
	tree: Tree;
}

/** Each node's segments in input order, as offsets into one list. */
interface Adjacency {
	first: Int32Array;
	edges: Int32Array;
}

/** The segments at each node, in input order, a self-loop listed once. */
function adjacency(count: number, ends: Int32Array): Adjacency {
	let first = new Int32Array(count + 1);
	let segments = ends.length / 2;
	for (let edge = 0; edge < segments; edge++) {
		let from = ends[edge * 2] ?? 0;
		let to = ends[edge * 2 + 1] ?? 0;
		first[from + 1] = (first[from + 1] ?? 0) + 1;
		if (to !== from) first[to + 1] = (first[to + 1] ?? 0) + 1;
	}
	for (let node = 0; node < count; node++)
		first[node + 1] = (first[node + 1] ?? 0) + (first[node] ?? 0);
	let edges = new Int32Array(first[count] ?? 0);
	let fill = first.slice(0, count);
	for (let edge = 0; edge < segments; edge++) {
		let from = ends[edge * 2] ?? 0;
		let to = ends[edge * 2 + 1] ?? 0;
		edges[take(fill, from)] = edge;
		if (to !== from) edges[take(fill, to)] = edge;
	}
	return { first, edges };
}

/** The next free slot in a node's run of `fill`, advancing it. */
function take(fill: Int32Array, node: number): number {
	let slot = fill[node] ?? 0;
	fill[node] = slot + 1;
	return slot;
}

/** Grows the shortest-weight forest from every root at once, each starting at its own cost. */
function grow(
	count: number,
	roots: ReadonlyMap<number, number>,
	around: Adjacency,
	weight: Float64Array,
	other: (edge: number, node: number) => number,
): Tree {
	let distance = new Float64Array(count).fill(Infinity);
	let parent = new Int32Array(count).fill(-1);
	let done = new Uint8Array(count);
	let order: number[] = [];
	let heap = new MinHeap();
	for (let [node, cost] of [...roots].sort((a, b) => a[0] - b[0])) {
		distance[node] = cost;
		heap.push(cost, node);
	}
	while (heap.size > 0) {
		let node = heap.pop();
		if (done[node] === 1) continue;
		done[node] = 1;
		order.push(node);
		let end = around.first[node + 1] ?? 0;
		for (let slot = around.first[node] ?? 0; slot < end; slot++) {
			let edge = around.edges[slot] ?? 0;
			let next = other(edge, node);
			let reach = (distance[node] ?? 0) + (weight[edge] ?? 0);
			if (reach < (distance[next] ?? Infinity)) {
				distance[next] = reach;
				parent[next] = edge;
				heap.push(reach, next);
			}
		}
	}
	return { parent, order };
}

/**
 * Carries the demand up the tree, grown by each segment's loss, then the share each segment
 * can pass down to the nodes below it; a node off every tree gets nothing.
 */
function carry(
	tree: Tree,
	demand: Float64Array,
	segments: ReadonlyArray<FlowSegment>,
	other: (edge: number, node: number) => number,
): Round {
	let count = demand.length;
	let load = Float64Array.from(demand);
	let through = new Float64Array(segments.length);
	for (let position = tree.order.length - 1; position >= 0; position--) {
		let node = tree.order[position] ?? 0;
		let edge = tree.parent[node] ?? -1;
		if (edge < 0) continue;
		let carried = (load[node] ?? 0) / (1 - (segments[edge]?.loss ?? 0));
		through[edge] = carried;
		let up = other(edge, node);
		load[up] = (load[up] ?? 0) + carried;
	}
	let share = new Float64Array(count);
	let limit = new Int32Array(count).fill(-1);
	let full: number[] = [];
	for (let node of tree.order) {
		let edge = tree.parent[node] ?? -1;
		if (edge < 0) {
			share[node] = 1;
			continue;
		}
		let up = other(edge, node);
		let capacity = segments[edge]?.capacity ?? 0;
		let carried = through[edge] ?? 0;
		let passes = carried > capacity ? capacity / carried : 1;
		share[node] = Math.min(share[up] ?? 0, passes);
		limit[node] = passes < (share[up] ?? 0) ? edge : (limit[up] ?? -1);
		if (carried > capacity) full.push(edge);
	}
	let delivered = 0;
	for (let node = 0; node < count; node++) delivered += (demand[node] ?? 0) * (share[node] ?? 0);
	return { share, limit, through, full, delivered, load, tree };
}

/**
 * Turns the kept round into the component's solution: losses on what actually flows, then the
 * pooled supply share, which every consumer shares alike, and what each source gives.
 */
function settle(
	input: FlowInput,
	round: Round,
	segments: ReadonlyArray<FlowSegment>,
	index: ReadonlyMap<string, number>,
): FlowSolution {
	let losses = 0;
	for (let node of round.tree.order) {
		let edge = round.tree.parent[node] ?? -1;
		if (edge < 0) continue;
		let passing = Math.min(
			1,
			(segments[edge]?.capacity ?? 0) / Math.max(round.through[edge] ?? 0, Number.MIN_VALUE),
		);
		losses += (round.through[edge] ?? 0) * passing * (segments[edge]?.loss ?? 0);
	}
	let needed = round.delivered + losses;
	let reachable = input.sources.filter((source) => index.has(source.node) && source.supply > 0);
	let supply = reachable.reduce((sum, source) => sum + source.supply, 0);
	let supplyShare = needed <= 0 ? 1 : Math.min(1, supply / needed);
	let remaining = Math.min(supply, needed);
	let drawn = input.sources.map(() => 0);
	let byCost = input.sources
		.map((source, position) => ({ source, position }))
		.filter(({ source }) => index.has(source.node) && source.supply > 0)
		.sort((a, b) => a.source.cost - b.source.cost || a.position - b.position);
	for (let { source, position } of byCost) {
		let take = Math.min(source.supply, remaining);
		drawn[position] = take;
		remaining -= take;
	}
	let served = new Map<string, number>();
	let limitedBy = new Map<string, string>();
	input.nodes.forEach((node, position) => {
		if ((input.demand.get(node) ?? 0) <= 0) return;
		served.set(node, (round.share[position] ?? 0) * supplyShare);
		let edge = round.limit[position] ?? -1;
		let segment = segments[edge];
		if (segment !== undefined) limitedBy.set(node, segment.id);
	});
	let full = [...new Set(round.full)].map((edge) => segments[edge]?.id ?? "").sort();
	return { served, limitedBy, supplyShare, drawn, losses, full };
}

/**
 * The segments whose loss splits their component, found with Tarjan's bridge rule walked
 * iteratively so a long radial line cannot overflow the stack; returned in id order.
 */
export function bridges(
	nodes: ReadonlyArray<string>,
	segments: ReadonlyArray<Pick<FlowSegment, "id" | "from" | "to">>,
): string[] {
	let index = new Map(nodes.map((node, position) => [node, position]));
	let around: Array<Array<[number, number]>> = nodes.map(() => []);
	segments.forEach((segment, edge) => {
		let from = index.get(segment.from);
		let to = index.get(segment.to);
		if (from === undefined || to === undefined || from === to) return;
		around[from]?.push([to, edge]);
		around[to]?.push([from, edge]);
	});
	let entered = new Int32Array(nodes.length).fill(-1);
	let low = new Int32Array(nodes.length);
	let found: string[] = [];
	let clock = 0;
	for (let start = 0; start < nodes.length; start++) {
		if (entered[start] !== -1) continue;
		let stack: Array<{ node: number; via: number; next: number }> = [
			{ node: start, via: -1, next: 0 },
		];
		entered[start] = low[start] = clock++;
		while (stack.length > 0) {
			let frame = stack[stack.length - 1];
			if (frame === undefined) break;
			let step = around[frame.node]?.[frame.next];
			if (step !== undefined) {
				frame.next += 1;
				let [next, edge] = step;
				if (edge === frame.via) continue;
				if (entered[next] === -1) {
					entered[next] = low[next] = clock++;
					stack.push({ node: next, via: edge, next: 0 });
				} else {
					low[frame.node] = Math.min(low[frame.node] ?? 0, entered[next] ?? 0);
				}
				continue;
			}
			stack.pop();
			let up = stack[stack.length - 1];
			if (up === undefined) continue;
			low[up.node] = Math.min(low[up.node] ?? 0, low[frame.node] ?? 0);
			if ((low[frame.node] ?? 0) > (entered[up.node] ?? 0)) {
				found.push(segments[frame.via]?.id ?? "");
			}
		}
	}
	return found.sort();
}

/** A binary heap of node positions by distance; equal distances pop the lower position first. */
class MinHeap {
	#keys: number[] = [];
	#nodes: number[] = [];

	/** How many entries wait in the heap. */
	get size(): number {
		return this.#keys.length;
	}

	/** Adds `node` at `key`. */
	push(key: number, node: number) {
		let keys = this.#keys;
		let nodes = this.#nodes;
		let at = keys.length;
		keys.push(key);
		nodes.push(node);
		while (at > 0) {
			let parent = (at - 1) >> 1;
			if (!this.#before(key, node, keys[parent] ?? 0, nodes[parent] ?? 0)) break;
			keys[at] = keys[parent] ?? 0;
			nodes[at] = nodes[parent] ?? 0;
			at = parent;
		}
		keys[at] = key;
		nodes[at] = node;
	}

	/** Removes and answers the node with the least key. */
	pop(): number {
		let keys = this.#keys;
		let nodes = this.#nodes;
		let top = nodes[0] ?? 0;
		let lastKey = keys.pop() ?? 0;
		let lastNode = nodes.pop() ?? 0;
		let size = keys.length;
		if (size === 0) return top;
		let at = 0;
		while (true) {
			let left = 2 * at + 1;
			if (left >= size) break;
			let right = left + 1;
			let child =
				right < size &&
				this.#before(keys[right] ?? 0, nodes[right] ?? 0, keys[left] ?? 0, nodes[left] ?? 0)
					? right
					: left;
			if (!this.#before(keys[child] ?? 0, nodes[child] ?? 0, lastKey, lastNode)) break;
			keys[at] = keys[child] ?? 0;
			nodes[at] = nodes[child] ?? 0;
			at = child;
		}
		keys[at] = lastKey;
		nodes[at] = lastNode;
		return top;
	}

	/** Whether the entry (key, node) comes before (otherKey, otherNode). */
	#before(key: number, node: number, otherKey: number, otherNode: number): boolean {
		return key < otherKey || (key === otherKey && node < otherNode);
	}
}
