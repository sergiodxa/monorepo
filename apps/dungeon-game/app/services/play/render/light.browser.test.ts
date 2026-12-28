/**
 * What the dark leaves to be seen, measured over a white picture: nothing is hidden in a safe zone, a floor
 * city keeps a soft shadow, and what changes how far the character sees changes neither.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test, vi } from "vitest";

import { Game, newProgress, TRAVEL_TIME } from "~/app/services/game/engine";
import { sizeOf } from "~/app/services/game/floor";
import { createArtwork } from "~/resources/art/artwork";
import { DETAIL } from "~/resources/art/sprite";

import type { Brush, Scene } from "./scene";

import { drawDark } from "./light";
import { isPainted, paintAhead } from "./world";

const SEED = 5;

const ARTWORK = createArtwork(SEED);

/** A canvas of the size of a window in units. */
function canvasOf(width: number, height: number): CanvasRenderingContext2D {
	let canvas = document.createElement("canvas");
	canvas.width = width * DETAIL;
	canvas.height = height * DETAIL;
	return canvas.getContext("2d", { willReadFrequently: true })!;
}

/** A game that has just come down to a floor, with its room ready to be drawn. */
async function arriveAt(floor: number): Promise<Scene> {
	let game = new Game(SEED, { ...newProgress(), registered: true, god: "tyr", deepest: floor });
	game.travelTo(floor);
	game.people = [];
	let scene = { artwork: await ARTWORK, game, time: 0 } as unknown as Scene;
	paintAhead(scene.artwork, game);
	await vi.waitUntil(() => isPainted(scene), 20_000);
	return scene;
}

/** How bright the darkest point of the room is once the dark is over a white picture, from 0 to 255. */
function darkestOf(scene: Scene): number {
	let { room } = scene.game;
	let { columns, rows } = sizeOf(room);
	let [width, height] = [columns * 16, rows * 16];
	let context = canvasOf(width, height);
	context.fillStyle = "#fff";
	context.fillRect(0, 0, width * DETAIL, height * DETAIL);
	context.scale(DETAIL, DETAIL);
	let night = canvasOf(width + 16, height + 16);
	let brush: Brush = {
		context,
		night,
		size: { width, height, visible: width, pixel: 1 },
		isGiant: false,
	};
	let sight = { room, picture: scene.artwork.roomOf(room, scene.game), x: 0, y: 0 };
	drawDark(brush, scene, { x: 0, y: 0 }, [sight]);
	let { data } = context.getImageData(0, 0, width * DETAIL, height * DETAIL);
	let darkest = 255;
	for (let at = 0; at < data.length; at += 4) darkest = Math.min(darkest, data[at + 1]!);
	return darkest;
}

test.each([5, 10, 20, 35, 50])("hides nothing of the safe zone on floor %i", async (floor) => {
	expect(darkestOf(await arriveAt(floor))).toBe(255);
});

test.each([15, 30, 45, 60])("leaves a soft shadow in the city on floor %i", async (floor) => {
	let darkest = darkestOf(await arriveAt(floor));

	expect(darkest).toBeLessThan(255);
	expect(darkest).toBeGreaterThan(150);
});

test("keeps the dark of a camp far from its fire", async () => {
	expect(darkestOf(await arriveAt(3))).toBeLessThan(40);
});

test("lights a safe zone the same for a character who sees nothing", async () => {
	let scene = await arriveAt(5);
	vi.spyOn(scene.game, "conditions", "get").mockReturnValue({
		...scene.game.conditions,
		sight: 0,
	});

	expect(darkestOf(scene)).toBe(255);
});

test("lights a safe zone up while the character walks into it", async () => {
	let scene = await arriveAt(5);
	let from = scene.game.room.id + 1;
	let entering = (share: number) => {
		scene.game.travel = { from, side: "left", time: TRAVEL_TIME * share } as Game["travel"];
		return darkestOf(scene);
	};

	expect(entering(0)).toBeLessThan(40);
	expect(entering(0.6)).toBeGreaterThan(entering(0.3));
	expect(entering(1)).toBe(255);
});
