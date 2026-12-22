/**
 * A road network's chains: the runs of nodes that join exactly two streets, folded into one link
 * between the nodes where streets branch. A least-cost tree grows over the branching nodes alone
 * and then fills each chain in, so a city-wide search settles a fraction of the nodes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { EdgeFlows, IndexedNetwork, Tree } from "./road-assignment";

/** The network's chains, with the branching nodes and the links between them. */
export interface Chains {
	/** Each node's index among the branching nodes, or -1 inside a chain. */
	core: Int32Array;
	/** The branching nodes in node order. */
	nodes: Int32Array;
	/** Each branching node's links, as offsets into `chainOf`, with one more entry closing the last. */
	firsts: Int32Array;
	/** The chain behind each link. */
	chainOf: Int32Array;
	/** 1 when the link runs its chain from its first end to its last. */
	along: Uint8Array;
	/** Each chain's first and last node. */
	ends: Int32Array;
	/** Where each chain's edges start in `edges`, with one more entry closing the last. */
	starts: Int32Array;
	/** Every chain's edges from its first end to its last. */
	edges: Int32Array;
	/** 1 when the chain's edge runs from its `edgeFrom` toward its last end. */
	forward: Uint8Array;
	/** The node each chain edge leads to from the chain's first end. */
	reached: Int32Array;
	/** The branching node at the far end of each link. */
	across: Int32Array;
}

/**
 * Each link's minutes, and along every chain the minutes from its first end to the node after
 * each edge and from its last end to the node before it, for one set of edge minutes.
 */
interface ChainMinutes {
	links: Float64Array;
	ahead: Float64Array;
	behind: Float64Array;
}

/** Scratch for one search over the branching nodes, kept per chains. */
interface Scratch {
	distance: Float64Array;
	via: Int32Array;
	settled: Uint8Array;
	order: Int32Array;
	/** 1 once a branching node is in the tree. */
	placed: Uint8Array;
	/** 1 once a chain's inner nodes are in the tree. */
	filled: Uint8Array;
}

const MINUTES = new WeakMap<Chains, WeakMap<EdgeFlows, ChainMinutes>>();

const SCRATCH = new WeakMap<Chains, Scratch>();

/**
 * The chains of `network`, with every node in `kept` branching whatever its streets, so the
 * nodes searches start from are never inside a chain. A ring of two-street nodes branches at its
 * lowest node.
 */
export function chainsOf(network: IndexedNetwork, kept: ReadonlyArray<number>): Chains {
	let count = network.nodeCount;
	let branching = new Uint8Array(count);
	for (let node = 0; node < count; node++) {
		let degree = (network.firstIncident[node + 1] ?? 0) - (network.firstIncident[node] ?? 0);
		if (degree !== 2 || joinsItself(network, node)) branching[node] = 1;
	}
	for (let node of kept) if (node >= 0 && node < count) branching[node] = 1;
	let walked = new Uint8Array(network.edgeFrom.length);
	let found: Array<{ first: number; last: number; edges: number[]; forward: number[] }> = [];
	let walkFrom = (node: number) => {
		let end = network.firstIncident[node + 1] ?? 0;
		for (let slot = network.firstIncident[node] ?? 0; slot < end; slot++) {
			let edge = network.incident[slot] ?? 0;
			if (walked[edge] === 1) continue;
			found.push(walkChain(network, branching, walked, node, edge));
		}
	};
	for (let node = 0; node < count; node++) if (branching[node] === 1) walkFrom(node);
	for (let node = 0; node < count; node++) {
		let slot = network.firstIncident[node] ?? 0;
		let edge = network.incident[slot] ?? 0;
		if (branching[node] === 1 || slot === network.firstIncident[node + 1] || walked[edge] === 1) {
			continue;
		}
		branching[node] = 1;
		walkFrom(node);
	}
	return packed(network, branching, found);
}

/** Whether a two-street node's streets are one loop or run twice to the same neighbour. */
function joinsItself(network: IndexedNetwork, node: number): boolean {
	let slot = network.firstIncident[node] ?? 0;
	let first = network.incident[slot] ?? 0;
	let second = network.incident[slot + 1] ?? 0;
	return (
		first === second ||
		network.edgeFrom[first] === network.edgeTo[first] ||
		network.edgeFrom[second] === network.edgeTo[second]
	);
}

/** Follows the chain leaving `start` by `edge` until it reaches a branching node. */
function walkChain(
	network: IndexedNetwork,
	branching: Uint8Array,
	walked: Uint8Array,
	start: number,
	edge: number,
): { first: number; last: number; edges: number[]; forward: number[] } {
	let edges: number[] = [];
	let forward: number[] = [];
	let node = start;
	let current = edge;
	for (;;) {
		walked[current] = 1;
		edges.push(current);
		let from = network.edgeFrom[current] ?? 0;
		let ahead = from === node;
		forward.push(ahead ? 1 : 0);
		node = ahead ? (network.edgeTo[current] ?? 0) : from;
		if (branching[node] === 1) break;
		let slot = network.firstIncident[node] ?? 0;
		let one = network.incident[slot] ?? 0;
		current = one === current ? (network.incident[slot + 1] ?? 0) : one;
	}
	return { first: start, last: node, edges, forward };
}

/** Lays the chains out in typed arrays, each branching node's links in the order found. */
function packed(
	network: IndexedNetwork,
	branching: Uint8Array,
	found: Array<{ first: number; last: number; edges: number[]; forward: number[] }>,
): Chains {
	let core = new Int32Array(network.nodeCount).fill(-1);
	let nodes: number[] = [];
	branching.forEach((flag, node) => {
		if (flag !== 1) return;
		core[node] = nodes.length;
		nodes.push(node);
	});
	let degree = new Int32Array(nodes.length + 1);
	for (let chain of found) {
		let first = core[chain.first] ?? 0;
		let last = core[chain.last] ?? 0;
		degree[first + 1] = (degree[first + 1] ?? 0) + 1;
		if (last !== first) degree[last + 1] = (degree[last + 1] ?? 0) + 1;
	}
	let firsts = new Int32Array(nodes.length + 1);
	for (let at = 0; at < nodes.length; at++) {
		firsts[at + 1] = (firsts[at] ?? 0) + (degree[at + 1] ?? 0);
	}
	let fill = firsts.slice(0, nodes.length);
	let chainOf = new Int32Array(firsts[nodes.length] ?? 0);
	let along = new Uint8Array(chainOf.length);
	let across = new Int32Array(chainOf.length);
	let starts = new Int32Array(found.length + 1);
	let ends = new Int32Array(found.length * 2);
	found.forEach((chain, index) => {
		let first = core[chain.first] ?? 0;
		let last = core[chain.last] ?? 0;
		let slot = fill[first] ?? 0;
		fill[first] = slot + 1;
		chainOf[slot] = index;
		along[slot] = 1;
		across[slot] = last;
		if (last !== first) {
			let back = fill[last] ?? 0;
			fill[last] = back + 1;
			chainOf[back] = index;
			across[back] = first;
		}
		ends[index * 2] = chain.first;
		ends[index * 2 + 1] = chain.last;
		starts[index + 1] = (starts[index] ?? 0) + chain.edges.length;
	});
	let edges = new Int32Array(starts[found.length] ?? 0);
	let forward = new Uint8Array(edges.length);
	let reached = new Int32Array(edges.length);
	found.forEach((chain, index) => {
		let start = starts[index] ?? 0;
		edges.set(chain.edges, start);
		forward.set(chain.forward, start);
		chain.edges.forEach((edge, step) => {
			reached[start + step] =
				chain.forward[step] === 1 ? (network.edgeTo[edge] ?? 0) : (network.edgeFrom[edge] ?? 0);
		});
	});
	return {
		core,
		nodes: Int32Array.from(nodes),
		firsts,
		chainOf,
		along,
		ends,
		starts,
		edges,
		forward,
		reached,
		across,
	};
}

/** The minutes of every link and along every chain at `minutes`, worked out once per set. */
function chainMinutes(chains: Chains, minutes: EdgeFlows): ChainMinutes {
	let byMinutes = MINUTES.get(chains) ?? new WeakMap<EdgeFlows, ChainMinutes>();
	MINUTES.set(chains, byMinutes);
	let known = byMinutes.get(minutes);
	if (known !== undefined) return known;
	let count = chains.starts.length - 1;
	let ahead = new Float64Array(chains.edges.length);
	let behind = new Float64Array(chains.edges.length);
	let total = new Float64Array(count);
	let back = new Float64Array(count);
	for (let chain = 0; chain < count; chain++) {
		let first = chains.starts[chain] ?? 0;
		let end = chains.starts[chain + 1] ?? 0;
		let there = 0;
		for (let at = first; at < end; at++) {
			let edge = chains.edges[at] ?? 0;
			let along = chains.forward[at] === 1;
			there += (along ? minutes.forward[edge] : minutes.back[edge]) ?? Infinity;
			ahead[at] = there;
		}
		let returning = 0;
		for (let at = end - 1; at >= first; at--) {
			let edge = chains.edges[at] ?? 0;
			let along = chains.forward[at] === 1;
			returning += (along ? minutes.back[edge] : minutes.forward[edge]) ?? Infinity;
			behind[at] = returning;
		}
		total[chain] = there;
		back[chain] = returning;
	}
	let links = Float64Array.from(chains.chainOf, (chain, slot) =>
		chains.along[slot] === 1 ? (total[chain] ?? Infinity) : (back[chain] ?? Infinity),
	);
	let result = { links, ahead, behind };
	byMinutes.set(minutes, result);
	return result;
}

/** The scratch for searches over `chains`, allocated once. */
function scratchOf(chains: Chains): Scratch {
	let known = SCRATCH.get(chains);
	if (known !== undefined) return known;
	let size = chains.nodes.length;
	let scratch = {
		distance: new Float64Array(size),
		via: new Int32Array(size),
		settled: new Uint8Array(size),
		order: new Int32Array(size),
		placed: new Uint8Array(size),
		filled: new Uint8Array(chains.starts.length - 1),
	};
	SCRATCH.set(chains, scratch);
	return scratch;
}

/**
 * Grows the least-cost tree from the branching node `source` over every reachable node, leaving
 * in `tree` the edge each node is reached by and an order in which every node follows the node it
 * is reached from, which is all loading a tree reads. Ties go to the lower branching node.
 *
 * @returns How many nodes the tree reaches.
 */
export function growChainedTree(
	network: IndexedNetwork,
	chains: Chains,
	minutes: EdgeFlows,
	source: number,
	tree: Tree,
): number {
	let costs = chainMinutes(chains, minutes);
	let scratch = scratchOf(chains);
	let settledCount = searchBranching(chains, costs, chains.core[source] ?? 0, scratch, tree);
	scratch.filled.fill(0);
	scratch.placed.fill(0);
	let fill: Fill = { chains, costs, scratch, tree, count: 0 };
	for (let at = 0; at < settledCount; at++) {
		let branch = scratch.order[at] ?? 0;
		let via = scratch.via[branch] ?? -1;
		let edge = -1;
		if (via >= 0) {
			let chain = chains.chainOf[via] ?? 0;
			let fromFirst = chains.along[via] === 1;
			fillFrom(fill, chain, fromFirst);
			edge =
				(fromFirst
					? chains.edges[(chains.starts[chain + 1] ?? 0) - 1]
					: chains.edges[chains.starts[chain] ?? 0]) ?? -1;
		}
		place(fill, chains.nodes[branch] ?? 0, edge);
		scratch.placed[branch] = 1;
		fillBetween(fill, branch);
	}
	for (let at = 0; at < settledCount; at++) fillOneSided(fill, scratch.order[at] ?? 0);
	return fill.count;
}

/**
 * The minutes from the source of the last tree grown over `chains` to the branching node
 * `node`, or Infinity when that tree did not reach it.
 */
export function branchDistance(chains: Chains, node: number): number {
	let branch = chains.core[node] ?? -1;
	if (branch < 0) return Infinity;
	return scratchOf(chains).distance[branch] ?? Infinity;
}

/**
 * The least-cost search over the branching nodes from `origin`, leaving each one's distance and
 * the link it is reached by in `scratch`.
 */
function searchBranching(
	chains: Chains,
	costs: ChainMinutes,
	origin: number,
	scratch: Scratch,
	tree: Tree,
): number {
	let { distance, via, settled, order } = scratch;
	let { firsts, across } = chains;
	let links = costs.links;
	distance.fill(Infinity);
	via.fill(-1);
	settled.fill(0);
	let heap = tree.heap;
	let count = 0;
	distance[origin] = 0;
	heap.push(0, origin);
	while (heap.size > 0) {
		let branch = heap.popNode();
		let current = heap.lastCost;
		if (settled[branch] === 1 || current > (distance[branch] ?? Infinity)) continue;
		settled[branch] = 1;
		order[count++] = branch;
		let end = firsts[branch + 1] ?? 0;
		for (let slot = firsts[branch] ?? 0; slot < end; slot++) {
			let other = across[slot] ?? 0;
			if (settled[other] === 1) continue;
			let next = current + (links[slot] ?? Infinity);
			if (next === Infinity || next >= (distance[other] ?? Infinity)) continue;
			distance[other] = next;
			via[other] = slot;
			heap.push(next, other);
		}
	}
	heap.clear();
	return count;
}

/** What filling a tree in reads and writes, passed whole to its steps. */
interface Fill {
	chains: Chains;
	costs: ChainMinutes;
	scratch: Scratch;
	tree: Tree;
	count: number;
}

/** Puts a node in the tree, reached by `edge`. */
function place(fill: Fill, node: number, edge: number) {
	fill.tree.via[node] = edge;
	fill.tree.order[fill.count] = node;
	fill.count += 1;
}

/** The distance of a chain end, which is always a branching node. */
function endDistance(fill: Fill, chain: number, end: 0 | 1): number {
	let node = fill.chains.ends[chain * 2 + end] ?? 0;
	return fill.scratch.distance[fill.chains.core[node] ?? 0] ?? Infinity;
}

/**
 * Fills a chain's inner nodes from one end toward the other, as far as its minutes stay finite;
 * every node it places comes after the one before it on the chain.
 */
function fillFrom(fill: Fill, chain: number, fromFirst: boolean) {
	let { chains, costs } = fill;
	fill.scratch.filled[chain] = 1;
	let first = chains.starts[chain] ?? 0;
	let last = (chains.starts[chain + 1] ?? 0) - 1;
	if (fromFirst) {
		let base = endDistance(fill, chain, 0);
		for (let at = first; at < last; at++) {
			let distance = base + (costs.ahead[at] ?? Infinity);
			if (distance === Infinity) return;
			place(fill, chains.reached[at] ?? 0, chains.edges[at] ?? -1);
		}
		return;
	}
	let base = endDistance(fill, chain, 1);
	for (let at = last; at > first; at--) {
		let distance = base + (costs.behind[at] ?? Infinity);
		if (distance === Infinity) return;
		place(fill, chains.reached[at - 1] ?? 0, chains.edges[at] ?? -1);
	}
}

/**
 * Fills the chains between a branching node just placed and branching nodes already placed, each
 * inner node from whichever end reaches it sooner, ties to the first end.
 */
function fillBetween(fill: Fill, branch: number) {
	let { chains, scratch } = fill;
	let end = chains.firsts[branch + 1] ?? 0;
	for (let slot = chains.firsts[branch] ?? 0; slot < end; slot++) {
		let chain = chains.chainOf[slot] ?? 0;
		if (scratch.filled[chain] === 1 || scratch.placed[chains.across[slot] ?? 0] !== 1) continue;
		fillBothEnds(fill, chain);
	}
}

/** Fills a chain whose ends are both in the tree, splitting it where the ends' reach meets. */
function fillBothEnds(fill: Fill, chain: number) {
	let { chains, costs } = fill;
	fill.scratch.filled[chain] = 1;
	let first = chains.starts[chain] ?? 0;
	let last = (chains.starts[chain + 1] ?? 0) - 1;
	let fromFirst = endDistance(fill, chain, 0);
	let fromLast = endDistance(fill, chain, 1);
	let split = first;
	while (
		split < last &&
		fromFirst + (costs.ahead[split] ?? Infinity) <= fromLast + (costs.behind[split + 1] ?? Infinity)
	) {
		split++;
	}
	for (let at = first; at < split; at++) {
		let distance = fromFirst + (costs.ahead[at] ?? Infinity);
		if (distance === Infinity) break;
		place(fill, chains.reached[at] ?? 0, chains.edges[at] ?? -1);
	}
	for (let at = last; at > split; at--) {
		let distance = fromLast + (costs.behind[at] ?? Infinity);
		if (distance === Infinity) break;
		place(fill, chains.reached[at - 1] ?? 0, chains.edges[at] ?? -1);
	}
}

/** Fills, from a branching node in the tree, the chains whose other end the tree never reached. */
function fillOneSided(fill: Fill, branch: number) {
	let { chains } = fill;
	let end = chains.firsts[branch + 1] ?? 0;
	for (let slot = chains.firsts[branch] ?? 0; slot < end; slot++) {
		let chain = chains.chainOf[slot] ?? 0;
		if (fill.scratch.filled[chain] !== 1) fillFrom(fill, chain, chains.along[slot] === 1);
	}
}
