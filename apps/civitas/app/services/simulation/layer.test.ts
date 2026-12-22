/**
 * Tests for the sparse tile layer: fill values, off-grid reads and writes, lazy chunk
 * allocation across uneven chunk boundaries, and a JSON form that round-trips exactly.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { LayerData } from "./layer";

import { TileLayer } from "./layer";

describe("TileLayer", () => {
	test("every tile reads the fill value, zero by default", () => {
		expect(new TileLayer(4, 4).get({ x: 1, y: 1 })).toBe(0);
		expect(new TileLayer(4, 4, 7).get({ x: 3, y: 2 })).toBe(7);
	});

	test("reads off the grid answer the fill value", () => {
		let layer = new TileLayer(4, 4, 9);
		expect(layer.get({ x: -1, y: 0 })).toBe(9);
		expect(layer.get({ x: 4, y: 0 })).toBe(9);
		expect(layer.get({ x: 0, y: 4 })).toBe(9);
	});

	test("writes off the grid are ignored and allocate nothing", () => {
		let layer = new TileLayer(4, 4);
		layer.set({ x: -1, y: 0 }, 5);
		layer.set({ x: 4, y: 4 }, 5);
		expect(layer.allocatedChunks).toBe(0);
		expect(layer.get({ x: 4, y: 4 })).toBe(0);
	});

	test("a chunk is allocated only by its first non-fill write", () => {
		let layer = new TileLayer(64, 64, 3, 32);
		layer.set({ x: 1, y: 1 }, 3);
		expect(layer.allocatedChunks).toBe(0);
		layer.set({ x: 1, y: 1 }, 4);
		expect(layer.allocatedChunks).toBe(1);
		layer.set({ x: 2, y: 2 }, 5);
		expect(layer.allocatedChunks).toBe(1);
		layer.set({ x: 40, y: 1 }, 6);
		expect(layer.allocatedChunks).toBe(2);
		expect(layer.get({ x: 1, y: 1 })).toBe(4);
		expect(layer.get({ x: 3, y: 3 })).toBe(3);
	});

	test("writing the fill value back keeps the tile readable as fill", () => {
		let layer = new TileLayer(8, 8, 2, 4);
		layer.set({ x: 1, y: 1 }, 9);
		layer.set({ x: 1, y: 1 }, 2);
		expect(layer.get({ x: 1, y: 1 })).toBe(2);
	});

	test("tiles on both sides of uneven chunk boundaries keep their own values", () => {
		let layer = new TileLayer(10, 7, 0, 4);
		let value = 1;
		for (let y = 0; y < layer.height; y++) {
			for (let x = 0; x < layer.width; x++) layer.set({ x, y }, value++ % 256);
		}
		expect(layer.allocatedChunks).toBe(3 * 2);
		value = 1;
		for (let y = 0; y < layer.height; y++) {
			for (let x = 0; x < layer.width; x++) expect(layer.get({ x, y })).toBe(value++ % 256);
		}
	});

	test("JSON round trip keeps every value and the same JSON", () => {
		let layer = new TileLayer(10, 7, 1, 4);
		layer.set({ x: 9, y: 6 }, 200);
		layer.set({ x: 0, y: 0 }, 0);
		layer.set({ x: 4, y: 3 }, 17);
		let data = layer.toJSON();
		let copy = TileLayer.fromJSON(JSON.parse(JSON.stringify(data)) as LayerData);
		expect(copy.toJSON()).toEqual(data);
		expect(JSON.stringify(copy)).toBe(JSON.stringify(layer));
		expect(copy.allocatedChunks).toBe(layer.allocatedChunks);
		for (let y = 0; y < layer.height; y++) {
			for (let x = 0; x < layer.width; x++) expect(copy.get({ x, y })).toBe(layer.get({ x, y }));
		}
	});

	test("chunk keys serialize in the same order whatever order they were written in", () => {
		let first = new TileLayer(12, 12, 0, 4);
		let second = new TileLayer(12, 12, 0, 4);
		let points = [
			{ x: 9, y: 9 },
			{ x: 0, y: 5 },
			{ x: 5, y: 0 },
			{ x: 0, y: 0 },
		];
		for (let point of points) first.set(point, 1);
		for (let point of [...points].reverse()) second.set(point, 1);
		expect(Object.keys(first.toJSON().chunks)).toEqual(Object.keys(second.toJSON().chunks));
		expect(JSON.stringify(first)).toBe(JSON.stringify(second));
		expect(Object.keys(first.toJSON().chunks)).toEqual(Object.keys(first.toJSON().chunks).sort());
	});

	test("chunks save and walk in their keys' text order, so ten columns in comes before two", () => {
		let layer = new TileLayer(48, 4, 0, 4);
		layer.set({ x: 8, y: 0 }, 1);
		layer.set({ x: 40, y: 0 }, 2);
		layer.set({ x: 4, y: 0 }, 3);

		expect(Object.keys(layer.toJSON().chunks)).toEqual(["10:0", "1:0", "2:0"]);
		expect([...layer.nonFill()].map((tile) => tile.value)).toEqual([2, 3, 1]);
	});

	test("a saved layer reads, counts and saves again exactly as written, then keeps allocating", () => {
		let saved: LayerData = {
			width: 12,
			height: 12,
			chunkSize: 4,
			fill: 0,
			chunks: { "0:2": btoa(String.fromCharCode(...Array.from({ length: 16 }, (_, i) => i))) },
		};
		let layer = TileLayer.fromJSON(saved);

		expect(layer.get({ x: 3, y: 9 })).toBe(7);
		expect(layer.allocatedChunks).toBe(1);
		expect(layer.toJSON()).toEqual(saved);

		layer.set({ x: 11, y: 0 }, 4);
		expect(layer.allocatedChunks).toBe(2);
		expect(Object.keys(layer.toJSON().chunks)).toEqual(["0:2", "2:0"]);
	});

	test("lists only tiles that differ from the fill, chunk by chunk", () => {
		let layer = new TileLayer(70, 40, 0, 32);
		layer.set({ x: 65, y: 3 }, 2);
		layer.set({ x: 1, y: 1 }, 5);
		layer.set({ x: 2, y: 1 }, 5);
		layer.set({ x: 2, y: 1 }, 0);

		expect([...layer.nonFill()]).toEqual([
			{ point: { x: 1, y: 1 }, value: 5 },
			{ point: { x: 65, y: 3 }, value: 2 },
		]);
	});
});
