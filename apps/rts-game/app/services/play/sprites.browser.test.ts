/**
 * Paints sheets on real canvases: a browser that refuses one, what goes first, and how much is kept.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { afterEach, expect, test, vi } from "vitest";

import { MEDIEVAL } from "~/app/services/packs/medieval";

import { Sprites } from "./sprites";

const BLUE = "#3f78e0";

afterEach(() => vi.restoreAllMocks());

test("a canvas the browser refuses leaves the rest to be painted, and is tried again", async () => {
	let sprites = new Sprites(MEDIEVAL.looks);
	let draw = vi.spyOn(CanvasRenderingContext2D.prototype, "putImageData");
	draw.mockImplementationOnce(() => {
		throw new Error("no memory");
	});
	sprites.get("berries", BLUE);
	sprites.get("tree", BLUE);
	await sprites.work(0);
	await sprites.work(16);
	expect(sprites.get("tree", BLUE)).not.toBeNull();
	expect(sprites.get("berries", BLUE)).toBeNull();
	await sprites.work(3000);
	expect(sprites.get("berries", BLUE)).not.toBeNull();
});

test("what is on the map is painted before the pictures of the buttons", async () => {
	let sprites = new Sprites(MEDIEVAL.looks);
	sprites.icon("barracks", BLUE);
	sprites.icon("house", BLUE);
	sprites.get("house", BLUE);
	await sprites.work(0);
	expect(sprites.get("house", BLUE)).not.toBeNull();
	expect(sprites.get("barracks", BLUE, "later")).toBeNull();
});

test("sheets nobody draws make room for new ones, and the ones in use stay", async () => {
	let sprites = new Sprites(MEDIEVAL.looks, 1);
	for (let [now, look] of [
		[0, "tree"],
		[10, "berries"],
	] as const) {
		sprites.get(look, BLUE);
		await sprites.work(now);
	}
	expect(sprites.get("tree", BLUE)).not.toBeNull();
	await sprites.work(8000);
	expect(sprites.get("tree", BLUE)).not.toBeNull();
	sprites.get("stone-mine", BLUE);
	await sprites.work(8001);
	expect(sprites.get("tree", BLUE)).not.toBeNull();
	expect(sprites.get("stone-mine", BLUE)).not.toBeNull();
	expect(sprites.get("berries", BLUE)).toBeNull();
});
