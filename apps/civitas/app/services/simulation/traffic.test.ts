/**
 * Tests for the travel model's stages: congestion delay, route assignment that spreads traffic
 * between routes as they fill, gravity distribution with balancing, and logit mode choice.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { AssignmentEdge } from "./traffic";

import { Graph } from "./graph";
import { assign, bprMinutes, chooseMode, distribute } from "./traffic";

/** Two parallel routes from n-1 to n-2: a fast narrow one and a slower wide one. */
function twoRoutes(): Graph<AssignmentEdge> {
	return Graph.from(
		["n-1", "n-2", "n-3"],
		[
			{ id: "e-1", from: "n-1", to: "n-2", freeFlowMinutes: 5, capacity: 600 },
			{ id: "e-2", from: "n-1", to: "n-3", freeFlowMinutes: 4, capacity: 2_000 },
			{ id: "e-3", from: "n-3", to: "n-2", freeFlowMinutes: 4, capacity: 2_000 },
		],
	);
}

describe("bprMinutes", () => {
	test("free flow when empty, 15% slower at capacity", () => {
		expect(bprMinutes(10, 0, 1_000)).toBe(10);
		expect(bprMinutes(10, 1_000, 1_000)).toBeCloseTo(11.5);
		expect(bprMinutes(10, 2_000, 1_000)).toBeCloseTo(34);
	});

	test("a closed link is impassable once anyone uses it", () => {
		expect(bprMinutes(10, 1, 0)).toBe(Infinity);
	});
});

describe("assign", () => {
	test("light traffic takes the fastest route alone", () => {
		let result = assign(twoRoutes(), [{ origin: "n-1", destination: "n-2", trips: 100 }]);
		expect(result.flows.get("e-1")?.[0]).toBeCloseTo(100);
		expect(result.flows.get("e-2")?.[0]).toBeCloseTo(0);
	});

	test("heavy traffic spills onto the slower route as the fast one fills", () => {
		let result = assign(twoRoutes(), [{ origin: "n-1", destination: "n-2", trips: 1_500 }], 20);
		let fast = result.flows.get("e-1")?.[0] ?? 0;
		let slow = result.flows.get("e-2")?.[0] ?? 0;
		expect(fast + slow).toBeCloseTo(1_500);
		expect(slow).toBeGreaterThan(0);
		let fastMinutes = result.minutes.get("e-1")?.[0] ?? 0;
		let slowMinutes = (result.minutes.get("e-2")?.[0] ?? 0) + (result.minutes.get("e-3")?.[0] ?? 0);
		expect(Math.abs(fastMinutes - slowMinutes) / slowMinutes).toBeLessThan(0.1);
		expect(result.gap).toBeLessThan(0.05);
	});

	test("more rounds bring the result closer to equilibrium", () => {
		let demand = [{ origin: "n-1", destination: "n-2", trips: 1_500 }];
		expect(assign(twoRoutes(), demand, 20).gap).toBeLessThan(assign(twoRoutes(), demand, 2).gap);
	});

	test("flows travel in their own direction", () => {
		let result = assign(twoRoutes(), [{ origin: "n-2", destination: "n-1", trips: 50 }]);
		expect(result.flows.get("e-1")).toEqual([0, 50]);
	});

	test("trips are conserved, and trips with no route are counted apart", () => {
		let graph = twoRoutes();
		graph.addNode("n-9");
		let result = assign(graph, [
			{ origin: "n-1", destination: "n-2", trips: 700 },
			{ origin: "n-1", destination: "n-9", trips: 30 },
		]);
		let into = (result.flows.get("e-1")?.[0] ?? 0) + (result.flows.get("e-3")?.[0] ?? 0);
		expect(into).toBeCloseTo(700);
		expect(result.unassigned).toBe(30);
	});

	test("a toll diverts traffic to the free route", () => {
		let graph = twoRoutes();
		let tolled = graph.edge("e-1");
		if (tolled === undefined) throw new Error("e-1 missing");
		graph.addEdge({ ...tolled, penaltyMinutes: 10 });
		let result = assign(graph, [{ origin: "n-1", destination: "n-2", trips: 100 }]);
		expect(result.flows.get("e-1")?.[0]).toBeCloseTo(0);
		expect(result.skims.get("n-1")?.get("n-2")).toBeCloseTo(8);
	});

	test("the same network and demand give the same result", () => {
		let demand = [
			{ origin: "n-1", destination: "n-2", trips: 900 },
			{ origin: "n-2", destination: "n-1", trips: 400 },
		];
		expect(assign(twoRoutes(), demand)).toEqual(assign(twoRoutes(), demand));
	});
});

describe("distribute", () => {
	test("each origin sends all its trips, more of them to cheaper destinations", () => {
		let trips = distribute(
			[100, 50],
			[10, 10],
			[
				[1, 5],
				[5, 1],
			],
			0.5,
		);
		expect((trips[0]?.[0] ?? 0) + (trips[0]?.[1] ?? 0)).toBeCloseTo(100);
		expect(trips[0]?.[0]).toBeGreaterThan(trips[0]?.[1] ?? 0);
		expect(trips[1]?.[1]).toBeGreaterThan(trips[1]?.[0] ?? 0);
	});

	test("an unreachable destination gets nothing", () => {
		let trips = distribute([100], [10, 10], [[1, Infinity]], 0.5);
		expect(trips[0]).toEqual([100, 0]);
	});

	test("balancing makes arrivals match attractions", () => {
		let trips = distribute(
			[60, 40],
			[30, 70],
			[
				[1, 3],
				[2, 1],
			],
			0.3,
			true,
		);
		let arrivals = [0, 1].map((j) => (trips[0]?.[j] ?? 0) + (trips[1]?.[j] ?? 0));
		expect(arrivals[0]).toBeCloseTo(30, 1);
		expect(arrivals[1]).toBeCloseTo(70, 1);
		expect((trips[0]?.[0] ?? 0) + (trips[0]?.[1] ?? 0)).toBeCloseTo(60);
	});
});

describe("chooseMode", () => {
	test("equal costs split evenly, and the composite is below the cheapest", () => {
		let choice = chooseMode([10, 10], 1);
		expect(choice.shares).toEqual([0.5, 0.5]);
		expect(choice.composite).toBeCloseTo(10 - Math.log(2));
	});

	test("a cheaper mode takes more of the trips", () => {
		let choice = chooseMode([10, 12, Infinity], 0.5);
		expect(choice.shares[0]).toBeGreaterThan(choice.shares[1] ?? 0);
		expect(choice.shares[2]).toBe(0);
		expect((choice.shares[0] ?? 0) + (choice.shares[1] ?? 0)).toBeCloseTo(1);
	});

	test("improving any mode lowers the composite cost", () => {
		expect(chooseMode([10, 12], 0.5).composite).toBeLessThan(chooseMode([10, 20], 0.5).composite);
	});

	test("no available mode costs Infinity", () => {
		expect(chooseMode([Infinity, Infinity], 1).composite).toBe(Infinity);
	});
});
