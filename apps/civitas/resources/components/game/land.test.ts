/**
 * The land on offer as the map reads it: every tile finds its parcel, and a parcel's outline
 * follows its own edge, ragged sides and map borders included.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import type { ParcelOffer } from "~/app/services/simulation/land-sales";

import { cityEdges, offerAt, parcelEdges, parcelIndex, sellerName, stillOffered } from "./land";

/** The map width the offers below are laid out on. */
const WIDTH = 10;

/** A parcel of `tiles` on a `WIDTH`-wide map, for the province to sell. */
function offer(id: string, tiles: number[]): ParcelOffer {
	return {
		id,
		territory: "t-ar-ba",
		seller: "g-ar-ba",
		sellerKind: "province",
		tiles,
		bounds: { x: 0, y: 0, width: 1, height: 1 },
		area: tiles.length * 100,
		price: 1_000_000,
		features: { water: false, highwayFrontage: false },
		standing: { roads: 0, buildings: 0 },
	};
}

test("finds each tile's parcel, and nothing for a tile not on offer", () => {
	let index = parcelIndex([offer("a", [0, 1]), offer("b", [12])]);
	expect(index.get(1)?.id).toBe("a");
	expect(index.get(12)?.id).toBe("b");
	expect(index.get(2)).toBeUndefined();
});

test("picks the parcel under the pointer, and nothing once it has been bought", () => {
	let before = parcelIndex([offer("parcel-1-1", [11, 12])]);
	expect(offerAt(before, WIDTH, { x: 2, y: 1 })?.id).toBe("parcel-1-1");
	let after = parcelIndex([offer("parcel-3-1", [13])]);
	expect(offerAt(after, WIDTH, { x: 2, y: 1 })).toBeUndefined();
});

test("drops a pick once its parcel leaves the market", () => {
	let offers = [offer("parcel-3-1", [13])];
	expect(stillOffered(offers, "parcel-3-1")).toBe("parcel-3-1");
	expect(stillOffered(offers, "parcel-1-1")).toBeNull();
	expect(stillOffered(null, "parcel-3-1")).toBeNull();
});

test("outlines the city's land along its edge with the land beyond", () => {
	let city = new Set([11, 12, 21]);
	let view = {
		width: WIDTH,
		height: 4,
		layers: {
			territory: {
				get: (point: { x: number; y: number }) => (city.has(point.y * WIDTH + point.x) ? 0 : 1),
			},
		},
	};
	let edges = cityEdges(view);
	expect(edges).toHaveLength(8);
	expect(edges).toContainEqual([1, 1, 2, 1]);
});

test("outlines a square parcel with its four sides and nothing inside", () => {
	let edges = parcelEdges(offer("square", [11, 12, 21, 22]), WIDTH);
	expect(edges).toHaveLength(8);
	expect(edges).not.toContainEqual([2, 2, 2, 3]);
});

test("follows an L-shaped parcel round its inner corner", () => {
	let edges = parcelEdges(offer("ell", [11, 21, 22]), WIDTH);
	expect(edges).toHaveLength(8);
	expect(edges).toContainEqual([2, 2, 3, 2]);
	expect(edges).toContainEqual([2, 1, 2, 2]);
});

test("closes a parcel on the map's edge instead of reaching across to the next row", () => {
	let edges = parcelEdges(offer("edge", [9, 10]), WIDTH);
	expect(edges).toContainEqual([10, 0, 10, 1]);
	expect(edges).toContainEqual([0, 1, 0, 2]);
});

test("names a neighbour as the seller of its land, and the province for its own", () => {
	let view = {
		governments: { "g-ar-ba": { name: "Provincia de Buenos Aires" } },
		limits: [
			{ id: "t-city", name: "Ciudad" },
			{ id: "t-ar-ba-oeste", name: "Conurbano Oeste" },
		],
	} as unknown as Parameters<typeof sellerName>[0];
	let neighbours = { ...offer("n", [1]), territory: "t-ar-ba-oeste", sellerKind: "municipality" };

	expect(sellerName(view, neighbours as ParcelOffer)).toBe("Conurbano Oeste");
	expect(sellerName(view, offer("p", [2]))).toBe("Provincia de Buenos Aires");
});
