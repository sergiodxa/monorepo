/**
 * Renders what the game draws: tiles, lights, foes and items once, the character whenever its look
 * changes, and each room from the tiles the first time it is seen.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Canvas } from "@sdxc/raster";
import { unwrap } from "@sdxc/result";

import type { Look } from "~/app/services/game/look";
import type { GearMaterials, GodId, Room } from "~/app/services/game/types";

import { SCREEN } from "~/app/services/game/floor";

import type { FoeCoat } from "./foe";
import type { Outfit, Pose, View } from "./hero";
import type { Interior } from "./interior/layout";
import type { Trade } from "./interior/tiles";
import type { Drawing } from "./item";
import type { Place } from "./layout";
import type { PersonId, PersonPictures } from "./people";
import type { RoomPicture } from "./room";
import type { Palette, Picture } from "./sprite";
import type { TownLightKind } from "./town/lights";
import type { TownPicture } from "./town/pictures";

import { FLAMES_BEFORE, FLAMES_BEHIND } from "./fire";
import {
	BAT_FRAMES,
	BAT_PALETTES,
	FLASH,
	FOE_PALETTES,
	GUARD_FRAMES,
	SKELETON_FRAMES,
} from "./foe";
import { SHIELDS, SWORDS } from "./gear";
import { GOD_STATUES, UNCARVED } from "./gods";
import { heroFrames, heroPalette } from "./hero";
import { furnish } from "./home";
import { CHURCH_PALETTE, SUNBEAM_COLORS } from "./interior/church";
import { INTERIOR_PALETTES } from "./interior/colors";
import { layChurch, layInterior } from "./interior/layout";
import { INTERIOR_TILES } from "./interior/tiles";
import * as items from "./item";
import { renderPeople } from "./people";
import { assembleRoom, assembleSurroundings, renderLight, Tilesheet } from "./room";
import { DETAIL, drawGrid, enlarge, toPicture } from "./sprite";
import * as stairs from "./stairs";
import { DUNGEON_PALETTES, DUNGEON_TILES, HOME_PALETTE, HOME_TILES } from "./tiles";
import { TOWN_LIGHTS } from "./town/lights";
import { TOWN_PALETTE } from "./town/palette";
import { assembleTown, createTownSheet } from "./town/pictures";

/** Every frame of a character, ready to draw. */
export type HeroPictures = Readonly<Record<Pose, Readonly<Record<View, Picture[]>>>>;

/** A character whole, with the armor broken, and in one flat color for the instant of a hit. */
export interface Wardrobe {
	armored: HeroPictures;
	bare: HeroPictures;
	flash: HeroPictures;
}

/**
 * Renders a grid that belongs to the game's own art, which is known to be well formed. Figures and
 * what they carry are drawn at one pixel a unit and enlarged; the scenery comes at full detail.
 */
async function render({ detail, grid, palette }: Drawing): Promise<Picture> {
	return unwrap(await drawGrid(detail === 2 ? grid : enlarge(grid), palette));
}

/** Renders every frame of a character. */
async function renderHero(look: Look, outfit: Outfit, palette: Palette): Promise<HeroPictures> {
	let frames = heroFrames(look, outfit);
	let poses = Object.entries(frames).map(async ([pose, views]) => {
		let sides = Object.entries(views).map(async ([view, grids]) => [
			view,
			await Promise.all(grids.map((grid) => render({ grid, palette }))),
		]);
		return [pose, Object.fromEntries(await Promise.all(sides))];
	});
	return Object.fromEntries(await Promise.all(poses)) as HeroPictures;
}

/** Renders a character from its look and what its armor is made of. The boots match the armor. */
export async function createWardrobe(
	look: Look,
	armor: GearMaterials["armor"] = "leather",
): Promise<Wardrobe> {
	let outfit: Outfit = { head: null, body: armor, feet: armor };
	let broken: Outfit = { head: null, body: null, feet: "leather" };
	let white = Object.fromEntries(
		Object.keys(heroPalette(look, outfit)).map((key) => [key, "#ffffff"]),
	);
	let [armored, bare, flash] = await Promise.all([
		renderHero(look, outfit, heroPalette(look, outfit)),
		renderHero(look, broken, heroPalette(look, broken)),
		renderHero(look, outfit, white),
	]);
	return { armored, bare, flash };
}

/** How many floors share a set of colors before the next one. */
const FLOORS_PER_PALETTE = 3;

/** The frames of a species in each of its colors, and in white for the instant of a hit. */
export type FoePictures = Readonly<Record<FoeCoat | "flash", Picture[]>>;

/** The lights of the dungeon: the ones that open the dark, and the colors they leave on the stone. */
export interface Lights {
	/** What the character sees around them. */
	hero: Picture;
	crystal: Picture;
	fire: Picture;
	embers: Picture;
	crystalGlow: Picture;
	fireGlow: Picture;
	embersGlow: Picture;
	/** The lights of the town, each in its color, which add to the light of the sky. */
	town: Readonly<Record<TownLightKind, Picture>>;
}

/**
 * How far the character sees: whole past the distance the closest foes attack from, then darker by
 * steps. The archer attacks from further away, so its warning is what shows.
 */
const SIGHT = [
	[76, 1],
	[84, 0.78],
	[92, 0.5],
	[100, 0.24],
] as const;

/** The rooms of the buildings that can be entered: the furniture of each, and the sheet it is drawn from. */
export interface Interiors {
	sheet: Tilesheet;
	rooms: Readonly<Record<Trade | "church", Interior>>;
}

/** Everything that stays the same during a playthrough, and the rooms as they are needed. */
export interface Artwork {
	/** The picture of a room, put together the first time and kept for as long as the room exists. */
	roomOf: (room: Room, place: Omit<Place, "seed">) => RoomPicture;
	/** The stone past the rooms of a place. */
	surroundingsOf: (place: Omit<Place, "seed">) => Picture;
	/** The streets, put together the first time the character goes out. */
	town: () => TownPicture;
	interiors: Interiors;
	/** The flames of a foe on fire, moment by moment: behind it, and before its feet. */
	flames: { behind: Picture[]; before: Picture[] };
	/** The statue of each god, and the stone that waits at home until one is chosen. */
	statues: Readonly<Record<GodId | "none", Picture>>;
	people: Readonly<Record<PersonId, PersonPictures>>;
	/** What the character holds, in each material. */
	swords: Readonly<Record<GearMaterials["sword"], Picture>>;
	shields: Readonly<Record<GearMaterials["shield"], Picture>>;
	lights: Lights;
	skeletons: FoePictures;
	/** A guard off balance, by the side of the screen its shield arm is on. */
	guards: Readonly<Record<"left" | "right", FoePictures>>;
	bats: FoePictures;
	crystals: Picture[];
	items: Readonly<Record<Exclude<keyof typeof items, "CRYSTALS"> | keyof typeof stairs, Picture>>;
}

/** Renders a species in every color. */
async function renderFoe(
	frames: ReadonlyArray<Drawing["grid"]>,
	palettes: Readonly<Record<FoeCoat, Palette>>,
): Promise<FoePictures> {
	let coats = Object.entries({ ...palettes, flash: FLASH }).map(async ([coat, palette]) => [
		coat,
		await Promise.all(frames.map((grid) => render({ grid, palette }))),
	]);
	return Object.fromEntries(await Promise.all(coats)) as FoePictures;
}

/** Renders each drawing of a set, by name. */
async function renderAll<Name extends string>(
	drawings: Readonly<Record<Name, Drawing>>,
): Promise<Readonly<Record<Name, Picture>>> {
	let pictures = Object.entries<Drawing>(drawings).map(async ([name, drawing]) => [
		name,
		await render(drawing),
	]);
	return Object.fromEntries(await Promise.all(pictures)) as Record<Name, Picture>;
}

/** Renders the lights. */
async function renderLights(): Promise<Lights> {
	let [hero, crystal, fire, embers, crystalGlow, fireGlow, embersGlow] = await Promise.all([
		renderLight(SIGHT),
		renderLight([
			[28, 1],
			[34, 0.7],
			[40, 0.4],
			[46, 0.18],
		]),
		renderLight([
			[52, 1],
			[64, 0.75],
			[76, 0.45],
			[88, 0.2],
		]),
		renderLight([
			[18, 1],
			[24, 0.6],
			[30, 0.25],
		]),
		renderLight(
			[
				[9, 0.24],
				[18, 0.14],
				[30, 0.07],
			],
			"#58c8ff",
		),
		renderLight(
			[
				[22, 0.3],
				[40, 0.2],
				[60, 0.13],
				[80, 0.06],
			],
			"#ff9a3c",
		),
		renderLight(
			[
				[12, 0.22],
				[20, 0.1],
			],
			"#ff5a28",
		),
	]);
	let streets = Object.entries(TOWN_LIGHTS).map(async ([kind, { rings, tint }]) => [
		kind,
		await renderLight(rings, tint),
	]);
	let town = Object.fromEntries(await Promise.all(streets)) as Lights["town"];
	return { hero, crystal, fire, embers, crystalGlow, fireGlow, embersGlow, town };
}

/** Renders the furniture of the home on a picture the size of its room. */
async function renderFurniture(): Promise<Picture> {
	let canvas = new Canvas(SCREEN.width * DETAIL, SCREEN.height * DETAIL);
	furnish(canvas);
	return unwrap(await toPicture(canvas));
}

/** Renders the tiles, the lights, the foes and the items of a playthrough. */
export async function createArtwork(seed: number): Promise<Artwork> {
	let { CRYSTALS, ...single } = items;
	let drawings = [
		...Object.entries(single).map(async ([name, item]) => [name, await render(item)]),
		...Object.entries(stairs).map(async ([name, stair]) => [
			name,
			await render({ ...stair, detail: 2 }),
		]),
	];
	let [
		home,
		furniture,
		dungeon,
		lights,
		skeletons,
		left,
		right,
		bats,
		crystals,
		streets,
		people,
		indoors,
		guild,
		smith,
		shop,
		church,
	] = await Promise.all([
		Tilesheet.create(HOME_TILES, HOME_PALETTE),
		renderFurniture(),
		Promise.all(DUNGEON_PALETTES.map((palette) => Tilesheet.create(DUNGEON_TILES, palette))),
		renderLights(),
		renderFoe(SKELETON_FRAMES, FOE_PALETTES),
		renderFoe(GUARD_FRAMES.left, FOE_PALETTES),
		renderFoe(GUARD_FRAMES.right, FOE_PALETTES),
		renderFoe(BAT_FRAMES, BAT_PALETTES),
		Promise.all(CRYSTALS.map(render)),
		createTownSheet(),
		renderPeople(),
		Tilesheet.create(INTERIOR_TILES, { ...TOWN_PALETTE, ...SUNBEAM_COLORS }),
		Tilesheet.create(HOME_TILES, INTERIOR_PALETTES.guild),
		Tilesheet.create(DUNGEON_TILES, INTERIOR_PALETTES.smith),
		Tilesheet.create(HOME_TILES, INTERIOR_PALETTES.shop),
		Tilesheet.create(DUNGEON_TILES, CHURCH_PALETTE),
	]);
	let trades: Readonly<Record<string, Tilesheet>> = { guild, smith, shop, church };
	let [behind, before, swords, shields, statues] = await Promise.all([
		renderAll(Object.fromEntries(FLAMES_BEHIND.entries())),
		renderAll(Object.fromEntries(FLAMES_BEFORE.entries())),
		renderAll(SWORDS),
		renderAll(SHIELDS),
		renderAll({ ...GOD_STATUES, none: UNCARVED }),
	]);
	let sheetOf = ({ building, floor, place }: Omit<Place, "seed">) => {
		if (place === "interior") return trades[building ?? ""] ?? home;
		if (place === "home") return home;
		return dungeon[Math.floor((floor - 1) / FLOORS_PER_PALETTE) % dungeon.length] ?? home;
	};
	let rooms = new WeakMap<Room, RoomPicture>();
	let town: TownPicture | null = null;
	let surroundings = new Map<Tilesheet, Picture>();
	return {
		roomOf(room, place) {
			let picture = rooms.get(room);
			if (picture === undefined) {
				let pieces = place.place === "home" ? furniture : undefined;
				picture = assembleRoom(sheetOf(place), room, { ...place, seed }, pieces);
				rooms.set(room, picture);
			}
			return picture;
		},
		surroundingsOf(place) {
			let sheet = sheetOf(place);
			let picture = surroundings.get(sheet) ?? assembleSurroundings(sheet, seed);
			surroundings.set(sheet, picture);
			return picture;
		},
		town: () => (town ??= assembleTown(streets, seed)),
		interiors: {
			sheet: indoors,
			rooms: {
				guild: layInterior("guild"),
				smith: layInterior("smith"),
				shop: layInterior("shop"),
				church: layChurch(),
			},
		},
		flames: { behind: Object.values(behind), before: Object.values(before) },
		statues,
		people,
		swords,
		shields,
		lights,
		skeletons,
		guards: { left, right },
		bats,
		crystals,
		items: Object.fromEntries(await Promise.all(drawings)) as Artwork["items"],
	};
}
