/**
 * Tests for the indexed assignment: on a small grid it loads exactly what routing each trip on
 * its own would, a district's trips split over its destinations by their pulls, and trips to the
 * origin's own node or to unreached nodes stay off the roads.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { AssignmentEdge, Demand } from "./traffic";

import { Graph } from "./graph";
import { assignOrigins, indexedNetwork } from "./road-assignment";
import { assign } from "./traffic";

/** A 4×4 grid of junctions, its links of mixed speed and capacity so routes congest unevenly. */
function grid(): AssignmentEdge[] {
	let edges: AssignmentEdge[] = [];
	let id = (x: number, y: number) => `n-${y * 4 + x + 1}`;
	for (let y = 0; y < 4; y++) {
		for (let x = 0; x < 4; x++) {
			if (x < 3) {
				edges.push({
					id: `e-${edges.length + 1}`,
					from: id(x, y),
					to: id(x + 1, y),
					freeFlowMinutes: 1 + ((x + y) % 3),
					capacity: 300 + 200 * y,
				});
			}
			if (y < 3) {
				edges.push({
					id: `e-${edges.length + 1}`,
					from: id(x, y),
					to: id(x, y + 1),
					freeFlowMinutes: 2,
					capacity: 400 + 100 * x,
				});
			}
		}
	}
	return edges;
}

describe("assignOrigins", () => {
	test("loads every edge as routing each trip alone would", () => {
		let edges = grid();
		let nodes = Array.from({ length: 16 }, (_, index) => `n-${index + 1}`);
		let network = indexedNetwork(
			16,
			edges.map((edge) => ({
				from: nodes.indexOf(edge.from),
				to: nodes.indexOf(edge.to),
				freeFlow: edge.freeFlowMinutes,
				capacity: edge.capacity,
			})),
		);
		let pulls = [[[15, 0.5] as const, [12, 0.5] as const], [[3, 1] as const]];
		let flows = assignOrigins(network, {
			rows: [Float64Array.of(800, 200), Float64Array.of(0, 300)],
			pulls,
			sink: 5,
			origins: [
				{ node: 0, rows: [[0, 1]], toSink: 100 },
				{
					node: 3,
					rows: [
						[0, 0.5],
						[1, 1],
					],
					toSink: 0,
				},
			],
		});
		let demand: Demand[] = [
			{ origin: "n-1", destination: "n-16", trips: 400 },
			{ origin: "n-1", destination: "n-13", trips: 400 },
			{ origin: "n-1", destination: "n-4", trips: 200 },
			{ origin: "n-1", destination: "n-6", trips: 100 },
			{ origin: "n-4", destination: "n-16", trips: 200 },
			{ origin: "n-4", destination: "n-13", trips: 200 },
		];
		let expected = assign(Graph.from(nodes, edges), demand).flows;
		edges.forEach((edge, index) => {
			let [forward, back] = expected.get(edge.id) ?? [0, 0];
			expect(flows.forward[index]).toBeCloseTo(forward, 9);
			expect(flows.back[index]).toBeCloseTo(back, 9);
		});
	});

	test("leaves trips to unreached nodes off the roads", () => {
		let network = indexedNetwork(3, [{ from: 0, to: 1, freeFlow: 1, capacity: 100 }]);
		let flows = assignOrigins(network, {
			rows: [Float64Array.of(50, 70)],
			pulls: [[[1, 1]], [[2, 1]]],
			sink: -1,
			origins: [{ node: 0, rows: [[0, 1]], toSink: 0 }],
		});
		expect([...flows.forward]).toEqual([50]);
		expect([...flows.back]).toEqual([0]);
	});
});
