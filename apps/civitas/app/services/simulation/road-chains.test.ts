/**
 * Tests for road chains: on random networks with long runs of two-street nodes, rings, loops,
 * parallel streets and closed roads, a tree grown over the chains reaches every node at the same
 * minutes as one grown node by node, and loads the same streets with the same trips.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { EdgeFlows, IndexedNetwork } from "./road-assignment";

import { growTree, indexedNetwork, loadOrigin, shortestTree } from "./road-assignment";
import { chainsOf, growChainedTree } from "./road-chains";

/** A small deterministic generator, so every run tests the same networks. */
function random(seed: number): () => number {
	let state = seed >>> 0;
	return () => {
		state = (state * 1_664_525 + 1_013_904_223) >>> 0;
		return state / 2 ** 32;
	};
}

/**
 * A grid of branching nodes whose streets run through chains of two-street nodes, plus a ring
 * hanging off it, a ring standing alone, a loop, parallel streets and a few closed roads; every
 * street costs different minutes each way, so no two routes tie.
 */
function network(seed: number): { network: IndexedNetwork; minutes: EdgeFlows } {
	let next = random(seed);
	let links: Array<{
		from: number;
		to: number;
		freeFlow: number;
		capacity: number;
		meters: number;
	}> = [];
	let nodes = 0;
	let link = (from: number, to: number) => {
		links.push({ from, to, freeFlow: 1, capacity: 1, meters: 10 + Math.floor(next() * 90) });
	};
	let chain = (from: number, to: number, inner: number) => {
		let previous = from;
		for (let step = 0; step < inner; step++) {
			link(previous, nodes);
			previous = nodes;
			nodes += 1;
		}
		link(previous, to);
	};
	let size = 4;
	let corner = (x: number, y: number) => y * size + x;
	nodes = size * size;
	for (let y = 0; y < size; y++) {
		for (let x = 0; x < size; x++) {
			if (x < size - 1) chain(corner(x, y), corner(x + 1, y), Math.floor(next() * 4));
			if (y < size - 1) chain(corner(x, y), corner(x, y + 1), Math.floor(next() * 4));
		}
	}
	chain(corner(0, 0), corner(0, 0), 3);
	let ring = nodes;
	nodes += 1;
	chain(ring, ring, 4);
	link(corner(3, 3), corner(3, 3));
	chain(corner(1, 1), corner(2, 1), 2);
	let built = indexedNetwork(nodes, links);
	let edges = links.length;
	let minutes = {
		forward: Float64Array.from({ length: edges }, () => 0.5 + next() * 3),
		back: Float64Array.from({ length: edges }, () => 0.5 + next() * 3),
	};
	for (let edge = 0; edge < edges; edge += 11) minutes.forward[edge] = Infinity;
	return { network: built, minutes };
}

describe("road chains", () => {
	test("reach every node at the minutes a node-by-node tree does, each after its parent", () => {
		for (let seed = 1; seed <= 20; seed++) {
			let { network: built, minutes } = network(seed);
			let chains = chainsOf(built, []);
			let plain = shortestTree(built.nodeCount);
			let chained = shortestTree(built.nodeCount);
			for (let source of chains.nodes) {
				let plainCount = growTree(built, minutes, source, plain);
				let count = growChainedTree(built, chains, minutes, source, chained);
				expect(count).toBe(plainCount);
				let reached = new Map<number, number>([[source, 0]]);
				for (let index = 1; index < count; index++) {
					let node = chained.order[index] ?? 0;
					let edge = chained.via[node] ?? -1;
					let from = built.edgeFrom[edge] ?? 0;
					let forward = built.edgeTo[edge] === node && from !== node;
					let parent = forward ? from : (built.edgeTo[edge] ?? 0);
					let step = (forward ? minutes.forward[edge] : minutes.back[edge]) ?? Infinity;
					expect(reached.has(parent)).toBe(true);
					reached.set(node, (reached.get(parent) ?? 0) + step);
					expect(reached.get(node)).toBeCloseTo(plain.distance[node] ?? 0, 9);
				}
			}
		}
	});

	test("load the same streets with the same trips as a node-by-node tree", () => {
		for (let seed = 1; seed <= 20; seed++) {
			let { network: built, minutes } = network(seed);
			let chains = chainsOf(built, [5]);
			let edges = built.edgeFrom.length;
			let trips = Float64Array.from({ length: built.nodeCount }, (_, node) => (node * 7) % 5);
			let empty = () => ({ forward: new Float64Array(edges), back: new Float64Array(edges) });
			let plainLoad = empty();
			let chainedLoad = empty();
			let plainDriven = loadOrigin(
				built,
				minutes,
				5,
				Float64Array.from(trips),
				shortestTree(built.nodeCount),
				plainLoad,
			);
			let chained = { ...built, chains };
			let chainedDriven = loadOrigin(
				chained,
				minutes,
				5,
				Float64Array.from(trips),
				shortestTree(built.nodeCount),
				chainedLoad,
			);
			expect(chainedDriven).toBeCloseTo(plainDriven, 6);
			for (let edge = 0; edge < edges; edge++) {
				expect(chainedLoad.forward[edge]).toBeCloseTo(plainLoad.forward[edge] ?? 0, 9);
				expect(chainedLoad.back[edge]).toBeCloseTo(plainLoad.back[edge] ?? 0, 9);
			}
		}
	});

	test("share one tree with node-by-node searches without either seeing the other's nodes", () => {
		let { network: built, minutes } = network(7);
		let chains = chainsOf(built, []);
		let shared = shortestTree(built.nodeCount);
		let fresh = shortestTree(built.nodeCount);
		let sources = Array.from(chains.nodes);
		for (let [at, source] of sources.entries()) {
			growChainedTree(built, chains, minutes, sources[(at + 1) % sources.length] ?? 0, shared);
			let count = growTree(built, minutes, source, shared, undefined, 1 + (at % 9));
			let expected = growTree(built, minutes, source, fresh, undefined, 1 + (at % 9));
			expect(count).toBe(expected);
			expect(Array.from(shared.order.subarray(0, count))).toEqual(
				Array.from(fresh.order.subarray(0, count)),
			);
			expect(Array.from(shared.distance)).toEqual(Array.from(fresh.distance));
		}
	});

	test("keep the nodes searches start from as branching, whatever their streets", () => {
		let { network: built } = network(3);
		let inner = built.nodeCount - 1;
		expect(chainsOf(built, []).core[inner]).toBe(-1);
		expect(chainsOf(built, [inner]).core[inner]).toBeGreaterThanOrEqual(0);
	});
});
