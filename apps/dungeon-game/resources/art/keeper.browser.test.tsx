/**
 * What the game draws comes back by itself after the browser empties every canvas, the way Safari does when
 * its graphics process ends: with no event, and with the page never hidden.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";

import { unwrap } from "@sdxc/result";
import { render } from "remix/component/test";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import type { Brush } from "~/app/services/play/render/scene";

import { DEFAULT_LOOK } from "~/app/services/game/look";
import { drawGhost } from "~/app/services/play/render/ghost";
import { toned } from "~/app/services/play/render/studio";
import { Figure } from "~/resources/components/game/figure";
import { LevelScreen } from "~/resources/components/game/screens/level";

import { createWardrobe } from "./artwork";
import { Keeper, KEEPER } from "./keeper";
import { pack } from "./packing";
import { renderLight, Tilesheet } from "./room";
import { drawGrid, showPixels } from "./sprite";
import { drawn } from "./tileset";
import { gather } from "./town/pictures";

/** Every canvas made in this file, the ones nobody else can reach included. */
const MADE: HTMLCanvasElement[] = [];

beforeEach(() => {
	let create = document.createElement.bind(document);
	vi.spyOn(document, "createElement").mockImplementation((name: string) => {
		let element = create(name);
		if (element instanceof HTMLCanvasElement) MADE.push(element);
		return element;
	});
});

afterEach(() => {
	vi.restoreAllMocks();
});

/** Empties a canvas, which setting its size does even when it stays the same. */
function empty(canvas: HTMLCanvasElement): void {
	let { width } = canvas;
	canvas.width = width;
}

/** Empties every canvas, as the browser would. */
function lose(): void {
	for (let canvas of MADE) empty(canvas);
}

/** The pixels of a canvas. */
function pixelsOf(canvas: HTMLCanvasElement): Uint8ClampedArray {
	return canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height).data;
}

/** Whether something is painted on a canvas. */
function isPainted(canvas: HTMLCanvasElement): boolean {
	return pixelsOf(canvas).some((part) => part !== 0);
}

/** Checks that canvases lose what they show and that a look gives back exactly the same. */
function expectBack(keeper: Keeper, canvases: ReadonlyArray<HTMLCanvasElement>): void {
	let before = canvases.map(pixelsOf);
	expect(canvases.every(isPainted)).toBe(true);
	keeper.look(10_000);
	lose();
	expect(canvases.some(isPainted)).toBe(false);
	keeper.look(12_000);
	expect(canvases.map(pixelsOf)).toEqual(before);
}

test("brings back a drawing, its tones, a light, and what is put together from tiles", async () => {
	let keeper = new Keeper();
	keeper.picture(1, 1);
	let figure = unwrap(await drawGrid(["ab", ".a"], { a: "#ff0000", b: "#00ff00" }));
	let flash = toned(figure, "flash");
	let light = await renderLight([[4, 0.5]], "#58c8ff");
	let row = "a".repeat(32);
	let stone = drawn(
		Array.from({ length: 32 }, () => row),
		{ a: "#8080a0" },
	);
	let sheet = await Tilesheet.create({ stone });
	let wall = gather(sheet, [{ tile: "stone", x: 0, y: 0 }], { x: 0, y: 0 }, { x: 32, y: 16 });
	expectBack(KEEPER, [figure, flash, light, wall]);
});

test("paints a drawing from the numbers that arrive, and later from the copy packed with them", () => {
	let data = new Uint8ClampedArray([255, 0, 0, 255, 0, 255, 0, 255]);
	let packed = pack({ data, width: 2, height: 1 });
	let faded = { ...packed, colors: packed.colors.map(() => 0xffff0000) };
	let picture = showPixels({ data, width: 2, height: 1, packed: faded });
	expect(pixelsOf(picture)).toEqual(data);
	KEEPER.restore();
	expect([...pixelsOf(picture)]).toEqual([0, 0, 255, 255, 0, 0, 255, 255]);
});

test("brings back a screen's own canvas after the drawings it copies from", async () => {
	let { armored } = await createWardrobe(DEFAULT_LOOK);
	let { container } = render(<Figure pictures={armored} facing="down" scale={1} />);
	let canvas = container.querySelector("canvas")!;
	MADE.push(canvas);
	await vi.waitFor(() => expect(isPainted(canvas)).toBe(true));
	expectBack(KEEPER, [canvas]);
});

test("goes on with the scene of a new level, whose canvas nobody sees being emptied", async () => {
	let hero = unwrap(await drawGrid(Array(20).fill("a".repeat(16)), { a: "#00ff00" }));
	let { container } = render(
		<LevelScreen
			id="level"
			t={((key: string) => key) as I18n["t"]}
			god="tyr"
			level={2}
			floor={5}
			isLast={false}
			hero={hero}
		/>,
	);
	let [screen, canvas] = [container.querySelector("dialog")!, container.querySelector("canvas")!];
	MADE.push(canvas);
	screen.show();
	let showsHero = (): boolean => {
		if (canvas.width === 0 || canvas.height === 0) return false;
		let data = pixelsOf(canvas);
		return data.some((green, index) => {
			let [red, blue] = [data[index - 1] ?? 255, data[index + 1] ?? 255];
			return index % 4 === 1 && green > red + 60 && green > blue + 60;
		});
	};
	await vi.waitFor(() => expect(showsHero()).toBe(true));
	KEEPER.look(30_000);
	lose();
	await new Promise((resolve) => setTimeout(resolve, 100));
	expect(showsHero()).toBe(false);
	KEEPER.look(32_000);
	await vi.waitFor(() => expect(showsHero()).toBe(true));
});

test("draws an illusion in its colors after the canvases it works on are lost", async () => {
	let page = document.createElement("canvas");
	let brush = { context: page.getContext("2d")! } as Brush;
	let ghost = { edge: "#ffffff", wash: "#0000ff", strength: 1, opacity: 1 };
	let conjure = (): Uint8ClampedArray => {
		empty(page);
		drawGhost(brush, { x: 60, y: 74 }, ghost, ({ context }) => {
			context.fillStyle = "#ff0000";
			context.fillRect(56, 60, 8, 8);
		});
		return pixelsOf(page);
	};
	let before = conjure();
	KEEPER.look(20_000);
	lose();
	KEEPER.look(22_000);
	expect(conjure()).toEqual(before);
});

test("looks once a second while the game is on screen, and at once when the page was away", () => {
	let keeper = new Keeper();
	let paint = vi.fn<() => void>();
	keeper.picture(2, 2, paint);
	keeper.look(1000);
	expect(paint).toHaveBeenCalledTimes(1);

	lose();
	for (let now = 1016; now < 2000; now += 16) keeper.look(now);
	expect(paint).toHaveBeenCalledTimes(1);
	keeper.look(2000);
	expect(paint).toHaveBeenCalledTimes(2);

	lose();
	keeper.look(2500);
	expect(paint).toHaveBeenCalledTimes(3);
	keeper.look(9000);
	expect(paint).toHaveBeenCalledTimes(3);
});

test("waits for a browser that gives canvases back by turns, and then paints once", () => {
	let keeper = new Keeper();
	let paint = vi.fn<() => void>();
	let pictures = Array.from({ length: 3 }, () => keeper.picture(2, 2, paint));
	keeper.look(1000);
	lose();
	for (let [turn, picture] of pictures.entries()) {
		picture.dispatchEvent(new Event("contextrestored"));
		keeper.look(1016 + turn * 100);
	}
	keeper.look(1300);
	expect(paint).toHaveBeenCalledTimes(3);
	keeper.look(1380);
	keeper.look(1396);
	expect(paint).toHaveBeenCalledTimes(6);
});

test("leaves a canvas alone while the browser still has to give it back", () => {
	let keeper = new Keeper();
	let paint = vi.fn<() => void>();
	let context = keeper.picture(2, 2, paint).getContext("2d")!;
	let isLost = vi.spyOn(context, "isContextLost").mockReturnValue(true);
	keeper.restore();
	expect(paint).toHaveBeenCalledTimes(1);
	isLost.mockReturnValue(false);
	keeper.restore();
	expect(paint).toHaveBeenCalledTimes(2);
});

test("starts each painting with the settings of a new context", () => {
	let keeper = new Keeper();
	let seen: unknown[] = [];
	keeper.picture(4, 4, (context) => {
		let { fillStyle, globalAlpha, imageSmoothingEnabled } = context;
		seen.push({ fillStyle, globalAlpha, imageSmoothingEnabled, turn: context.getTransform().a });
		Object.assign(context, { fillStyle: "#ff0000", globalAlpha: 0.2 });
		context.imageSmoothingEnabled = false;
		context.scale(2, 2);
	});
	keeper.restore();
	expect(seen).toEqual([seen[0], seen[0]]);
});

test("keeps one painting for a canvas that is handed over again, the last one", () => {
	let keeper = new Keeper();
	let [first, last] = [vi.fn<() => void>(), vi.fn<() => void>()];
	let canvas = document.createElement("canvas");
	keeper.view(canvas, first);
	keeper.view(canvas, last);
	expect(keeper.size).toBe(1);
	keeper.restore();
	expect(first).not.toHaveBeenCalled();
	expect(last).toHaveBeenCalledTimes(1);
});
