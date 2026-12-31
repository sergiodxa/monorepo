/**
 * Renders what the game draws: tiles, lights, foes and items once, the character whenever its look
 * changes, and each room from the tiles the first time it is seen.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";
import type { Sprite } from "@sdxc/pixel-art/sprite";

import type { AllyKind } from "~/app/services/game/allies/kinds/index";
import type { HomeStage } from "~/app/services/game/economy/state";
import type { CandidateId } from "~/app/services/game/guildmates/stories";
import type { Look } from "~/app/services/game/look";
import type { SpellElement } from "~/app/services/game/magic/spells";
import type { MountId } from "~/app/services/game/mounts/kinds";
import type { TownLook } from "~/app/services/game/neighborhood/town";
import type { GodId, Room, Vector } from "~/app/services/game/types";
import type { RoomWorld } from "~/app/services/game/world/types";

import { HOME_STAGES } from "~/app/services/game/economy/state";
import { CANDIDATES } from "~/app/services/game/guildmates/stories";
import { homeRoomOf, stageOf } from "~/app/services/game/homes";
import { SANCTUARIES } from "~/app/services/game/lords/balance";
import { MOUNTS } from "~/app/services/game/mounts/kinds";

import type { HeldBy } from "./allies/index";
import type { AllyLook } from "./allies/look";
import type { Art } from "./bitmap";
import type { FoeCoat } from "./foe";
import type { ShieldMaterial } from "./gear";
import type { FightPose, Outfit, Pose, View } from "./hero";
import type { Furniture, Interior } from "./interior/layout";
import type { RoomId, WallsId } from "./interior/rooms";
import type { Trade } from "./interior/tiles";
import type { Place } from "./layout";
import type { LostPose } from "./lost";
import type { MountLayer } from "./mounts/index";
import type { PersonId, PersonPictures } from "./people";
import type { Ring, RoomPicture } from "./room";
import type { Grid, Palette, Picture } from "./sprite";
import type { StratumPictures } from "./strata/gallery";
import type { LookedAt } from "./strata/paint";
import type { WorldPicture, WorldRoomPicture } from "./strata/pictures";
import type { Tiles } from "./tileset";
import type { TownLightKind } from "./town/lights";
import type { TownPicture } from "./town/pictures";
import type { HeldTrophy } from "./trophies";
import type { FocusKind, Heft, HeldWeapon, Metal, Pull } from "./weapons";

import { ALLY_LOOKS } from "./allies/index";
import { detailedOf, rowsOf } from "./bitmap";
import { breathe } from "./breathe";
import { ARROW_TRAIL } from "./combat-effects/arrow-trail";
import { FINISHER_FLASH } from "./combat-effects/finisher-flash";
import { SLAM_RING } from "./combat-effects/slam-ring";
import { STUN_STARS } from "./combat-effects/stun-stars";
import { FLAMES_BEFORE, FLAMES_BEHIND } from "./fire";
import { BAT_FRAMES } from "./foe/bat";
import { BONES } from "./foe/colors";
import { GUARD_FRAMES } from "./foe/guard";
import { SKELETON_FRAMES } from "./foe/skeleton";
import { SHIELDS } from "./gear";
import { GOD_STATUES, GUARDIAN, UNCARVED } from "./gods";
import { heroPalette, heroPoses } from "./hero";
import { paintFurniture } from "./home";
import { paintGrid } from "./imprint";
import { CHURCH_PALETTE } from "./interior/church";
import { INTERIOR_PALETTES } from "./interior/colors";
import { createFurniture } from "./interior/furniture";
import { layChurch, layInterior } from "./interior/layout";
import { firstShelf, furnishRoom, postsOf, ROOM_IDS, statueAt, WALLS } from "./interior/rooms";
import * as items from "./item";
import { CHESTS, FALLEN, GLINTS, onFloor } from "./loot";
import { LOST_DRAWINGS } from "./lost";
import { MOUNT_LOOKS, mountGrid, RIDER_LEGS, seated } from "./mounts/index";
import { MOMENTS as GAIT_MOMENTS } from "./mounts/mount";
import { onUse } from "./on-use";
import { renderPeople } from "./people";
import { FANG_BOW, HELD_FANGS } from "./pieces/fangs";
import { BOW_PIECES, HELD_PIECES, RIMS } from "./pieces/held";
import { platesOf } from "./plates";
import { assembleRoom, assembleSurroundings, renderLight, Tilesheet } from "./room";
import { BRANCH_LOOKS } from "./spells/looks/index";
import { DETAIL, enlarge, showPixels } from "./sprite";
import * as stairs from "./stairs";
import { Gallery } from "./strata/gallery";
import { lookOf } from "./strata/paint";
import { assembleWorldRoom, pillarsOf, sketchOf, stateOf } from "./strata/pictures";
import { DUNGEON_PALETTES, DUNGEON_TILES, HOME_TILES } from "./tiles";
import { wear } from "./tileset";
import { MOMENTS, paintFlame, paintWarmth } from "./torch";
import { TOWN_LIGHTS } from "./town/lights";
import { assembleTown, createTownSheet } from "./town/pictures";
import { HELD_TROPHIES } from "./trophies";
import { ARROWS, BOWS, fistIn, FOCUSES, STONES, WEAPONS } from "./weapons";

/** The pictures of an ally: the four frames of its walk, and what it carries. */
export interface AllyPictures<Held extends string> {
	walk: ReadonlyArray<Picture>;
	held: Readonly<Record<Held, Picture>>;
}

/** An animal to ride at every moment of its gaits, in the layer behind its rider and the one before them. */
export interface MountPictures {
	behind: Readonly<Record<View, Picture[]>>;
	/** Only seen from the front, where its head hides the lap of whoever rides. */
	front: Picture[];
}

/** Every frame of a character, ready to draw. */
export interface HeroPictures extends Readonly<
	Record<Pose | FightPose, Readonly<Record<View, Picture[]>>>
> {
	/** A closed hand, to draw over the handle it holds. */
	fist: Picture;
	/** The same poses without the legs, for a saddle, and the leg that hangs over each flank. */
	seated: Readonly<Record<Pose | FightPose, Readonly<Record<View, Picture[]>>>>;
	legs: Readonly<Record<keyof typeof RIDER_LEGS, Picture[]>>;
	/** The animals to ride, with a cloth in the character's colors. */
	mounts: Readonly<Record<MountId, MountPictures>>;
}

/** What a character needs to stand in a window, on each of its sides. */
export type StandPictures = Pick<HeroPictures, "walk" | "fist">;

/** A character as dressed, without body armor, and in one flat color for the instant of a hit. */
export interface Wardrobe {
	armored: HeroPictures;
	bare: HeroPictures;
	flash: HeroPictures;
}

/**
 * Renders a grid that belongs to the game's own art, which is known to be well formed. Figures and
 * what they carry are drawn at one pixel a unit and enlarged; the scenery comes at full detail.
 */
async function render(art: Art): Promise<Picture> {
	await breathe();
	return showPixels(detailedOf(art).toImage());
}

/** Paints a tilesheet when it is its turn. */
async function createSheet(tiles: Tiles, palette?: Palette): Promise<Tilesheet> {
	await breathe();
	return await Tilesheet.create(
		palette === undefined ? tiles : wear(Object.entries(tiles), palette),
	);
}

/** The elements that have a sanctuary. */
export type SanctuaryElement = (typeof SANCTUARIES)[keyof typeof SANCTUARIES]["element"];

/** The light of the circle of a sanctuary, which goes a little past the pillars around it. */
const CIRCLE_RINGS: ReadonlyArray<Ring> = [
	[44, 0.3],
	[62, 0.2],
	[82, 0.12],
	[104, 0.06],
];

/** Renders a light when it is its turn. */
async function createLight(rings: ReadonlyArray<Ring>, tint?: string): Promise<Picture> {
	await breathe();
	return await renderLight(rings, tint);
}

/**
 * Frames that are painted one by one, each the first time something draws it. A character has dozens, and a
 * browser stops for a moment when all are asked for at once, which a piece of armor breaking in a fight did.
 */
function paintedOnUse(grids: ReadonlyArray<() => Grid>, palette: Palette): Picture[] {
	return onUse(
		grids.map((gridOf) => () => showPixels(paintGrid({ grid: enlarge(gridOf()), palette }))),
	);
}

/** The animals to ride, drawn as they are needed. Their cloth takes its colors from the character. */
function mountPictures(palette: Palette, isWhite: boolean): HeroPictures["mounts"] {
	let mounts = MOUNTS.map((kind) => {
		let paints: Palette = {
			...MOUNT_LOOKS[kind].palette,
			p: palette["p"]!,
			P: palette["P"]!,
		};
		if (isWhite) paints = whitened(paints);
		let layer = (name: MountLayer, view: View) =>
			paintedOnUse(
				GAIT_MOMENTS.map((_, moment) => () => mountGrid(kind, name, view, moment)),
				paints,
			);
		let behind = {
			down: layer("behind", "down"),
			side: layer("behind", "side"),
			up: layer("behind", "up"),
		};
		return [kind, { behind, front: layer("front", "down") }] as const;
	});
	return Object.fromEntries(mounts) as HeroPictures["mounts"];
}

/** The same keys, all of them white. */
function whitened(palette: Palette): Palette {
	return Object.fromEntries(Object.keys(palette).map((key) => [key, "#ffffff"]));
}

/** Every frame of a character, whose drawings are painted as they are needed: in its colors, and then in white. */
function heroPictures(
	look: Look,
	outfit: Outfit,
	palettes: ReadonlyArray<Palette>,
): HeroPictures[] {
	let frames = heroPoses(look, outfit);
	return palettes.map((palette, index) => {
		let posesOf = (paint: (frame: Bitmap) => Picture) =>
			Object.fromEntries(
				Object.entries(frames).map(([pose, views]) => [
					pose,
					Object.fromEntries(
						Object.entries(views).map(([view, drawings]) => [
							view,
							onUse(Array.from(drawings.keys(), (moment) => () => paint(drawings[moment]!))),
						]),
					),
				]),
			);
		let keys = Object.fromEntries(Object.keys(palette).map((key) => [key, key]));
		let legs = {
			side: paintedOnUse([() => RIDER_LEGS.side], palette),
			front: paintedOnUse([() => RIDER_LEGS.front], palette),
		};
		let fist = showPixels(fistIn(palette).scale(DETAIL).toImage());
		return {
			...posesOf((frame) => showPixels(frame.recolor(palette).scale(DETAIL).toImage())),
			fist,
			seated: posesOf((frame) =>
				showPixels(paintGrid({ grid: enlarge(seated(rowsOf(frame, keys))), palette })),
			),
			legs,
			mounts: mountPictures(palette, index > 0),
		} as unknown as HeroPictures;
	});
}

/** What a new character wears. */
const FIRST_OUTFIT: Outfit = { head: null, body: "leather", feet: null };

/** Draws a character from its look and what it wears, by default what a new one does. */
export async function createWardrobe(look: Look, outfit: Outfit = FIRST_OUTFIT): Promise<Wardrobe> {
	await breathe();
	let broken: Outfit = { ...outfit, body: null };
	let palette = heroPalette(look, outfit);
	let [armored, flash] = heroPictures(look, outfit, [palette, whitened(palette)]);
	let [bare] = heroPictures(look, broken, [heroPalette(look, broken)]);
	return { armored: armored!, bare: bare!, flash: flash! };
}

/**
 * Renders only a new character standing, from each side. It takes a small part of what a whole wardrobe does,
 * so a look can be tried on as fast as the player goes from one to the next.
 */
export async function createStand(look: Look): Promise<StandPictures> {
	let { walk } = heroPoses(look, FIRST_OUTFIT);
	let palette = heroPalette(look, FIRST_OUTFIT);
	let [down, side, up, fist] = await Promise.all([
		render({ bitmap: walk.down[0]! }),
		render({ bitmap: walk.side[0]! }),
		render({ bitmap: walk.up[0]! }),
		render({ bitmap: fistIn(palette) }),
	]);
	return { walk: { down: [down], side: [side], up: [up] }, fist };
}

/** How many floors share a set of colors before the next one. */
const FLOORS_PER_PALETTE = 3;

/** The frames of a species in each of its colors, and in white for the instant of a hit. */
export type FoePictures = Readonly<Record<FoeCoat | "flash", Picture[]>>;

/** The lights of the dungeon: the ones that open the dark, and the colors they leave on the stone. */
export interface Lights {
	/** What the character sees around them, at each moment of the flame they carry. */
	hero: ReadonlyArray<Picture>;
	/** The color that flame leaves on what is near. */
	torch: Picture;
	crystal: Picture;
	fire: Picture;
	/** What the largest monsters light, stretched to the shape of each: whole until its last fifth. */
	body: Picture;
	embers: Picture;
	crystalGlow: Picture;
	/** The color a vein of crystal leaves on the wall around it. */
	veinGlow: Picture;
	fireGlow: Picture;
	embersGlow: Picture;
	/** The color each branch of magic leaves. */
	spells: Readonly<Record<SpellElement, Picture>>;
	/** The color the circle of each sanctuary leaves on what is around it. */
	circles: Readonly<Record<SanctuaryElement, Picture>>;
	/** The lights of the town, each in its color, which add to the light of the sky. */
	town: Readonly<Record<TownLightKind, Picture>>;
}

/** The light of a body, and how much of it is whole: what stands inside of that share is seen as by day. */
const BODY_LIGHT = [
	[80, 1],
	[86, 0.78],
	[92, 0.5],
	[98, 0.24],
] as const;

/** How far the light of a body goes past what it lights whole. */
export const BODY_REACH = 98 / 80;

/** The rooms of the buildings that can be entered: the furniture of each, and the sheet it is drawn from. */
export interface Interiors {
	sheet: Tilesheet;
	rooms: Readonly<Record<Trade | "church" | RoomId, Interior>>;
	/** The shelf of the first room at each fullness, from empty to full. */
	shelf: ReadonlyArray<Furniture>;
}

/** What goes in the character's hands. */
export interface Arms {
	weapons: Readonly<Record<HeldWeapon, Readonly<Record<Metal, Picture>>>>;
	bows: Readonly<Record<Metal, Readonly<Record<Pull, Picture>>>>;
	arrows: Readonly<Record<Metal, Picture>>;
	stones: Readonly<Record<Metal, Readonly<Record<Heft, Picture>>>>;
	shields: Readonly<Record<ShieldMaterial, Picture>>;
	focuses: Readonly<Record<FocusKind, Readonly<Record<Metal, Picture>>>>;
	/** The pieces with a drawing of their own, whatever they are made of. */
	pieces: Readonly<Record<HeldTrophy | keyof typeof HELD_PIECES, Picture>>;
	/** The pieces that are thin seen by their rim. */
	rims: Readonly<Record<keyof typeof RIMS, Picture>>;
	/** The bow with a drawing of its own, at each moment of drawing it. */
	longbow: Readonly<Record<Pull, Picture>>;
	/** The weapon of Tiamat, by its kind, and at each moment of drawing it as a bow. */
	fangs: Readonly<Record<HeldWeapon, Picture>>;
	fangBow: Readonly<Record<Pull, Picture>>;
}

/** Everything that stays the same during a playthrough, and the rooms as they are needed. */
export interface Artwork {
	/** The picture of a room, put together the first time and kept for as long as the room exists. */
	roomOf: (room: Room, place: Omit<Place, "seed">) => RoomPicture & { world?: WorldPicture };
	/**
	 * What to do to have rooms of a floor nobody walked yet put together, one step for each. They wait for
	 * the character until others are foreseen, and a room that came out different is put together again.
	 */
	foresee: (rooms: ReadonlyArray<Room>, floor: number) => Array<() => void>;
	/** The stratum of a floor, or null while it is being painted; asking for it has it painted. */
	stratumOf: (world: LookedAt, floor: number) => StratumPictures | null;
	/**
	 * What the place the character is in is drawn with now, painted before any other: its stratum or, until it is
	 * ready, one of the same stone. It is null only when there is none.
	 */
	shownIn: (world: LookedAt, floor: number) => StratumPictures | null;
	/** The stone past the rooms of a place. */
	surroundingsOf: (place: Omit<Place, "seed">, world?: RoomWorld) => Picture;
	/** The streets as they look today, put together the first time the character goes out and whenever they change. */
	town: (look: TownLook) => TownPicture;
	interiors: Interiors;
	/** The flames of a foe on fire, moment by moment: behind it, and before its feet. */
	flames: { behind: Picture[]; before: Picture[] };
	/** The statue of each god, the guardian of the church, and the stone that waits at home until one is chosen. */
	statues: Readonly<Record<GodId | "guardian" | "none", Picture>>;
	/** The statue at home, which is made of something better in each home. */
	homeStatues: Readonly<Record<HomeStage, Readonly<Record<GodId | "none", Picture>>>>;
	people: Readonly<Record<PersonId, PersonPictures>>;
	/** What the character holds, in each material. */
	arms: Arms;
	/** The light and the dust of a fight, moment by moment. */
	strikes: Readonly<Record<"trail" | "stars" | "ring" | "flash", Picture[]>>;
	chests: Readonly<Record<keyof typeof CHESTS, Picture>>;
	/** What shines on something worth stopping for. */
	glints: Picture[];
	/** The adventurers of the Guild who may not come back, hurt or gone. */
	lost: Readonly<Record<CandidateId, Readonly<Record<LostPose, Picture>>>>;
	/** The fallen adventurers, each before and after being searched. */
	fallen: ReadonlyArray<Readonly<Record<"untouched" | "searched", Picture>>>;
	/** An item on the floor by a name of its own, or null for the instant it takes to draw the first. */
	dropped: (name: string, icon: () => Art) => Picture | null;
	/** A drawing as it is by a name of its own, or null for the instant it takes to draw the first. */
	plain: (name: string, drawing: () => Art) => Picture | null;
	lights: Lights;
	skeletons: FoePictures;
	/** A guard off balance, by the side of the screen its shield arm is on. */
	guards: Readonly<Record<"left" | "right", FoePictures>>;
	bats: FoePictures;
	/** The skeletons that fight for the character, in the four frames of their walk, and what they hold. */
	allies: { readonly [Kind in AllyKind]: AllyPictures<HeldBy<Kind>> };
	crystals: Picture[];
	items: Readonly<Record<Exclude<keyof typeof items, "CRYSTALS"> | keyof typeof stairs, Picture>>;
}

/** Renders a species in every color. */
async function renderFoe(
	frames: ReadonlyArray<Bitmap<any, keyof typeof BONES>>,
): Promise<FoePictures> {
	let coats = (["common", "strong", "rare", "rare-strong", "flash"] as const).map(async (coat) => {
		let worn = frames.map((frame) => frame.recolor(coat === "common" ? "default" : coat));
		return [coat, await renderFrames(worn)];
	});
	return Object.fromEntries(await Promise.all(coats)) as FoePictures;
}

/** Renders the frames of a walk, or the ones of a sprite, in order. */
function renderFrames(frames: Iterable<Bitmap<any, any>>, detail?: 2): Promise<Picture[]> {
	return Promise.all(Array.from(frames, (bitmap) => render({ bitmap, detail })));
}

/** The frames of a sprite, in order. */
function framesOf(sprite: Sprite<any, any, any, any>): Bitmap<any, any>[] {
	return Array.from(sprite, ([, frame]) => frame);
}

/** Renders each drawing of a set, by name. */
async function renderAll<Name extends string>(
	drawings: Readonly<Record<Name, Art>>,
): Promise<Readonly<Record<Name, Picture>>> {
	let pictures = Object.entries<Art>(drawings).map(async ([name, drawing]) => [
		name,
		await render(drawing),
	]);
	return Object.fromEntries(await Promise.all(pictures)) as Record<Name, Picture>;
}

/** Renders each bitmap of a set, by name. */
function renderBitmaps<Name extends string>(
	bitmaps: Readonly<Record<Name, Bitmap<any, any>>>,
): Promise<Readonly<Record<Name, Picture>>> {
	return renderAll(platesOf(bitmaps));
}

/** Renders each frame of a sprite, by name. */
function renderSprite<Name extends string>(
	sprite: Sprite<Name, any, any, any>,
): Promise<Readonly<Record<Name, Picture>>> {
	return renderBitmaps(Object.fromEntries(sprite) as Record<Name, Bitmap<any, any>>);
}

/** Renders the walk of an ally and what it carries; neither for one drawn as a creature. */
async function renderAlly({ held = {}, walk = [] }: AllyLook): Promise<AllyPictures<string>> {
	let carried = Object.entries(held).map(([name, bitmap]) => [name, { bitmap }] as const);
	return { walk: await renderFrames(walk), held: await renderAll(Object.fromEntries(carried)) };
}

/** Renders everything the character can hold. */
async function renderArms(): Promise<Arms> {
	let weapons = Object.entries(WEAPONS).map(async ([kind, metals]) => [
		kind,
		await renderBitmaps(metals),
	]);
	let bows = Object.entries(BOWS).map(async ([metal, pulls]) => [metal, await renderSprite(pulls)]);
	return {
		weapons: Object.fromEntries(await Promise.all(weapons)) as Arms["weapons"],
		bows: Object.fromEntries(await Promise.all(bows)) as Arms["bows"],
		arrows: await renderBitmaps(ARROWS),
		stones: {
			iron: await renderBitmaps(STONES.iron),
			steel: await renderBitmaps(STONES.steel),
			orichalcum: await renderBitmaps(STONES.orichalcum),
		},
		shields: await renderBitmaps(SHIELDS),
		focuses: {
			book: await renderBitmaps(FOCUSES.book),
			orb: await renderBitmaps(FOCUSES.orb),
			skull: await renderBitmaps(FOCUSES.skull),
			horn: await renderBitmaps(FOCUSES.horn),
			runestone: await renderBitmaps(FOCUSES.runestone),
			mask: await renderBitmaps(FOCUSES.mask),
		},
		pieces: await renderBitmaps({ ...HELD_TROPHIES, ...HELD_PIECES }),
		rims: await renderBitmaps(RIMS),
		longbow: await renderSprite(BOW_PIECES.robin),
		fangs: await renderBitmaps(HELD_FANGS),
		fangBow: await renderSprite(FANG_BOW),
	};
}

/** Renders the moments of something in order. */
function renderEach(drawings: ReadonlyArray<Art>): Promise<Picture[]> {
	return Promise.all(drawings.map(render));
}

/** Renders the light of a fight and what lies on the floor to be taken. */
async function renderFinds(): Promise<
	Pick<Artwork, "strikes" | "chests" | "glints" | "fallen" | "lost">
> {
	let [trail, stars, ring, flash, glints, chests, fallen, lost] = await Promise.all([
		renderFrames(framesOf(ARROW_TRAIL), DETAIL),
		renderFrames(framesOf(STUN_STARS), DETAIL),
		renderFrames(framesOf(SLAM_RING), DETAIL),
		renderFrames(framesOf(FINISHER_FLASH), DETAIL),
		renderEach(GLINTS),
		renderAll(CHESTS),
		Promise.all(FALLEN.map((victim) => renderAll(victim))),
		Promise.all(CANDIDATES.map(async (who) => [who, await renderAll(LOST_DRAWINGS[who])] as const)),
	]);
	return {
		strikes: { trail, stars, ring, flash },
		glints,
		chests,
		fallen,
		lost: Object.fromEntries(lost) as Artwork["lost"],
	};
}

/** Renders the lights. */
async function renderLights(): Promise<Lights> {
	let [crystal, fire, body, embers, crystalGlow, fireGlow, embersGlow, veinGlow] =
		await Promise.all([
			createLight([
				[28, 1],
				[34, 0.7],
				[40, 0.4],
				[46, 0.18],
			]),
			createLight([
				[52, 1],
				[64, 0.75],
				[76, 0.45],
				[88, 0.2],
			]),
			createLight(BODY_LIGHT),
			createLight([
				[18, 1],
				[24, 0.6],
				[30, 0.25],
			]),
			createLight(
				[
					[9, 0.24],
					[18, 0.14],
					[30, 0.07],
				],
				"#58c8ff",
			),
			createLight(
				[
					[22, 0.3],
					[40, 0.2],
					[60, 0.13],
					[80, 0.06],
				],
				"#ff9a3c",
			),
			createLight(
				[
					[12, 0.22],
					[20, 0.1],
				],
				"#ff5a28",
			),
			createLight(
				[
					[10, 0.16],
					[18, 0.1],
					[26, 0.04],
				],
				"#b070ff",
			),
		]);
	let streets = Object.entries(TOWN_LIGHTS).map(async ([kind, { rings, tint }]) => [
		kind,
		await createLight(rings, tint),
	]);
	let town = Object.fromEntries(await Promise.all(streets)) as Lights["town"];
	let glows = Object.entries(BRANCH_LOOKS).map(
		async ([
			element,
			{
				glow: { rings, tint },
			},
		]) => [element, await createLight(rings, tint)],
	);
	let spells = Object.fromEntries(await Promise.all(glows)) as Lights["spells"];
	let sanctuaries = Object.values(SANCTUARIES).map(async ({ element }) => {
		let { line, palette } = BRANCH_LOOKS[element].circle;
		return [element, await createLight(CIRCLE_RINGS, palette[line])];
	});
	let circles = Object.fromEntries(await Promise.all(sanctuaries)) as Lights["circles"];
	let hero: Picture[] = [];
	for (let moment of MOMENTS) {
		await breathe();
		hero.push(showPixels(paintFlame(moment)));
	}
	let torch = showPixels(paintWarmth());
	let glowing = { crystalGlow, fireGlow, embersGlow, veinGlow };
	return { hero, torch, crystal, fire, body, embers, ...glowing, spells, circles, town };
}

/** Renders the furniture of the home on a picture the size of its room. */
function renderFurniture(): Picture {
	return showPixels(paintFurniture());
}

/** Paints the homes and the bank: the sheet of all furniture, and the walls of each. */
async function renderRooms(): Promise<{
	sheet: Tilesheet;
	rooms: Record<RoomId, Interior>;
	shelf: Furniture[];
	walls: Record<WallsId, Tilesheet>;
}> {
	let furniture = createFurniture();
	let furnished = ROOM_IDS.map((id) => [id, furnishRoom(id, furniture)] as const);
	let walls = Object.entries(WALLS).map(
		async ([id, palette]) => [id, await createSheet(HOME_TILES, palette)] as const,
	);
	return {
		sheet: await createSheet(furniture),
		shelf: firstShelf(furniture),
		rooms: Object.fromEntries(furnished.map(([id, { interior }]) => [id, interior])) as Record<
			RoomId,
			Interior
		>,
		walls: Object.fromEntries(await Promise.all(walls)) as Record<WallsId, Tilesheet>,
	};
}

/** Renders the statue of every god in what each home has it made of. */
async function renderHomeStatues(): Promise<Artwork["homeStatues"]> {
	let stages = HOME_STAGES.map(async (stage) => {
		let gods = Object.keys(GOD_STATUES) as GodId[];
		let statues = gods.map((god) => [god, statueAt(stage, god)] as const);
		let drawings = { ...Object.fromEntries(statues), none: statueAt(stage, null) };
		return [stage, await renderAll(drawings)] as const;
	});
	return Object.fromEntries(await Promise.all(stages)) as Artwork["homeStatues"];
}

/** The strata of the page, which every playthrough shares. */
const GALLERY = new Gallery();

/** Renders the tiles, the lights, the foes and the items of a playthrough. */
export async function createArtwork(seed: number): Promise<Artwork> {
	let { CRYSTALS, ...single } = items;
	let drawings = [
		...Object.entries(single).map(async ([name, item]) => [name, await render(item)]),
		...Object.entries(stairs).map(async ([name, stair]) => [
			name,
			await render({ bitmap: stair, detail: 2 }),
		]),
	];
	let [
		home,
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
		createSheet(HOME_TILES),
		Promise.all(DUNGEON_PALETTES.map((palette) => createSheet(DUNGEON_TILES, palette))),
		renderLights(),
		renderFoe(SKELETON_FRAMES),
		renderFoe(GUARD_FRAMES.left),
		renderFoe(GUARD_FRAMES.right),
		renderFoe(BAT_FRAMES),
		Promise.all(CRYSTALS.map(render)),
		createTownSheet(),
		renderPeople(),
		renderRooms(),
		createSheet(HOME_TILES, INTERIOR_PALETTES.guild),
		createSheet(DUNGEON_TILES, INTERIOR_PALETTES.smith),
		createSheet(HOME_TILES, INTERIOR_PALETTES.shop),
		createSheet(DUNGEON_TILES, CHURCH_PALETTE),
	]);
	let furniture = renderFurniture();
	let allies = Object.fromEntries(
		await Promise.all(
			Object.entries(ALLY_LOOKS).map(async ([kind, look]) => [kind, await renderAlly(look)]),
		),
	) as Artwork["allies"];
	let trades: Readonly<Record<string, Tilesheet>> = {
		guild,
		smith,
		shop,
		church,
		...indoors.walls,
	};
	let homeStatues = await renderHomeStatues();
	let [behind, before, arms, finds, statues] = await Promise.all([
		renderAll(Object.fromEntries(FLAMES_BEHIND.entries())),
		renderAll(Object.fromEntries(FLAMES_BEFORE.entries())),
		renderArms(),
		renderFinds(),
		renderAll({ ...GOD_STATUES, guardian: GUARDIAN, none: UNCARVED }),
	]);
	let sheetOf = ({ building, floor, place }: Omit<Place, "seed">, stage?: HomeStage) => {
		if (place === "interior") return trades[building ?? ""] ?? home;
		if (place === "home") return trades[stage ?? ""] ?? home;
		return dungeon[Math.floor((floor - 1) / FLOORS_PER_PALETTE) % dungeon.length] ?? home;
	};
	let rooms = new WeakMap<Room, RoomPicture>();
	let drops = new Map<string, Picture | null>();
	let plains = new Map<string, Picture | null>();
	let deep = new WeakMap<
		Room,
		{ picture: WorldRoomPicture; pillars: Vector[]; state: string; isOwn: boolean }
	>();
	let stratumOf: Artwork["stratumOf"] = (world, floor) => GALLERY.find(lookOf(world, floor));
	/** What a room is drawn with: its stratum or, while it is being painted, one of the same stone. */
	let seenAs = (world: LookedAt, floor: number) =>
		stratumOf(world, floor) ?? GALLERY.near(lookOf(world, floor));
	/** The rooms of the floor below that are already put together, by all that shows in them. */
	let ahead = new Map<string, WorldRoomPicture>();
	let worldRoomOf = (room: Room, world: RoomWorld, place: Omit<Place, "seed">) => {
		let { id, tiles } = room;
		let known = deep.get(room);
		let state = stateOf({ id, tiles, world });
		if (known?.state === state && known.isOwn) return known.picture;
		let stratum = seenAs(world, place.floor);
		if (stratum === null) return null;
		if (known?.state === state && known.picture.world.stratum === stratum) return known.picture;
		let pillars = known?.pillars ?? pillarsOf(room);
		let sketch =
			ahead.size === 0 || known !== undefined ? "" : sketchOf(place.floor, { id, tiles, world });
		let picture =
			ahead.get(sketch) ??
			assembleWorldRoom(stratum, { id, tiles, world }, { ...place, seed }, pillars);
		ahead.delete(sketch);
		deep.set(room, { picture, pillars, state, isOwn: stratum === stratumOf(world, place.floor) });
		return picture;
	};
	let town: { picture: TownPicture; key: string } | null = null;
	let surroundings = new Map<Tilesheet, Picture>();
	return {
		stratumOf,
		shownIn(world, floor) {
			let look = lookOf(world, floor);
			return GALLERY.find(look, true) ?? GALLERY.near(look);
		},
		foresee(rooms, floor) {
			ahead.clear();
			return rooms.map(({ id, tiles, world }) => () => {
				let stratum = world === undefined ? null : stratumOf(world, floor);
				if (stratum === null || world === undefined) return;
				let room = { id, tiles, world };
				let place = { place: "floor", floor, seed } as const;
				let picture = assembleWorldRoom(stratum, room, place, pillarsOf(room));
				ahead.set(sketchOf(floor, room), picture);
			});
		},
		roomOf(room, place) {
			let { world } = room;
			let whole = world === undefined ? null : worldRoomOf(room, world, place);
			if (whole !== null) return whole;
			let picture = rooms.get(room);
			if (picture === undefined) {
				let stage = stageOf(room);
				let pieces = place.place === "home" && stage === "room" ? furniture : undefined;
				let posts = place.place === "home" ? postsOf(homeRoomOf(room)) : [];
				picture = assembleRoom(sheetOf(place, stage), room, { ...place, posts, seed }, pieces);
				rooms.set(room, picture);
			}
			return picture;
		},
		surroundingsOf(place, world) {
			let stratum = world === undefined ? null : seenAs(world, place.floor);
			let sheet = stratum?.sheet ?? sheetOf(place);
			let picture = surroundings.get(sheet) ?? assembleSurroundings(sheet, seed);
			surroundings.set(sheet, picture);
			return picture;
		},
		town(look) {
			let { feast, home, inn, isRanch, places, whole } = look;
			let key = [
				home,
				inn,
				feast?.join("+") ?? "no-feast",
				whole.join("+"),
				places.join("+"),
				isRanch,
			].join("/");
			if (town?.key !== key) town = { picture: assembleTown(streets, seed, look), key };
			return town.picture;
		},
		interiors: {
			sheet: indoors.sheet,
			shelf: indoors.shelf,
			rooms: {
				...indoors.rooms,
				guild: layInterior("guild"),
				smith: layInterior("smith"),
				shop: layInterior("shop"),
				church: layChurch(),
			},
		},
		flames: { behind: Object.values(behind), before: Object.values(before) },
		statues,
		homeStatues,
		people,
		arms,
		...finds,
		dropped(name, icon) {
			let picture = drops.get(name);
			if (picture !== undefined) return picture;
			drops.set(name, null);
			void render(onFloor(icon())).then((drawn) => drops.set(name, drawn));
			return null;
		},
		plain(name, drawing) {
			let picture = plains.get(name);
			if (picture !== undefined) return picture;
			plains.set(name, null);
			void render(drawing()).then((drawn) => plains.set(name, drawn));
			return null;
		},
		lights,
		skeletons,
		guards: { left, right },
		bats,
		allies,
		crystals,
		items: Object.fromEntries(await Promise.all(drawings)) as Artwork["items"],
	};
}
