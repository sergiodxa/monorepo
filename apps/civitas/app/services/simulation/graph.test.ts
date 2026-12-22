/**
 * Tests for the shared network kernel: components named by their smallest node, kept right
 * through any sequence of edits, deterministic shortest paths, and the single points of failure
 * that resilience diagnostics list.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";
import { describe, expect, test } from "vitest";

import type { GraphEdge } from "./graph";

import { compareIds, Graph } from "./graph";

/** A path of nodes n-1 … n-count joined by edges e-1 … e-(count − 1). */
function line(count: number): Graph<GraphEdge> {
	let edges: GraphEdge[] = [];
	for (let index = 1; index < count; index++) {
		edges.push({ id: `e-${index}`, from: `n-${index}`, to: `n-${index + 1}` });
	}
	return Graph.from(
		Array.from({ length: count }, (_, index) => `n-${index + 1}`),
		edges,
	);
}

describe("compareIds", () => {
	test("orders counter ids numerically", () => {
		expect(["n-10", "n-9", "n-100", "n-1"].sort(compareIds)).toEqual([
			"n-1",
			"n-9",
			"n-10",
			"n-100",
		]);
	});
});

describe("components", () => {
	test("a component is named by its smallest node", () => {
		let graph = Graph.from(["n-3", "n-2", "n-10"], [{ id: "e-1", from: "n-10", to: "n-3" }]);
		expect(graph.components()).toEqual([
			{ id: "n-2", nodes: ["n-2"] },
			{ id: "n-3", nodes: ["n-3", "n-10"] },
		]);
		expect(graph.componentOf("n-10")).toBe("n-3");
		expect(graph.componentOf("n-99")).toBeNull();
	});

	test("removing an edge splits its component and leaves others alone", () => {
		let graph = line(4);
		graph.addEdge({ id: "e-9", from: "n-7", to: "n-8" });
		graph.removeEdge("e-2");
		expect(graph.components()).toEqual([
			{ id: "n-1", nodes: ["n-1", "n-2"] },
			{ id: "n-3", nodes: ["n-3", "n-4"] },
			{ id: "n-7", nodes: ["n-7", "n-8"] },
		]);
	});

	test("a parallel edge keeps a component joined when the other is removed", () => {
		let graph = line(2);
		graph.addEdge({ id: "e-2", from: "n-2", to: "n-1" });
		graph.removeEdge("e-1");
		expect(graph.componentOf("n-2")).toBe("n-1");
	});

	test("a node with edges cannot be removed", () => {
		let graph = line(2);
		expect(graph.removeNode("n-1")).toBe(false);
		graph.removeEdge("e-1");
		expect(graph.removeNode("n-1")).toBe(true);
		expect(graph.components()).toEqual([{ id: "n-2", nodes: ["n-2"] }]);
	});

	test("a node removed while naming its component's key comes back as a component of its own", () => {
		let graph = line(3);
		graph.removeEdge("e-1");
		graph.removeNode("n-1");
		graph.addNode("n-1");
		expect(graph.components()).toEqual([
			{ id: "n-1", nodes: ["n-1"] },
			{ id: "n-2", nodes: ["n-2", "n-3"] },
		]);
	});

	test("joining a long line edge by edge stays fast and names it by its smallest node", () => {
		let count = 50_000;
		let nodes = Array.from({ length: count }, (_, index) => `n-${count - index}`);
		let edges = nodes.slice(1).map((node, index) => ({
			id: `e-${index + 1}`,
			from: nodes[index] ?? "",
			to: node,
		}));
		let started = performance.now();
		let graph = Graph.from(nodes, edges);
		expect(graph.componentOf(`n-${count}`)).toBe("n-1");
		expect(performance.now() - started).toBeLessThan(2_000);
	});

	test("every change raises the version", () => {
		let graph = new Graph<GraphEdge>();
		let versions = [graph.version];
		graph.addNode("n-1");
		versions.push(graph.version);
		graph.addEdge({ id: "e-1", from: "n-1", to: "n-2" });
		versions.push(graph.version);
		graph.removeEdge("e-1");
		versions.push(graph.version);
		expect(new Set(versions).size).toBe(versions.length);
	});

	test("any sequence of edits gives the components of a fresh build", () => {
		let random = createRandom("graph-property");
		let graph = new Graph<GraphEdge>();
		let live = new Map<string, GraphEdge>();
		let nodes = Array.from({ length: 30 }, (_, index) => `n-${index + 1}`);
		for (let node of nodes) graph.addNode(node);
		for (let step = 1; step <= 600; step++) {
			let ids = [...live.keys()];
			if (ids.length > 0 && random.bool(0.4)) {
				let id = ids[random.int(0, ids.length - 1)] ?? "";
				graph.removeEdge(id);
				live.delete(id);
			} else {
				let edge = {
					id: `e-${step}`,
					from: nodes[random.int(0, nodes.length - 1)] ?? "n-1",
					to: nodes[random.int(0, nodes.length - 1)] ?? "n-1",
				};
				graph.addEdge(edge);
				live.set(edge.id, edge);
			}
			if (step % 25 === 0) {
				expect(graph.components()).toEqual(Graph.from(nodes, live.values()).components());
			}
		}
	});
});

describe("shortestPaths", () => {
	test("finds least-cost distances and the edge each node is reached by", () => {
		let graph = line(3);
		graph.addEdge({ id: "e-3", from: "n-1", to: "n-3" });
		let paths = graph.shortestPaths("n-1", (edge) => (edge.id === "e-3" ? 5 : 2));
		expect(Object.fromEntries(paths.distance)).toEqual({ "n-1": 0, "n-2": 2, "n-3": 4 });
		expect(paths.via.get("n-3")).toBe("e-2");
	});

	test("equal routes resolve the same way every time", () => {
		let graph = Graph.from(
			["n-1", "n-2", "n-3", "n-4"],
			[
				{ id: "e-4", from: "n-3", to: "n-4" },
				{ id: "e-1", from: "n-1", to: "n-2" },
				{ id: "e-3", from: "n-1", to: "n-3" },
				{ id: "e-2", from: "n-2", to: "n-4" },
			],
		);
		let first = graph.shortestPaths("n-1", () => 1);
		expect(first.via.get("n-4")).toBe("e-2");
		expect(graph.shortestPaths("n-1", () => 1)).toEqual(first);
	});

	test("an infinite cost closes an edge", () => {
		let graph = line(3);
		let paths = graph.shortestPaths("n-1", (edge) => (edge.id === "e-2" ? Infinity : 1));
		expect(paths.distance.has("n-3")).toBe(false);
	});

	test("costs may differ by direction", () => {
		let graph = line(2);
		let uphill = (_: GraphEdge, from: string) => (from === "n-1" ? 3 : 1);
		expect(graph.shortestPaths("n-1", uphill).distance.get("n-2")).toBe(3);
		expect(graph.shortestPaths("n-2", uphill).distance.get("n-1")).toBe(1);
	});

	test("stops once its targets are settled", () => {
		let graph = line(50);
		let paths = graph.shortestPaths("n-1", () => 1, new Set(["n-3"]));
		expect(paths.distance.get("n-3")).toBe(2);
		expect(paths.distance.has("n-10")).toBe(false);
	});
});

describe("bridges", () => {
	test("every edge of a line is a single point of failure", () => {
		expect(line(4).bridges()).toEqual(["e-1", "e-2", "e-3"]);
	});

	test("a loop protects its edges and leaves the spur exposed", () => {
		let graph = line(4);
		graph.addEdge({ id: "e-4", from: "n-3", to: "n-1" });
		expect(graph.bridges()).toEqual(["e-3"]);
	});

	test("parallel edges protect each other", () => {
		let graph = line(2);
		graph.addEdge({ id: "e-2", from: "n-1", to: "n-2" });
		expect(graph.bridges()).toEqual([]);
	});

	test("agrees with removing each edge and checking whether its ends separate", () => {
		let random = createRandom("graph-bridges");
		let nodes = Array.from({ length: 14 }, (_, index) => `n-${index + 1}`);
		let edges: GraphEdge[] = Array.from({ length: 18 }, (_, index) => ({
			id: `e-${index + 1}`,
			from: nodes[random.int(0, nodes.length - 1)] ?? "n-1",
			to: nodes[random.int(0, nodes.length - 1)] ?? "n-1",
		}));
		let graph = Graph.from(nodes, edges);
		let expected = edges
			.filter((edge) => {
				let without = Graph.from(
					nodes,
					edges.filter((other) => other.id !== edge.id),
				);
				return without.componentOf(edge.from) !== without.componentOf(edge.to);
			})
			.map((edge) => edge.id)
			.sort(compareIds);
		expect(graph.bridges()).toEqual(expected);
	});

	test("a graph loaded at once matches one built edge by edge, and through later edits", () => {
		let random = createRandom("graph-bulk");
		let nodes = Array.from({ length: 60 }, (_, index) => `n-${index + 1}`);
		let edges: GraphEdge[] = Array.from({ length: 70 }, (_, index) => ({
			id: `e-${70 - index}`,
			from: nodes[random.int(0, 59)] ?? "n-1",
			to: index % 9 === 0 ? `n-${61 + index}` : (nodes[random.int(0, 59)] ?? "n-1"),
		}));
		let loaded = Graph.from(nodes, edges);
		let built = new Graph<GraphEdge>();
		for (let node of nodes) built.addNode(node);
		for (let edge of edges) built.addEdge(edge);
		let state = (graph: Graph<GraphEdge>) => ({
			version: graph.version,
			components: graph.components(),
			steps: graph.nodes().map((node) => [node, graph.componentOf(node), graph.neighbors(node)]),
		});
		expect(state(loaded)).toEqual(state(built));
		for (let graph of [loaded, built]) {
			graph.removeEdge("e-5");
			graph.removeEdge("e-30");
			graph.addEdge({ id: "e-100", from: "n-3", to: "n-40" });
			graph.addNode("n-200");
		}
		expect(state(loaded)).toEqual(state(built));
	});
});
