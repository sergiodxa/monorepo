/**
 * Tests for aggregate freight: what a tonne nets or costs through an endpoint, routing that
 * fills the best endpoint first and spills when it is full, the falling export price, the port
 * queue and the truck trips goods put on the roads.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { MarketEndpoint } from "./logistics";

import {
	exportPrice,
	nextQueue,
	perTonne,
	queueDays,
	routeGoods,
	TRUCK_PCU,
	TRUCK_PAYLOAD_TONNES,
	truckPcu,
} from "./logistics";

/** The highway entry: dear to reach the world market, roomy. */
const HIGHWAY: MarketEndpoint = {
	id: "me-1",
	zone: "z-1",
	sell: 100,
	buy: 120,
	linehaul: 30,
	handling: 0,
	capacity: 1_000,
};

/** A port: cheap sea freight, port charges, few berths. */
const PORT: MarketEndpoint = {
	id: "me-2",
	zone: "z-4",
	sell: 100,
	buy: 120,
	linehaul: 8,
	handling: 4,
	capacity: 200,
};

describe("perTonne", () => {
	test("an export nets the price less every leg of carriage", () => {
		expect(perTonne(PORT, "export", 3)).toBe(100 - 8 - 4 - 3);
	});

	test("an import costs the price plus every leg of carriage", () => {
		expect(perTonne(HIGHWAY, "import", 5)).toBe(120 + 30 + 5);
	});
});

describe("routeGoods", () => {
	test("exports go to the endpoint that nets the most", () => {
		let routing = routeGoods(
			[{ zone: "z-2", direction: "export", tonnes: 50 }],
			[HIGHWAY, PORT],
			() => 2,
		);
		expect(routing.routes).toEqual([
			{ zone: "z-2", endpoint: "me-2", direction: "export", tonnes: 50, perTonne: 86 },
		]);
	});

	test("a full port spills the rest onto the highway, and what neither takes is unrouted", () => {
		let routing = routeGoods(
			[{ zone: "z-2", direction: "export", tonnes: 1_500 }],
			[HIGHWAY, PORT],
			() => 0,
		);
		expect(routing.routes.map((route) => [route.endpoint, route.tonnes])).toEqual([
			["me-2", 200],
			["me-1", 1_000],
		]);
		expect(routing.unrouted).toEqual([{ zone: "z-2", direction: "export", tonnes: 300 }]);
	});

	test("a long road leg to the port can make the highway the better gate", () => {
		let routing = routeGoods(
			[{ zone: "z-2", direction: "export", tonnes: 10 }],
			[HIGHWAY, PORT],
			(_, endpoint) => (endpoint.id === "me-2" ? 40 : 1),
		);
		expect(routing.routes[0]?.endpoint).toBe("me-1");
	});

	test("an unreachable endpoint is skipped", () => {
		let routing = routeGoods(
			[{ zone: "z-2", direction: "import", tonnes: 10 }],
			[HIGHWAY, PORT],
			(_, endpoint) => (endpoint.id === "me-2" ? Infinity : 1),
		);
		expect(routing.routes[0]?.endpoint).toBe("me-1");
	});

	test("capacity is counted per direction", () => {
		let routing = routeGoods(
			[
				{ zone: "z-2", direction: "export", tonnes: 200 },
				{ zone: "z-3", direction: "import", tonnes: 200 },
			],
			[PORT],
			() => 0,
		);
		expect(routing.unrouted).toEqual([]);
		expect(routing.used.get("me-2")).toEqual({ export: 200, import: 200 });
	});
});

describe("exportPrice", () => {
	test("holds the base price up to the reference volume, then falls", () => {
		expect(exportPrice(100, 400, 500)).toBe(100);
		expect(exportPrice(100, 1_000, 500)).toBeCloseTo(100 / Math.SQRT2);
	});
});

describe("the port queue", () => {
	test("grows by what berths cannot handle and drains when arrivals fall", () => {
		let queue = nextQueue(0, 300, 200);
		expect(queue).toBe(100);
		expect(queueDays(queue, 200)).toBe(0.5);
		expect(nextQueue(queue, 50, 200)).toBe(0);
	});

	test("a port with no capacity never clears", () => {
		expect(queueDays(10, 0)).toBe(Infinity);
	});
});

describe("truckPcu", () => {
	test("turns tonnes into truck trips weighted by road space", () => {
		expect(truckPcu(TRUCK_PAYLOAD_TONNES * 4)).toBe(4 * TRUCK_PCU);
	});
});
