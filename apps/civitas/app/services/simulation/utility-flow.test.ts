/**
 * Tests for the utility flow: a full segment limits only the nodes beyond it and is named as
 * the cause, a mesh routes around it, losses are drawn from the sources, a short supply is
 * shared alike, and bridges are the segments whose loss splits a component.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { FlowSegment } from "./utility-flow";

import { bridges, solveFlow } from "./utility-flow";

/** A segment between two nodes carrying at most `capacity`, losing nothing unless told. */
function segment(id: string, from: string, to: string, capacity: number, loss = 0): FlowSegment {
	return { id, from, to, capacity, loss };
}

describe("solveFlow", () => {
	test("a full segment limits only the nodes beyond it, and names itself", () => {
		let solution = solveFlow({
			nodes: ["a", "b", "c"],
			segments: [segment("ab", "a", "b", 100), segment("bc", "b", "c", 20)],
			sources: [{ node: "a", supply: 1_000, cost: 0 }],
			demand: new Map([
				["b", 30],
				["c", 40],
			]),
		});
		expect(solution.served.get("b")).toBe(1);
		expect(solution.served.get("c")).toBeCloseTo(0.5);
		expect(solution.limitedBy.get("c")).toBe("bc");
		expect(solution.limitedBy.has("b")).toBe(false);
		expect(solution.full).toEqual(["bc"]);
	});

	test("a mesh routes around a full segment that a single path would leave short", () => {
		let solution = solveFlow({
			nodes: ["a", "b", "c", "d"],
			segments: [
				segment("ab", "a", "b", 100, 0.001),
				segment("bd", "b", "d", 30, 0.001),
				segment("ac", "a", "c", 100, 0.002),
				segment("cd", "c", "d", 100, 0.002),
			],
			sources: [{ node: "a", supply: 1_000, cost: 0 }],
			demand: new Map([["d", 50]]),
		});
		expect(solution.served.get("d")).toBe(1);
		expect(solution.full).toEqual([]);
	});

	test("losses are drawn from the sources on top of what the consumers receive", () => {
		let solution = solveFlow({
			nodes: ["a", "b"],
			segments: [segment("ab", "a", "b", 1_000, 0.1)],
			sources: [{ node: "a", supply: 1_000, cost: 0 }],
			demand: new Map([["b", 90]]),
		});
		expect(solution.losses).toBeCloseTo(10);
		expect(solution.drawn).toEqual([100]);
		expect(solution.served.get("b")).toBe(1);
	});

	test("a short supply is shared alike, with cheaper sources drawn first", () => {
		let solution = solveFlow({
			nodes: ["a", "b", "c"],
			segments: [segment("ab", "a", "b", 1_000), segment("bc", "b", "c", 1_000)],
			sources: [
				{ node: "a", supply: 30, cost: 1 },
				{ node: "c", supply: 20, cost: 0 },
			],
			demand: new Map([
				["a", 40],
				["c", 60],
			]),
		});
		expect(solution.supplyShare).toBeCloseTo(0.5);
		expect(solution.served.get("a")).toBeCloseTo(0.5);
		expect(solution.served.get("c")).toBeCloseTo(0.5);
		expect(solution.drawn).toEqual([30, 20]);
	});

	test("a node no source reaches gets nothing, and the same input always gives the same flow", () => {
		let input = {
			nodes: ["a", "b", "c", "d"],
			segments: [
				segment("ab", "a", "b", 10),
				segment("ac", "a", "c", 10),
				segment("bd", "b", "d", 10),
				segment("cd", "c", "d", 10),
			],
			sources: [{ node: "a", supply: 100, cost: 0 }],
			demand: new Map([
				["d", 15],
				["z", 5],
			]),
		};
		let first = solveFlow(input);
		expect(first.served.has("z")).toBe(false);
		expect(solveFlow({ ...input, sources: [] }).served.get("d")).toBe(0);
		expect(solveFlow(input)).toEqual(first);
	});
});

describe("bridges", () => {
	test("every segment of a radial line is a bridge and none of a ring is", () => {
		let line = [segment("ab", "a", "b", 1), segment("bc", "b", "c", 1)];
		expect(bridges(["a", "b", "c"], line)).toEqual(["ab", "bc"]);
		let ring = [...line, segment("ca", "c", "a", 1)];
		expect(bridges(["a", "b", "c"], ring)).toEqual([]);
		let spur = [...ring, segment("cd", "c", "d", 1)];
		expect(bridges(["a", "b", "c", "d"], spur)).toEqual(["cd"]);
	});

	test("walks a long radial line without running out of stack", () => {
		let nodes = Array.from({ length: 50_000 }, (_, index) => `n${index}`);
		let line = nodes.slice(1).map((node, index) => segment(`s${index}`, `n${index}`, node, 1));
		expect(bridges(nodes, line)).toHaveLength(49_999);
	});
});
