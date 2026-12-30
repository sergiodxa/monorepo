/**
 * What the dark leaves to be seen, measured over a white picture: nothing is hidden in a safe zone, a floor
 * city keeps a soft shadow, and what changes how far the character sees changes neither.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test, vi } from "vitest";

import type { FoeSpecies } from "~/app/services/game/types";

import { Game, newProgress, TRAVEL_TIME } from "~/app/services/game/engine";
import { sizeOf } from "~/app/services/game/floor";
import { createFoe } from "~/app/services/game/foes/create";
import { mindOf } from "~/app/services/game/foes/mind";
import { KINGS } from "~/app/services/game/kings/kinds";
import { VEIN_GLOW } from "~/app/services/game/world/balance";
import { leave } from "~/app/services/game/world/leavings";
import { rouseLight } from "~/app/services/game/world/lit";
import { createArtwork } from "~/resources/art/artwork";
import { HEADS } from "~/resources/art/creatures/heads";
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
	let scene = {
		artwork: await ARTWORK,
		game,
		time: 0,
		tricks: null,
		effects: { calm: false },
	} as unknown as Scene;
	paintAhead(scene.artwork, game);
	await vi.waitUntil(() => isPainted(scene), 20_000);
	return scene;
}

/** The room with its dark over a white picture. */
function darkened(scene: Scene): CanvasRenderingContext2D {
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
	return context;
}

/** How bright the darkest point of the room is, from 0 to 255. */
function darkestOf(scene: Scene): number {
	let context = darkened(scene);
	let { data } = context.getImageData(0, 0, context.canvas.width, context.canvas.height);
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
	expect(darkestOf(await arriveAt(3))).toBeLessThan(60);
});

/** How bright the brightest point of a vein of crystal far from the character is, at a moment. */
async function crystalOn(floor: number) {
	let scene = await arriveAt(floor);
	let { room } = scene.game;
	let id = scene.game.rooms.findIndex(({ world }) => world?.kind === "combat");
	Object.assign(scene.game, { current: id });
	room = scene.game.room;
	Object.assign(room, { foes: [], fixtures: [] });
	await vi.waitUntil(() => isPainted(scene), 20_000);
	Object.assign(scene.game.hero, { x: 160, y: 170 });
	let { from, to } = scene.artwork.roomOf(room, scene.game).world!.crystals[0]!;
	let size = [(to.x - from.x) * DETAIL, (to.y - from.y) * DETAIL] as const;
	return (time: number, calm = false): number => {
		let now = { ...scene, time, effects: { calm } } as unknown as Scene;
		let { data } = darkened(now).getImageData(from.x * DETAIL, from.y * DETAIL, ...size);
		return data.reduce((most, value, at) => (at % 4 === 1 ? Math.max(most, value) : most), 0);
	};
}

test("lights the crystal in the walls from afar, more the deeper, and never like a signal", async () => {
	let [first, middle, deep] = [await crystalOn(3), await crystalOn(32), await crystalOn(56)];
	let top = VEIN_GLOW.turn / 2;

	expect(first(top)).toBeLessThan(middle(top) - 40);
	expect(middle(top)).toBeLessThan(deep(top) - 20);
	expect(deep(0)).toBeGreaterThan(100);
	expect(deep(0)).toBeLessThan(deep(top));
	expect(deep(0, true)).toBe(deep(top, true));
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

	expect(entering(0)).toBeLessThan(60);
	expect(entering(0.6)).toBeGreaterThan(entering(0.3));
	expect(entering(1)).toBe(255);
});

test.each(KINGS)(
	"shows the crown of the %s far from the character, and little around it",
	async (species) => {
		let scene = await arriveAt(3);
		let { room } = scene.game;
		room.fixtures = [];
		Object.assign(scene.game.hero, { x: 40, y: 200 });
		let king = createFoe(1, species, { x: 240, y: 110 }, { floor: 3 });
		let brightAt = (x: number, y: number) =>
			darkened(scene).getImageData(x * DETAIL, y * DETAIL, 1, 1).data[1]!;
		let crown = { x: king.x, y: king.y - HEADS[species] + 6 };
		let dark = brightAt(crown.x, crown.y);
		room.foes = [king];

		expect(dark).toBeLessThan(60);
		expect(brightAt(crown.x, crown.y)).toBeGreaterThan(dark + 90);
		expect(brightAt(crown.x - 70, crown.y)).toBeLessThan(60);
	},
);

/** A monster on its own at the far side of a camp, and how bright the room is at a point from its feet. */
async function besides(species: FoeSpecies) {
	let scene = await arriveAt(3);
	let { room } = scene.game;
	room.fixtures = [];
	Object.assign(scene.game.hero, { x: 30, y: 220 });
	let foe = createFoe(1, species, { x: 210, y: 180 }, { floor: 3 });
	let brightAt = (x: number, y: number) =>
		darkened(scene).getImageData((foe.x + x) * DETAIL, (foe.y + y) * DETAIL, 1, 1).data[1]!;
	return { brightAt, foe, scene, show: () => (room.foes = [foe]) };
}

test.each([
	["fafnir", 70, 110],
	["typhon", 78, 112],
	["leviathan", 100, 90],
	["lindorm", 56, 118],
	["nidhogg", 86, 92],
	["ladon", 70, 122],
	["red-dragon", 70, 110],
	["black-dragon", 70, 110],
	["hydra", 38, 56],
	["cerberus", 28, 42],
	["greater-demon", 26, 54],
] as const)(
	"lights the whole body of a %s, and nothing far from it",
	async (species, aside, up) => {
		let { brightAt, foe, show } = await besides(species);
		expect(brightAt(-aside, -up / 2)).toBeLessThan(60);
		show();

		let body = [
			[0, -4],
			[0, -up],
			[-aside, -up / 2],
			[aside, -up / 2],
		] as const;
		for (let [x, y] of body) expect(brightAt(x, y), `${x}, ${y}`).toBeGreaterThan(200);
		expect(brightAt(-aside * 1.9, -up)).toBeLessThan(60);

		foe.x -= 20;
		expect(brightAt(0, -up / 2)).toBeGreaterThan(200);
	},
);

test("leaves in the dark a dragon out of reach, a black one in its shade, and a small foe", async () => {
	let { brightAt, foe, scene, show } = await besides("black-dragon");
	show();
	expect(brightAt(0, -60)).toBeGreaterThan(200);
	mindOf(foe).hidden = true;
	expect(brightAt(0, -60)).toBeLessThan(60);
	mindOf(foe).hidden = false;
	leave(scene.game.room, { kind: "shade", x: foe.x, y: foe.y, radius: 30, lasts: 9 });
	expect(brightAt(0, -60)).toBeLessThan(60);

	let small = await besides("red-whelp");
	small.show();
	expect(small.brightAt(0, -12)).toBeLessThan(60);
});

test("lights the room of a boss up little by little once it sees the character", async () => {
	let scene = await arriveAt(14);
	let { game } = scene;
	Object.assign(game, { current: game.rooms.findIndex(({ world }) => world?.kind === "boss") });
	await vi.waitUntil(() => isPainted(scene), 20_000);
	Object.assign(game.hero, { x: 40, y: 200 });
	let boss = createFoe(1, "fenrir", { x: 160, y: 80 }, { floor: 14 });
	Object.assign(game.room, { foes: [boss], fixtures: [] });
	let at = (time: number) => {
		let { data } = darkened({ ...scene, time }).getImageData(280 * DETAIL, 170 * DETAIL, 1, 1);
		return data[1]!;
	};
	expect(at(0)).toBeLessThan(60);

	boss.action = { kind: "hunt", time: 0 };
	rouseLight(game.room);
	let [begun, later, whole] = [at(0.1), at(0.4), at(3)];
	expect(begun).toBeLessThan(later);
	expect(later).toBeLessThan(whole);
	expect(whole).toBeGreaterThan(140);

	mindOf(boss).hidden = true;
	expect(at(4.5)).toBeLessThan(60);
});

test("has the light of the character move like a flame, and stay still with less motion", async () => {
	let scene = await arriveAt(3);
	let { game } = scene;
	Object.assign(game, { current: game.rooms.findIndex(({ world }) => world?.kind === "combat") });
	await vi.waitUntil(() => isPainted(scene), 20_000);
	Object.assign(game.room, { foes: [], fixtures: [], crystals: [] });
	Object.assign(game.hero, { x: 160, y: 160 });
	let around = (time: number, calm: boolean) => {
		let now = { ...scene, time, effects: { calm } } as unknown as Scene;
		return darkened(now).getImageData(60 * DETAIL, 80 * DETAIL, 200 * DETAIL, 100 * DETAIL).data;
	};
	let differs = (one: Uint8ClampedArray, other: Uint8ClampedArray) =>
		one.some((value, at) => value !== other[at]);

	expect(differs(around(0, false), around(0.5, false))).toBe(true);
	expect(differs(around(0, true), around(0.5, true))).toBe(false);
});
