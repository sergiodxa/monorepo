/**
 * The light of a frame: the dark of the dungeon, open where something shines, and the color of the hour on
 * the town and its rooms, with their lamps.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "~/app/services/game/engine";
import type { GodId, Room, Vector } from "~/app/services/game/types";
import type { Artwork } from "~/resources/art/artwork";
import type { Interior } from "~/resources/art/interior/layout";
import type { Picture } from "~/resources/art/sprite";
import type { WorldPicture } from "~/resources/art/strata/pictures";
import type { StratumLight } from "~/resources/art/strata/stratum";
import type { TownLightKind } from "~/resources/art/town/lights";

import { STATUE_SPOT } from "~/app/services/game/church";
import { TRAVEL_TIME } from "~/app/services/game/engine";
import { isGreat } from "~/app/services/game/finds";
import { SCREEN, sizeOf as extentOf, TILE } from "~/app/services/game/floor";
import { lostIn } from "~/app/services/game/guildmates/lost";
import { othersIn } from "~/app/services/game/guildmates/others/meeting";
import { isKing } from "~/app/services/game/kings/kinds";
import { beetleAt } from "~/app/services/game/mounts/beetle";
import { animalIn } from "~/app/services/game/mounts/finding";
import { lookOf } from "~/app/services/game/neighborhood/town";
import { waitingIn } from "~/app/services/game/pack";
import { darknessAt } from "~/app/services/game/time";
import { BODY_REACH } from "~/resources/art/artwork";
import { HEADS } from "~/resources/art/creatures/heads";
import { lampAt, tintAt, WINDOWS } from "~/resources/art/daylight";
import { KEEPER } from "~/resources/art/keeper";
import { DETAIL, place, sizeOf, snap } from "~/resources/art/sprite";

import type { BodyLight } from "./body-light";
import type { Sight } from "./places";
import type { Brush, Scene } from "./scene";

import { bodyLightsOf } from "./body-light";
import { drawLight } from "./brush";
import { scaleOf } from "./creatures";
import { gloomNow, gloomOf } from "./gloom";
import { sealLightsOf } from "./lair";
import { isLucky } from "./loot";
import { smallFiresOf } from "./pastimes";
import { insideOf, LANTERN_TURN, roomsInside } from "./places";
import { circleGlowOf } from "./sanctuaries";
import { MARGIN } from "./scene";
import { lightsOf } from "./spells";
import { queenGlowOf } from "./tiamat";
import { crystalNow } from "./world";

/** The dark outside every light. */
const NIGHT = { color: "#06050f", strength: 0.95 } as const;

/** The dark for whoever plays in four greens: just light enough for the edges of the walls to take the second one. */
const GREENS_NIGHT = "#110a08";

/**
 * The distances to the character between which a light of the dungeon grows from nothing to its whole
 * size, so it is found by walking up to it and then widens what the character sees.
 */
const KINDLING = { crystal: { full: 64, none: 104 }, fire: { full: 72, none: 116 } } as const;

/** How much of a light shows, from 0 to 1, by its distance to the character. */
export function kindle(kind: keyof typeof KINDLING, distance: number): number {
	let { full, none } = KINDLING[kind];
	let share = Math.min(1, Math.max(0, (none - distance) / (none - full)));
	return share * share * (3 - 2 * share);
}

/** How large the light of the lantern somebody carries below is, as a share of a campfire's. */
const LANTERN = 0.45;

/** How large the light of a lit seal is, as a share of a campfire's. */
const SEAL = 0.3;

/** How large the light of a piece that luck made better is, as a share of a campfire's, and how strong its gold. */
const LUCKY = { light: 0.5, gold: 0.5 } as const;

/** How large the light of a foe on fire is, as a share of a campfire's, and the seconds it fades in. */
export const BURN = { light: 0.5, fades: 0.6 } as const;

/**
 * How the crown of a king shines, so it reads as one from across a dark room: its light as a share of a
 * campfire's, how strong its gold is, and how far under the top of the head it sits, in units.
 */
const CROWN = { light: 0.62, gold: 0.4, under: 6 } as const;

/** Where the crown of each king of a room is, while it can be seen. */
function crownsIn({ foes }: Room): Vector[] {
	return foes.flatMap((foe) => {
		if (!isKing(foe.species) || foe.mind?.hidden === true) return [];
		return [{ x: foe.x, y: foe.y - HEADS[foe.species] * scaleOf(foe) + CROWN.under }];
	});
}

/**
 * Leaves the light of the hour on the town or on the home: its color over everything, and the lights
 * that are on, each adding its own. By day there is nothing to add, so nothing is drawn.
 */
export function drawDaylight(brush: Brush, scene: Scene, origin: Vector): void {
	let { artwork, game, hour, time } = scene;
	let darkness = darknessAt(hour);
	if (darkness === 0) return;
	let { night } = brush;
	let { height, width } = brush.size;
	let lights = artwork.lights.town;
	let inTown = game.place === "town";
	night.setTransform(DETAIL, 0, 0, DETAIL, 0, 0);
	night.imageSmoothingEnabled = false;
	night.globalCompositeOperation = "copy";
	night.globalAlpha = 1;
	night.fillStyle = `rgb(${tintAt(hour, !inTown).join(" ")})`;
	night.fillRect(0, 0, night.canvas.width, night.canvas.height);
	night.translate(MARGIN, MARGIN);
	night.globalCompositeOperation = "screen";
	let shine: Shine = (kind, { x, y }, strength, size = 1) => {
		let radius = (sizeOf(lights[kind]).width / 2) * size;
		let at = { x: origin.x + x, y: origin.y + y };
		if (at.x < -radius || at.y < -radius) return;
		if (at.x > width + radius || at.y > height + radius) return;
		night.globalAlpha = strength;
		drawLight(night, lights[kind], at, size);
	};
	if (inTown) {
		shine("hero", { x: game.hero.x, y: game.hero.y - 8 }, darkness);
		for (let { kind, turn, x, y } of artwork.town(lookOf(game)).lights) {
			let isFire = kind === "brazier" || kind === "forge";
			let flicker = isFire ? 0.06 * Math.sin(time * 9 + x) + 0.04 * Math.sin(time * 23 + y) : 0;
			let strength =
				turn === null ? (0.9 + flicker) * Math.min(1, darkness * 1.8) : lampAt(darkness, turn);
			if (strength > 0) shine(kind, { x, y }, strength, 1 + flicker);
		}
	} else {
		for (let { room, x, y } of roomsInside(game)) lightRoom(shine, scene, room, { x, y });
		for (let { room, x, y } of roomsInside(game)) {
			tintWindows(brush, hour, { x: origin.x + x, y: origin.y + y }, insideOf(scene, room));
		}
	}
	let { context } = brush;
	context.globalCompositeOperation = "multiply";
	place(context, night.canvas, -MARGIN, -MARGIN);
	context.globalCompositeOperation = "lighter";
	for (let { glow, size, x, y } of inTown ? lightsOf(scene) : []) {
		context.globalAlpha = darkness;
		drawLight(context, artwork.lights.spells[glow], { x: origin.x + x, y: origin.y + y }, size);
	}
	context.globalAlpha = 1;
	context.globalCompositeOperation = "source-over";
}

/** Adds a light of a kind at a point of the place, as strong and as large as told. */
type Shine = (kind: TownLightKind, at: Vector, strength: number, size?: number) => void;

/** Lights a room indoors, which is some way from the one the character is in: its middle, lanterns, candles and fires. */
function lightRoom(shine: Shine, scene: Scene, room: Room, from: Vector): void {
	let { game, hour, time } = scene;
	let darkness = darknessAt(hour);
	let inside = insideOf(scene, room);
	let { columns, rows } = extentOf(room);
	let light = (kind: TownLightKind, { x, y }: Vector, strength: number, size = 1) =>
		shine(kind, { x: from.x + x, y: from.y + y }, strength, size);
	for (let y = SCREEN.height / 2; y < rows * TILE; y += SCREEN.height) {
		light("brazier", { x: (columns * TILE) / 2, y }, darkness * 0.8, 1.15);
	}
	for (let { x, y } of inside?.lanterns ?? []) {
		light("lamp", { x: x + 8, y: y + 8 }, lampAt(darkness, LANTERN_TURN));
	}
	for (let { x, y } of inside?.candles ?? []) {
		let flicker = 0.05 * Math.sin(time * 7 + x) + 0.03 * Math.sin(time * 19 + y);
		light("window", { x, y: y - 2 }, (0.85 + flicker) * Math.min(1, darkness * 1.8), 1.3);
	}
	for (let { x, y } of burningStatues(game, room)) {
		let flicker = 0.06 * Math.sin(time * 8) + 0.04 * Math.sin(time * 21);
		light("torch", { x, y }, (0.9 + flicker) * Math.min(1, darkness * 1.8), 1.1 + flicker);
	}
	let held = guardianLight(game);
	if (held !== null) light("lamp", held, 0.9 * Math.min(1, darkness * 1.8), 0.8);
	if (inside?.fire) {
		let flicker = 0.06 * Math.sin(time * 9) + 0.04 * Math.sin(time * 23);
		light("forge", inside.fire, (0.9 + flicker) * Math.min(1, darkness * 1.8), 1 + flicker);
	}
}

/** Where each statue with fire holds it at home, from its foot. */
const FIRES: Readonly<Partial<Record<GodId, ReadonlyArray<Vector>>>> = {
	kagutsuchi: [{ x: 0, y: -26 }],
	hecate: [
		{ x: -8.5, y: -29 },
		{ x: 8.5, y: -29 },
	],
};

/** Where the fire of each statue that has some is in a room; it burns by day too. */
export function burningStatues({ progress }: Game, room: Room): Vector[] {
	let fires = progress.god === null ? undefined : FIRES[progress.god];
	if (fires === undefined) return [];
	return room.fixtures
		.filter(({ kind }) => kind === "statue")
		.flatMap((at) => fires.map(({ x, y }) => ({ x: at.x + x, y: at.y + y })));
}

/** Where the golden light is that the guardian of the church holds, or null in any other place. */
function guardianLight({ building }: Game): Vector | null {
	return building === "church" ? { x: STATUE_SPOT.x, y: STATUE_SPOT.y - 20.5 } : null;
}

/** Leaves the glass of a room's windows with the color of the sky outside, bare of the inner light. */
function tintWindows(brush: Brush, hour: number, origin: Vector, inside: Interior | null): void {
	let { night } = brush;
	night.globalCompositeOperation = "source-over";
	night.globalAlpha = 1;
	night.fillStyle = `rgb(${tintAt(hour).join(" ")})`;
	let edge = inside === null ? 2 : 8;
	for (let { x, y } of inside?.windows ?? WINDOWS) {
		for (let pane of [edge, edge + 8.5]) {
			night.fillRect(origin.x + x + pane, origin.y + y + 2, 7.5, inside === null ? 11 : 10);
		}
	}
	for (let { height, width, x, y } of inside?.glass ?? []) {
		night.fillRect(origin.x + x, origin.y + y, width, height);
	}
}

/** The dark of a place: its color, and how much of it hides what is there. */
type Night = StratumLight["night"];

/** A color that a light leaves over the picture, by its middle on the canvas. */
interface Shining {
	glow: Picture;
	at: Vector;
	size: number;
	strength: number;
}

/**
 * What a vein of crystal that glows whole does around it: how much of the dark it opens on the wall, how far to each
 * side in units, and how strong its color is.
 */
const VEIN_LIGHT = { open: 0.42, across: 28, down: 13, color: 0.9 } as const;

/** Half the width of the mouth of a passage, in units, which hides the crystal behind its stones. */
const PASSAGE = 34;

/** How strong the color of a lamp is below, over what it lights, and how strong the one of lava. */
const GLOWS = { lamp: 0.24, lava: 0.9 } as const;

/** How much of the color of the lights stays over a room that can be seen whole, which would wash its people out. */
const WARMTH = 0.45;

/** How large the light of a glowing beetle that waits is, as a share of a fire. */
const BEETLE_LIGHT = 0.8;

/** How fast the character's eyes get used to a place that is darker or lighter. */
const EYES = 0.06;

/** How far the character sees now, as a share of the usual, while it changes. */
const SIGHTS = new WeakMap<Game, number>();

/** The dark of a stratum, or a neutral one for whoever plays in four greens. */
function nightOf(world: WorldPicture | undefined, { tricks }: Pick<Scene, "tricks">): Night {
	let night = world?.stratum.night ?? NIGHT;
	return tricks?.greens === true ? { ...night, color: GREENS_NIGHT } : night;
}

/** Fills the window with the dark, for the moment a stratum takes to be ready. */
export function drawNight({ context, size }: Brush): void {
	context.fillStyle = NIGHT.color;
	context.fillRect(-MARGIN, -MARGIN, size.width + MARGIN * 2, size.height + MARGIN * 2);
}

/** How far the character sees, which gets to what the rules say little by little. */
function sightOf({ game }: Scene): number {
	let goal = game.conditions.sight;
	let now = SIGHTS.get(game) ?? goal;
	now += (goal - now) * EYES;
	SIGHTS.set(game, now);
	return now;
}

/** How many moments of the flame the character carries go by in a second. */
const FLAME_PACE = 7;

/** What the character's flame opens in the dark now, which stays still with less motion. */
function flameNow({ artwork, effects, time }: Scene): Picture {
	let { hero } = artwork.lights;
	return hero[effects.calm ? 0 : Math.floor(time * FLAME_PACE) % hero.length]!;
}

/** How strong the color of that flame is now: it breathes, always a little, and stays even with less motion. */
function warmthNow({ effects, time }: Scene): number {
	if (effects.calm) return 0.9;
	return 0.9 + 0.06 * Math.sin(time * 5.3) + 0.04 * Math.sin(time * 12.1);
}

/** Opens the dark around a point with a light, at a share of its size. */
type Opening = (light: Picture, at: Vector, size?: number) => void;

/** Opens the dark around a whole body, in the shape of it. */
function openBody(
	night: Brush["night"],
	light: Picture,
	{ across, down, strength, x, y }: BodyLight,
): void {
	let [wide, high] = [snap(across * BODY_REACH), snap(down * BODY_REACH)];
	night.globalAlpha = strength;
	night.drawImage(light, snap(x) - wide, snap(y) - high, wide * 2, high * 2);
	night.globalAlpha = 1;
}

/** The share of the dark in a room now: a lit one lights up while the character walks into it. */
function duskOf(scene: Scene, room: Room): number {
	let { game } = scene;
	let gloom = gloomNow(scene, room);
	if (game.travel === null || room !== game.room) return gloom;
	return 1 - (1 - gloom) * Math.min(1, game.travel.time / TRAVEL_TIME);
}

/** Whether the shadow of a room is one that stays, with the light of its lamps in it. */
function isStill(scene: Scene, room: Room): boolean {
	let gloom = gloomOf(room);
	return gloom > 0 && gloom < 1 && duskOf(scene, room) === gloom;
}

/** The shadow of each lit room with the light of its lamps already in it, which stays the same. */
const SHADOWS = new WeakMap<WorldPicture, Picture>();

/** The shadow of a lit room, put together the first time so its many lamps cost a frame one picture. */
function shadowOf(world: WorldPicture, room: Room, { lights }: Artwork): Picture {
	let known = SHADOWS.get(world);
	if (known !== undefined) return known;
	let { columns, rows } = extentOf(room);
	let [width, height] = [columns * TILE, rows * TILE];
	let { color, strength } = world.stratum.night;
	let shadow = KEEPER.picture(width * DETAIL, height * DETAIL, (context) => {
		context.scale(DETAIL, DETAIL);
		context.imageSmoothingEnabled = false;
		context.globalAlpha = strength * gloomOf(room);
		context.fillStyle = color;
		context.fillRect(0, 0, width, height);
		context.globalAlpha = 1;
		context.globalCompositeOperation = "destination-out";
		for (let lamp of world.layout.lamps) drawLight(context, lights.town[lamp.kind], lamp);
		let reach = world.stratum.floor?.reach;
		if (reach === undefined) return;
		for (let at of world.layout.embers) drawLight(context, reach, at);
	});
	SHADOWS.set(world, shadow);
	return shadow;
}

/** Fills the window with the dark, less of it in the rooms with a light of their own. */
function fillDark(night: Brush["night"], scene: Scene, sights: Sight[], dark: Night): void {
	let { artwork, game } = scene;
	night.globalCompositeOperation = "copy";
	night.globalAlpha = dark.strength;
	night.fillStyle = dark.color;
	night.fillRect(0, 0, night.canvas.width, night.canvas.height);
	night.translate(MARGIN, MARGIN);
	night.globalCompositeOperation = "source-over";
	for (let { room, x, y } of sights) {
		if (room !== game.room && room.id !== game.travel?.from) continue;
		let dusk = duskOf(scene, room);
		if (dusk === 1) continue;
		let { columns, rows } = extentOf(room);
		night.clearRect(x, y, columns * TILE, rows * TILE);
		let { world } = artwork.roomOf(room, game);
		if (isStill(scene, room) && world !== undefined) {
			night.globalAlpha = 1;
			place(night, shadowOf(world, room, artwork), x, y);
			continue;
		}
		night.globalAlpha = dark.strength * dusk;
		night.fillRect(x, y, columns * TILE, rows * TILE);
	}
}

/**
 * Opens the dark around the lamps and the lava of a room, and returns the color each one leaves. A shadow
 * that stays is open already, and there the many windows leave no color, which nobody would tell.
 */
function glowsOf(
	{ size }: Brush,
	scene: Scene,
	origin: Vector,
	{ open, world: { layout, stratum } }: { open: Opening; world: WorldPicture },
): Shining[] {
	let { artwork, game, time } = scene;
	let glows: Shining[] = [];
	let isOpen = isStill(scene, game.room);
	let shine = (light: Picture, glow: Picture, { x, y }: Vector, strength: number, pace: number) => {
		let at = { x: origin.x + x, y: origin.y + y };
		let radius = sizeOf(light).width / 2;
		if (at.x < -radius || at.y < -radius) return;
		if (at.x > size.width + radius || at.y > size.height + radius) return;
		if (!isOpen) open(light, at);
		let flicker = 0.92 + 0.08 * Math.sin(time * pace + x);
		glows.push({ glow, at, size: 1, strength: strength * flicker });
	};
	for (let { kind, x, y } of layout.lamps) {
		if (isOpen && kind === "window") continue;
		let light = artwork.lights.town[kind];
		shine(light, light, { x, y }, GLOWS.lamp, kind === "forge" ? 9 : 1.4);
	}
	if (stratum.floor === null) return glows;
	let { glow, pace, reach } = stratum.floor;
	for (let at of layout.embers) shine(reach, glow, at, GLOWS.lava, pace * Math.PI * 2);
	return glows;
}

/**
 * Opens the dark in the very shape of the crystal in the walls, and a little on the stone around it, as much as it
 * glows now. Whoever stands in front of it covers it. Returns the color each vein leaves.
 */
function wakeCrystals(
	{ night }: Brush,
	scene: Scene,
	origin: Vector,
	{ crystals }: WorldPicture,
): Shining[] {
	let { artwork, game } = scene;
	let { lights } = artwork;
	let glow = crystalNow(scene);
	let mouths = game.room.fixtures.filter(({ kind }) => kind === "passage");
	return crystals.flatMap(({ awake, from, to }) => {
		let middle = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
		if (mouths.some(({ x }) => Math.abs(x - middle.x) < PASSAGE)) return [];
		let at = { x: origin.x + middle.x, y: origin.y + middle.y };
		let { across, color, down, open } = VEIN_LIGHT;
		openBody(night, lights.body, { ...at, across, down, strength: open * glow });
		night.globalAlpha = glow;
		place(night, awake, origin.x + from.x, origin.y + from.y);
		night.globalAlpha = 1;
		return [{ glow: lights.veinGlow, at, size: 1, strength: color * glow }];
	});
}

/**
 * Covers everything with the dark the room keeps, open where there is light. Every light stays inside the walls
 * of the room, and the ones of crystals and fires grow as the character comes close.
 */
export function drawDark(brush: Brush, scene: Scene, origin: Vector, sights: Sight[]): void {
	let { artwork, game, time } = scene;
	let { lights } = artwork;
	let { hero, room } = game;
	let { context } = brush;
	let { night } = brush;
	let glows: Shining[] = [];
	let dusk = duskOf(scene, room);
	let isDark = dusk > 0;
	let open: Opening = (light, at, size = 1) => {
		if (isDark) drawLight(night, light, at, size);
	};
	let kindled = (
		kind: keyof typeof KINDLING,
		[light, glow]: [Picture, Picture],
		at: Vector,
		pace = kind === "fire" ? 9 : 1.1,
	) => {
		let size = kindle(kind, Math.hypot(at.x - hero.x, at.y - hero.y + 8));
		if (size === 0) return;
		let place = { x: origin.x + at.x, y: origin.y + at.y };
		open(light, place, size);
		let strength = 0.85 + 0.15 * Math.sin(time * pace + at.x);
		glows.push({ glow, at: place, size, strength });
	};

	let { veins, world } = artwork.roomOf(room, game);
	let dark = nightOf(world, scene);
	night.setTransform(DETAIL, 0, 0, DETAIL, 0, 0);
	night.imageSmoothingEnabled = false;
	fillDark(night, scene, sights, dark);
	night.globalAlpha = 1;
	night.globalCompositeOperation = "destination-out";
	let eyes = { x: origin.x + hero.x, y: origin.y + hero.y - 8 };
	let sight = sightOf(scene);
	open(flameNow(scene), eyes, sight);
	if (isDark && scene.tricks?.greens !== true) {
		glows.push({ glow: lights.torch, at: eyes, size: sight, strength: warmthNow(scene) });
	}
	for (let body of isDark ? bodyLightsOf(scene) : []) {
		openBody(night, lights.body, { ...body, x: origin.x + body.x, y: origin.y + body.y });
	}
	let crystal: [Picture, Picture] = [lights.crystal, lights.crystalGlow];
	if (world !== undefined) crystal = [world.stratum.vein.reach, world.stratum.vein.glow];
	let breath = world === undefined ? undefined : world.stratum.vein.pace * Math.PI * 2;
	for (let vein of veins) kindled("crystal", crystal, vein, breath);
	if (world !== undefined) {
		if (isDark) glows.push(...wakeCrystals(brush, scene, origin, world));
		glows.push(...glowsOf(brush, scene, origin, { open, world }));
	}
	for (let { x, y } of room.crystals) {
		kindled("crystal", [lights.crystal, lights.crystalGlow], { x, y: y - 5 });
	}
	for (let { kind, x, y } of room.fixtures) {
		if (kind === "campfire") {
			kindled("fire", [lights.fire, lights.fireGlow], { x, y: y - 8 });
		}
		if (kind === "embers") {
			kindled("crystal", [lights.embers, lights.embersGlow], { x, y: y - 4 });
		}
	}
	for (let fixture of room.fixtures.filter(isLucky)) {
		let at = { x: origin.x + fixture.x, y: origin.y + fixture.y - 6 };
		open(lights.fire, at, LUCKY.light);
		glows.push({ glow: lights.fireGlow, at, size: LUCKY.light, strength: LUCKY.gold });
	}
	for (let { item, x, y } of waitingIn(room)) {
		if (isGreat(item)) open(lights.fire, { x: origin.x + x, y: origin.y + y - 6 }, LUCKY.light);
	}
	for (let { x, y } of game.people) {
		let at = { x: origin.x + x, y: origin.y + y - 10 };
		open(lights.fire, at, LANTERN);
		let strength = 0.7 + 0.1 * Math.sin(time * 7 + x);
		glows.push({ glow: lights.fireGlow, at, size: LANTERN, strength });
	}
	for (let { x, y } of smallFiresOf(room)) {
		let at = { x: origin.x + x, y: origin.y + y - 5 };
		open(lights.fire, at, LANTERN);
		let strength = 0.7 + 0.15 * Math.sin(time * 9 + x);
		glows.push({ glow: lights.fireGlow, at, size: LANTERN, strength });
	}
	let animal = animalIn(game, room);
	if (animal?.kind === "beetle") {
		let { high, x, y } = beetleAt(animal, room.animal);
		let at = { x: origin.x + x, y: origin.y + y - high - 6 };
		open(lights.fire, at, BEETLE_LIGHT);
		let strength = 0.6 + 0.2 * Math.sin(time * 3);
		glows.push({ glow: lights.crystalGlow, at, size: BEETLE_LIGHT, strength });
	}
	let hurt = [lostIn(game, room) ?? [], othersIn(game, room)].flat();
	for (let { x, y } of hurt.filter(({ kind }) => kind === "lost" || kind === "hurt")) {
		let at = { x: origin.x + x, y: origin.y + y - 6 };
		open(lights.fire, at, LANTERN);
		let strength = 0.55 + 0.25 * Math.sin(time * 2.2);
		glows.push({ glow: lights.fireGlow, at, size: LANTERN, strength });
	}
	for (let { burning, x, y } of room.foes) {
		if (burning <= 0) continue;
		let size = BURN.light * Math.min(1, burning / BURN.fades);
		let at = { x: origin.x + x, y: origin.y + y - 10 };
		open(lights.fire, at, size);
		glows.push({
			glow: lights.fireGlow,
			at,
			size,
			strength: 0.85 + 0.15 * Math.sin(time * 11 + x),
		});
	}
	for (let { x, y } of crownsIn(room)) {
		let at = { x: origin.x + x, y: origin.y + y };
		open(lights.fire, at, CROWN.light);
		glows.push({ glow: lights.fireGlow, at, size: CROWN.light, strength: CROWN.gold });
	}
	for (let { x, y } of sealLightsOf(scene, room)) {
		open(lights.fire, { x: origin.x + x, y: origin.y + y }, SEAL);
	}
	let circle = circleGlowOf(scene, room) ?? queenGlowOf(scene, room);
	if (circle !== null) {
		let at = { x: origin.x + circle.x, y: origin.y + circle.y };
		open(circle.glow, at, circle.size);
		glows.push({ ...circle, at });
	}
	for (let { glow, size, x, y } of lightsOf(scene)) {
		let at = { x: origin.x + x, y: origin.y + y };
		open(lights.fire, at, size);
		let strength = 0.85 + 0.15 * Math.sin(time * 11 + x);
		glows.push({
			glow: lights.spells[glow],
			at,
			size,
			strength,
		});
	}
	darkenBeyond(brush, game, sights, dark);
	place(context, night.canvas, -MARGIN, -MARGIN);

	context.save();
	context.beginPath();
	let { columns, rows } = extentOf(room);
	context.rect(origin.x, origin.y, columns * TILE, rows * TILE);
	context.clip();
	context.globalCompositeOperation = "lighter";
	let warmth = WARMTH + (1 - WARMTH) * dusk;
	for (let { at, glow, size, strength } of glows) {
		context.globalAlpha = strength * warmth;
		drawLight(context, glow, at, size);
	}
	context.restore();
}

/** Darkens again what the character's light reached past the walls; the room left behind fades. */
function darkenBeyond(brush: Brush, game: Game, sights: Sight[], dark: Night): void {
	let { night } = brush;
	let share = game.travel === null ? 1 : game.travel.time / TRAVEL_TIME;
	night.globalCompositeOperation = "source-over";
	night.fillStyle = dark.color;
	let walls = new Path2D();
	walls.rect(-MARGIN, -MARGIN, night.canvas.width, night.canvas.height);
	for (let { room, x, y } of sights) {
		let isLeft = game.travel?.from === room.id;
		if (room !== game.room && !isLeft) continue;
		let { columns, rows } = extentOf(room);
		walls.rect(x, y, columns * TILE, rows * TILE);
		if (!isLeft) continue;
		night.globalAlpha = dark.strength * share;
		night.fillRect(x, y, columns * TILE, rows * TILE);
	}
	night.save();
	night.clip(walls, "evenodd");
	night.globalCompositeOperation = "copy";
	night.globalAlpha = dark.strength;
	night.fillRect(-MARGIN, -MARGIN, night.canvas.width, night.canvas.height);
	night.restore();
	night.globalAlpha = 1;
}

/** Draws the light that a burning statue leaves around its fire, and the calm one of the guardian, by day too. */
export function drawStatueFires({ context }: Brush, { artwork, game, time }: Scene): void {
	let held = guardianLight(game);
	if (held !== null) {
		context.globalCompositeOperation = "lighter";
		context.globalAlpha = 0.24 + 0.06 * Math.sin(time * 1.6);
		drawLight(context, artwork.lights.town.window, held, 0.75);
		context.globalAlpha = 1;
		context.globalCompositeOperation = "source-over";
	}
	let fires = roomsInside(game).flatMap(({ room, x, y }) =>
		burningStatues(game, room).map((at) => ({ x: x + at.x, y: y + at.y })),
	);
	for (let at of fires) {
		context.globalCompositeOperation = "lighter";
		context.globalAlpha = 0.5 + 0.08 * Math.sin(time * 8);
		drawLight(context, artwork.lights.fireGlow, at, 0.28);
		context.globalAlpha = 1;
		context.globalCompositeOperation = "source-over";
	}
}
