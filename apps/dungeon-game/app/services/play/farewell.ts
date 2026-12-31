/**
 * Gathers what the last screen of an only life shows: the character as they fell, with what they held, on a
 * piece of the floor where it happened. All of it is still at hand after the playthrough is erased.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, wrap } from "@sdxc/result";

import type { Look } from "~/app/services/game/look";
import type { Gear, GodId } from "~/app/services/game/types";
import type { Arms } from "~/resources/art/artwork";
import type { Plate } from "~/resources/art/bitmap";
import type { Belonging, FarewellPictures } from "~/resources/art/farewell/scene";
import type { Tilesheet } from "~/resources/art/room";
import type { Picture } from "~/resources/art/sprite";

import { detailedOf } from "~/resources/art/bitmap";
import { CANDLE, drawDeparted, FLOWERS, GRAVESTONE } from "~/resources/art/farewell/pieces";
import { FRAME } from "~/resources/art/farewell/scene";
import { KEEPER } from "~/resources/art/keeper";
import { layRoom } from "~/resources/art/layout";
import { TILE } from "~/resources/art/sketch";
import { DETAIL, showPixels } from "~/resources/art/sprite";
import { gather } from "~/resources/art/town/pictures";

import type { Play } from "./play";

import { outfitOf } from "./outfit";
import { belongingsOf } from "./render/arms";

/** What the scene is put together from. */
export interface FarewellStage {
	look: Look;
	gear: Gear;
	god: GodId | null;
	seed: number;
	floor: number;
	arms: Arms;
	/** The stone of the floor where they fell, and the color of its dark. */
	sheet: Tilesheet;
	night: string;
}

/** The dark of a floor whose own look is not painted. */
const NIGHT = "#06050f";

/** The piece of floor, in tiles: wide enough for any screen, with the far wall behind the grave. */
const HALL = { columns: 40, wall: 8, floor: 10 } as const;

/** Where the body lies in it, in pixels: between two posts of the wall, and before it. */
const SPOT = { x: 20 * TILE, y: HALL.wall * TILE + 54 } as const;

/** Where what the character held lies, from the body, in the order it is laid. */
const PLACES = {
	weapons: [
		{ x: 10, y: 8, turn: Math.PI / 2 },
		{ x: 2, y: 20, turn: Math.PI / 2 },
	],
	others: [
		{ x: 44, y: -12, turn: 0 },
		{ x: 64, y: -8, turn: 0 },
	],
} as const;

/** How the scene takes a page. */
export interface Span {
	/** The size of a pixel of its drawings, in CSS pixels: whole pixels of the device. */
	pixel: number;
	/** The size of the canvas in those pixels, and where the frame of the scene goes in it. */
	size: { width: number; height: number };
	corner: { x: number; y: number };
}

/** Makes the scene as large as its room on the page lets it be, standing at the foot of that room. */
export function spanOf(
	page: Pick<DOMRect, "left" | "top" | "width" | "height">,
	room: Pick<DOMRect, "left" | "top" | "width" | "height">,
	density: number = window.devicePixelRatio,
): Span {
	let fits = Math.min(room.width / FRAME.width, room.height / FRAME.height);
	let pixel = Math.max(1, Math.floor(fits * density)) / density;
	return {
		pixel,
		size: { width: Math.ceil(page.width / pixel), height: Math.ceil(page.height / pixel) },
		corner: {
			x: Math.round((room.left - page.left + room.width / 2) / pixel - FRAME.width / 2),
			y: Math.round((room.top - page.top + room.height) / pixel - FRAME.height),
		},
	};
}

/** The stage of the life that ended on this page, or null while its drawings are missing. */
export function stageOf({
	engine,
	playthrough,
}: Pick<Play, "engine" | "playthrough">): FarewellStage | null {
	let { artwork, look } = playthrough;
	if (artwork === null) return null;
	let { floor, progress, room, seed } = engine;
	let stratum = room.world === undefined ? null : artwork.stratumOf(room.world, floor);
	return {
		look,
		gear: progress.gear,
		god: progress.god,
		seed,
		floor,
		arms: artwork.arms,
		sheet: stratum?.sheet ?? artwork.roomOf(room, { place: engine.place, floor }).sheet,
		night: stratum?.night.color ?? NIGHT,
	};
}

/** Puts the piece of floor together from the tiles of the place. */
function layGround({ floor, seed, sheet }: FarewellStage): FarewellPictures["ground"] {
	let rows = HALL.wall + HALL.floor;
	let tiles = Array.from({ length: rows }, (_, row) =>
		(row < HALL.wall ? "#" : ".").repeat(HALL.columns),
	);
	let { ground } = layRoom({ id: 0, tiles }, { place: "floor", seed, floor });
	let to = { x: (HALL.columns * TILE) / DETAIL, y: (rows * TILE) / DETAIL };
	return { picture: gather(sheet, ground, { x: 0, y: 0 }, to), ...SPOT };
}

/** Lays what the character held around them. */
function layBelongings({ arms, gear }: FarewellStage): Belonging[] {
	let { others, weapons } = belongingsOf(arms, gear);
	let lay = (pictures: Picture[], places: ReadonlyArray<Omit<Belonging, "picture">>) =>
		pictures.slice(0, places.length).map((picture, index) => ({ picture, ...places[index]! }));
	return [...lay(others, PLACES.others), ...lay(weapons, PLACES.weapons)];
}

/** Draws everything the scene needs, or null when the browser cannot. */
export async function drawFarewellPictures(stage: FarewellStage): Promise<FarewellPictures | null> {
	let { body, spirit } = drawDeparted(stage.look, outfitOf(stage.gear));
	let flames = CANDLE.frames.map((moment) => CANDLE.frame(moment));
	let candle = flames.map((bitmap): Plate => ({ bitmap, detail: 2 }));
	let pieces: Plate[] = [body, spirit, GRAVESTONE, FLOWERS, ...candle];
	let drawn = pieces.map((piece) => wrap(() => showPixels(detailedOf(piece).toImage())));
	let pictures: Picture[] = [];
	for (let one of drawn) {
		if (isFailure(one)) return null;
		pictures.push(one.data);
	}
	let [lying, risen, stone, flowers, ...candles] = pictures as [
		Picture,
		Picture,
		Picture,
		Picture,
		...Picture[],
	];
	return {
		ground: layGround(stage),
		stone,
		candles,
		flowers,
		body: lying,
		spirit: risen,
		belongings: layBelongings(stage),
		shade: KEEPER.picture(1, 1),
	};
}
