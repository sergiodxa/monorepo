/**
 * What the screen can count on: every picture the contract can ask for is in its sheet, the ground joins
 * without gaps, and the same build always draws the same pixels.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { Bitmap } from "@sdxc/pixel-art";
import { decode } from "@sdxc/png/decode";
import { unwrap } from "@sdxc/result";
import { beforeAll, describe, expect, test } from "vitest";

import type { ClassId, Direction, FigureId, PieceId, Pose } from "~/app/services/game/types";

import type { SheetId } from "./atlas";
import type { Art, Picture } from "./types";

import { createArt } from "./art";
import { FRAMES } from "./atlas/frames";
import { drawPose } from "./catalog";
import { ICONS, ICON_SIZE } from "./icons";
import { PATTERN, STONES, floor, rock } from "./stone";
import { TILE_HEIGHT, TILE_WIDTH } from "./types";

const CLASSES: Record<ClassId, true> = { warrior: true, mage: true, thief: true, cleric: true };
const FIGURES: Record<FigureId, true> = { goblin: true, skeleton: true, troll: true, ...CLASSES };
const PIECES: Record<PieceId, true> = { chest: true, nest: true, spikes: true, sticky: true };
const POSES: Record<Pose, true> = { stand: true, walk: true, attack: true, hurt: true, work: true };
const DIRECTIONS: Record<Direction, true> = { "x+": true, "x-": true, "y+": true, "y-": true };

function keys<Key extends string>(record: Record<Key, true>): Key[] {
	return Object.keys(record) as Key[];
}

/** The kept sheets, decoded. Node has no images, so their pixels stand in for them. */
let sheets: Record<string, { width: number; height: number; data: Uint8ClampedArray }> = {};
let art: Art;

beforeAll(async () => {
	for (let id of ["dungeon", ...keys(FIGURES)]) {
		let file = await readFile(join(import.meta.dirname, "atlas", `${id}.png`));
		sheets[id] = unwrap(await decode(new Uint8Array(file)).image());
	}
	art = createArt(sheets as unknown as Record<SheetId, CanvasImageSource>);
});

/** The alpha values inside a picture; it fails when the picture leaves its sheet. */
function alphas(picture: Picture): Set<number> {
	let sheet = picture.image as unknown as Bitmap.Pixels;
	expect(picture.x + picture.width).toBeLessThanOrEqual(sheet.width);
	expect(picture.y + picture.height).toBeLessThanOrEqual(sheet.height);
	let found = new Set<number>();
	for (let y = picture.y; y < picture.y + picture.height; y += 1) {
		for (let x = picture.x; x < picture.x + picture.width; x += 1) {
			found.add(sheet.data[(y * sheet.width + x) * 4 + 3] ?? 0);
		}
	}
	return found;
}

describe("the pictures", () => {
	test("show every figure in every pose and direction, with hard edges", () => {
		for (let id of keys(FIGURES)) {
			for (let pose of keys(POSES)) {
				for (let direction of keys(DIRECTIONS)) {
					let count = FRAMES.figures[id][pose][direction].length;
					expect(count, `${id} ${pose} ${direction}`).toBeGreaterThan(1);
					for (let frame = 0; frame < count; frame += 1) {
						let found = alphas(art.figure(id, pose, direction, frame));
						expect([...found].toSorted((a, b) => a - b)).toEqual([0, 255]);
					}
				}
			}
		}
	});

	test("show everything that is on a tile", () => {
		let pictures = [
			art.entrance(),
			art.stairs("down"),
			art.stairs("up"),
			art.belongings("gold"),
			art.belongings("gear"),
			...keys(PIECES).flatMap((id) => [art.piece(id, "ready"), art.piece(id, "spent")]),
			...keys(CLASSES).map((id) => art.anima(id, 0)),
			...(["tall", "low", "buried"] as const).map((height) => art.rock(0, 0, height)),
			art.floor(0, 0),
		];
		for (let picture of pictures) expect([...alphas(picture)]).toContain(255);
		expect(new Set(pictures).size).toBe(pictures.length);
	});

	test("go around for any whole number", () => {
		let count = FRAMES.figures.troll.walk["x+"].length;
		expect(art.figure("troll", "walk", "x+", count + 1)).toBe(art.figure("troll", "walk", "x+", 1));
		expect(art.figure("troll", "walk", "x+", -1)).toBe(
			art.figure("troll", "walk", "x+", count - 1),
		);
		expect(art.floor(-1, PATTERN)).toBe(art.floor(PATTERN - 1, 0));
		expect(art.anima("mage", 6000)).toBe(art.anima("mage", 0));
	});

	test("tell an empty core from one with a little éter, and a full one from the rest", () => {
		let looks = [0, 0.01, 0.3, 0.5, 0.7, 1].map((fullness) => art.core(fullness, 0));
		expect(new Set(looks).size).toBe(looks.length);
		expect(art.core(2, 0)).toBe(art.core(1, 0));
	});
});

describe("the signs of the panels", () => {
	test("are all the same square, with hard edges, and each is its own", () => {
		for (let id of ICONS) {
			let sign = art.icon(id);
			expect([sign.width, sign.height], id).toEqual([ICON_SIZE, ICON_SIZE]);
			expect(
				[...alphas(sign)].toSorted((a, b) => a - b),
				id,
			).toEqual([0, 255]);
		}
		let own = ICONS.filter((id) => id !== "groups");
		expect(new Set(own.map((id) => FRAMES.icons[id].join())).size).toBe(own.length);
	});
});

describe("the ground", () => {
	test("covers every pixel once when its tiles are side by side", () => {
		let kinds = [floor, (x: number, y: number) => rock(x, y, "buried")];
		for (let draw of kinds) {
			let times = new Map<string, number>();
			for (let y = 0; y < 3; y += 1) {
				for (let x = 0; x < 3; x += 1) {
					let tile = draw(x, y);
					for (let row = 0; row < tile.height; row += 1) {
						for (let column = 0; column < tile.width; column += 1) {
							if (tile.get(column, row) === null) continue;
							let place = [(x - y) * 32 + column, (x + y) * 16 + row].join();
							times.set(place, (times.get(place) ?? 0) + 1);
						}
					}
				}
			}
			expect(new Set(times.values())).toEqual(new Set([1]));
			expect(times.size).toBe((9 * TILE_WIDTH * TILE_HEIGHT) / 2);
		}
	});

	test("leaves no gap between a block of rock and the floor in front of it", () => {
		let ground = new Bitmap({ width: 160, height: 160, palettes: STONES });
		ground.stamp(rock(0, 0, "tall"), 80, 80);
		ground.stamp(floor(0, 1), 48, 96);
		ground.stamp(floor(1, 0), 112, 96);
		for (let x = 49; x < 111; x += 1) {
			let column = Array.from({ length: 160 }, (_, y) => ground.get(x, y) !== null);
			let inside = column.slice(column.indexOf(true), column.lastIndexOf(true));
			expect(inside).not.toContain(false);
		}
	});
});

test("the same pose is always drawn the same", () => {
	let draw = () => drawPose("goblin", "walk", "y+").map((drawing) => drawing.toJSON());
	expect(draw()).toEqual(draw());
});
