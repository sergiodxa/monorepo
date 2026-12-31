/**
 * What the world below puts in a room and changes with time: water and lava that move, spikes, slits, the
 * doors that shut, undergrowth that gives away who is in it, and the marks of the story.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { iife } from "@sdxc/iife";

import type { Game } from "~/app/services/game/engine";
import type { Room, Side, Vector } from "~/app/services/game/types";
import type { RoomWorld } from "~/app/services/game/world/types";
import type { Artwork } from "~/resources/art/artwork";
import type { Placement } from "~/resources/art/layout";
import type { WorldPicture } from "~/resources/art/strata/pictures";

import { doorOffset, isDen, isLair, isShut, TILE } from "~/app/services/game/floor";
import { isBoss } from "~/app/services/game/foes/bosses";
import { isBeaten } from "~/app/services/game/foes/state";
import { lostIn } from "~/app/services/game/guildmates/lost";
import { whoFell } from "~/app/services/game/risen";
import { SLITS as SLIT_TIMES } from "~/app/services/game/world/balance";
import { isLitRoom } from "~/app/services/game/world/lit";
import { destinationsFrom, hasCarrier } from "~/app/services/game/world/memory";
import { crystalGlow } from "~/app/services/game/world/story";
import { hasSafeZone, isThreshold, stratumOf } from "~/app/services/game/world/strata";
import { spikesAt } from "~/app/services/game/world/traps";
import { place, sizeOf, snap } from "~/resources/art/sprite";
import {
	ABYSS_DOOR,
	DOOR_FRAMES,
	layDoor,
	layFrame,
	SEAL_FRAMES,
	SLITS,
	SPIKES,
	TERRAIN_FRAMES,
} from "~/resources/art/strata/index";

import type { Brush, Scene, Standing } from "./scene";

import { aftermathOf } from "./aftermath";
import { castShadow } from "./brush";
import { isLying } from "./creatures";
import { drawLairDoor } from "./lair";
import { drawFallen, drawLying } from "./loot";
import { drawDetailGround } from "./styles/draw";

/** How many moments of the water go by in a second. */
const FLOW = 3;

/** The seconds a slit glows before its arrow leaves it. */
const AIMING = 0.45;

/** The seconds the doors of a room take to shut or to open, and the great door of the Abyss to open. */
const DOOR_TIME = { room: 0.3, abyss: 1.8 } as const;

/** How close something has to be to a thicket to move it, in units. */
const BRUSHES = 13;

/** How close the character has to be to read what is carved on a wall, in units. */
const READING = 44;

/** The spikes of each state of the rules. */
const SPIKE_TILES = { down: SPIKES.down, warning: SPIKES.rising, up: SPIKES.up } as const;

/** When the doors of a room last changed, which is what lets them move. */
const DOORS = new WeakMap<Room, { isShut: boolean; since: number }>();

/** The last moment the great door of a playthrough was seen shut. */
const SEALED = new WeakMap<Game, number>();

/** Whether the room the character is in can be drawn; it has its stratum painted when it is not. */
export function isPainted({ artwork, game }: Scene): boolean {
	let { world } = game.room;
	if (game.place !== "floor" || world === undefined) return true;
	return artwork.stratumOf(world, game.floor) !== null;
}

/**
 * Whether the room the character is in can be drawn, with its own stratum or with one of the same stone while its own is
 * painted. It is asked for before the others, so nobody walks in the dark because of a floor still far away.
 */
export function isShown({ artwork, game }: Scene): boolean {
	let { world } = game.room;
	if (game.place !== "floor" || world === undefined) return true;
	return artwork.shownIn(world, game.floor) !== null;
}

/** The floors whose stratum may be needed next from where the character is. */
function floorsAhead({ floor, place, progress, room }: Game): number[] {
	if (place !== "floor") return [1, ...progress.passages, ...progress.world.cities];
	let trips = hasCarrier(room) ? destinationsFrom(progress.world, floor) : [];
	return [floor + 1, Math.max(1, floor - 1), ...trips];
}

/**
 * Has the strata the character may go to next painted while they are still on their way, with the plain floor of the
 * lit places apart, so nobody waits in the dark for a safe zone.
 */
export function paintAhead(artwork: Artwork, game: Game): void {
	let { world } = game.progress;
	if (world === undefined) return;
	for (let floor of floorsAhead(game)) {
		let { id, rules, style } = stratumOf(game.seed, floor, world);
		artwork.stratumOf({ stratum: id, rules, style }, floor);
		if (hasSafeZone(floor) || isThreshold(floor))
			artwork.stratumOf({ kind: "safe", stratum: id, rules, style }, floor);
	}
	let own =
		game.place === "floor" ? game.rooms.filter((room) => isLitRoom(room) || isDen(room)) : [];
	for (let room of own) {
		if (room.world !== undefined && !isLair(room)) artwork.stratumOf(room.world, game.floor);
	}
	let lair = game.room.fixtures.some(({ kind }) => kind === "lair-stairs")
		? game.rooms.find(isLair)
		: undefined;
	if (lair?.world !== undefined) artwork.stratumOf(lair.world, game.floor);
}

/** How far a door is from shut, as one of its moments, or null once it is out of sight. */
function doorFrame(room: Room, time: number): number | null {
	let shut = isShut(room);
	let known = DOORS.get(room);
	if (known === undefined || known.isShut !== shut) {
		let isNew = known === undefined;
		known = { isShut: shut, since: isNew ? -Infinity : time };
		DOORS.set(room, known);
	}
	let share = Math.min(1, (time - known.since) / DOOR_TIME.room);
	let frame = Math.floor((shut ? 1 - share : share) * DOOR_FRAMES);
	return frame >= DOOR_FRAMES ? null : frame;
}

/** Whether the stairs of a room stay chained because its boss still fights. */
export function isChained({ foes, world }: Room): boolean {
	return world?.kind === "boss" && foes.some((foe) => isBoss(foe.species) && !isBeaten(foe));
}

/** A moment of the light of a seal, that goes back and forth. */
function sealFrame(time: number): number {
	return Math.round(((Math.sin(time * 2.4) + 1) / 2) * (SEAL_FRAMES - 1));
}

/** The tiles of the great door, against the far wall, at one of its moments. */
function layAbyssDoor(moment: string, x: number): Placement[] {
	let { columns, rows } = ABYSS_DOOR;
	return Array.from({ length: columns * rows }, (_, index) => {
		let [column, row] = [index % columns, Math.floor(index / columns)];
		return {
			tile: `abyss-door-${moment}-${column}-${row}`,
			x: x + (column - columns / 2) * TILE,
			y: row * TILE,
		};
	});
}

/** The great door of the room it is in: shut and breathing, opening, or open for good. */
function abyssDoorOf(game: Game, room: Room, world: RoomWorld, time: number): Placement[] {
	let shut = world.fixtures.find(({ kind }) => kind === "abyss-door");
	if (shut !== undefined) {
		SEALED.set(game, time);
		let light = Math.round(((Math.sin(time * 1.1) + 1) / 2) * (ABYSS_DOOR.shut - 1));
		return layAbyssDoor(`shut-${light}`, shut.x);
	}
	let stairs = room.fixtures.find(({ kind }) => kind === "stairs-down");
	if (world.kind !== "threshold" || stairs === undefined) return [];
	let share = (time - (SEALED.get(game) ?? -Infinity)) / DOOR_TIME.abyss;
	let step = Math.min(ABYSS_DOOR.opening - 1, Math.floor(share * ABYSS_DOOR.opening));
	return layAbyssDoor(`open-${step}`, stairs.x);
}

/** How brightly the veins of crystal glow now, from 0 to 1, and always the same with less motion. */
export function crystalNow({ effects, game, time }: Scene): number {
	let { world } = game.progress;
	return world === undefined ? 0 : crystalGlow(world, game.floor, effects.calm ? null : time);
}

/** Draws what lies on the floor and on the walls of a room, at this moment. */
export function drawWorldGround(
	brush: Brush,
	scene: Scene,
	room: Room,
	picture: WorldPicture,
): void {
	let { context } = brush;
	let { game, time } = scene;
	let { world } = room;
	if (world === undefined) return;
	let { layout, stratum } = picture;
	let { clock } = game;
	let put = (tile: Placement) => stratum.sheet.draw(context, tile);
	for (let tile of layout.moving[Math.floor(time * FLOW) % TERRAIN_FRAMES]!) put(tile);
	let spikes = SPIKE_TILES[spikesAt(room, clock)];
	for (let at of layout.spikes) put({ tile: spikes, ...at });
	for (let { offset, side, x, y } of layout.slits) {
		let { every } = SLIT_TIMES;
		let left = every - ((((clock - offset) % every) + every) % every);
		let isAiming = room.foes.length > 0 && left < AIMING;
		put({ tile: `${isAiming ? SLITS.aiming : SLITS.idle}-${side}`, x, y });
	}
	context.globalAlpha = crystalNow(scene);
	for (let { awake, from } of picture.crystals) place(context, awake, from.x, from.y);
	context.globalAlpha = 1;
	for (let { kind, x, y } of world.fixtures) {
		if (kind !== "carving") continue;
		let isNear = Math.hypot(game.hero.x - x, game.hero.y - y) < READING;
		let name = isNear && room === game.room ? "carving-lit" : "carving";
		for (let half of [0, 1])
			put({ tile: `${name}-${half}-0`, x: x + (half - 1) * TILE, y: TILE * 2 });
	}
	for (let tile of abyssDoorOf(game, room, world, time)) put(tile);
	drawLairDoor(brush, scene, room, picture);
	drawDetailGround(brush, scene, room, put);
	for (let side of Object.keys(room.doors) as Side[])
		for (let tile of layFrame(side, doorOffset(room, side))) put(tile);
	let frame = doorFrame(room, time);
	if (frame === null) return;
	for (let side of Object.keys(room.doors) as Side[]) {
		for (let tile of layDoor("door", side, frame, doorOffset(room, side))) put(tile);
		if (world.kind !== "boss" || frame > 0) continue;
		for (let tile of layDoor("seal", side, sealFrame(time), doorOffset(room, side))) put(tile);
	}
}

/** Draws the chains that keep the stairs of a boss shut, over them. */
export function drawChains({ context }: Brush, { game, time }: Scene, picture: WorldPicture): void {
	let stairs = game.room.fixtures.find(({ kind }) => kind === "stairs-down");
	if (stairs === undefined || !isChained(game.room)) return;
	for (let index = 0; index < 4; index++) {
		let [column, row] = [index % 2, index >> 1];
		picture.stratum.sheet.draw(context, {
			tile: `seal-up-${sealFrame(time)}-${column}-${row}`,
			x: stairs.x + (column - 1) * TILE,
			y: stairs.y + (row - 1) * TILE,
		});
	}
}

/** Everybody on foot in a room who can move the undergrowth: the character and the foes that walk. */
function walkersOf({ hero, room }: Game): Vector[] {
	let walking = room.foes.filter(({ action }) => action.kind !== "idle");
	return hero.moving ? [hero, ...walking] : walking;
}

/** The undergrowth of the room, each thicket at its turn, leaning where someone goes through it. */
export function thicketsOf(
	{ context }: Brush,
	{ game, time }: Scene,
	room: Room,
	picture: WorldPicture,
): Standing[] {
	let { sheet } = picture.stratum;
	let walkers = room === game.room ? walkersOf(game) : [];
	let waiting = room.foes.filter(({ action }) => action.kind === "idle");
	return picture.layout.thickets.map(({ tile, x, y }) => {
		let isNear = (one: Vector) => Math.hypot(one.x - x - TILE / 2, one.y - y - TILE / 2) < BRUSHES;
		let lean = iife(() => {
			if (walkers.some(isNear)) return 1 + (Math.floor(time * 7) % 2);
			let isBreathing = (time * 0.4 + x * 0.013) % 1 < 0.12;
			return isBreathing && waiting.some(isNear) ? 1 : 0;
		});
		let name = tile.replace(/-0-lower$/, `-${lean}`);
		return {
			y: y + TILE,
			draw: () => {
				sheet.draw(context, { tile: `${name}-upper`, x, y: y - TILE });
				sheet.draw(context, { tile: `${name}-lower`, x, y });
			},
		};
	});
}

/** Whether the body of a room is on its feet or on its way back down, when it is drawn as a foe. */
function isUp(scene: Scene, room: Room): boolean {
	let falling = aftermathOf(scene).bodies.map(({ foe }) => foe);
	return [...room.foes, ...falling].some((foe) => foe.risen !== undefined && !isLying(foe));
}

/** The ones who fell in the room or wait hurt in it, the statue of its square, and each of its marks that stands. */
export function marksOf(brush: Brush, scene: Scene, room: Room): Standing[] {
	let { artwork, game } = scene;
	let fixtures = [...(room.world?.fixtures ?? []), ...[lostIn(game, room) ?? []].flat()];
	return fixtures.flatMap(({ kind, used, who, x, y }): Standing[] => {
		if ((kind === "lost" || kind === "remains") && who !== undefined) {
			let draw = () => drawLying(brush, artwork.lost[who][kind], { x, y });
			return [{ y: y - TILE / 2, draw }];
		}
		if (kind === "fallen") {
			if (isUp(scene, room)) return [];
			let who = { index: whoFell(game.floor, room.id), isSearched: used === true };
			return [{ y: y - TILE / 2, draw: () => drawFallen(brush, artwork, { x, y }, who) }];
		}
		if (kind !== "shrine") return [];
		let picture = artwork.statues.guardian;
		let { height, width } = sizeOf(picture);
		let draw = () => {
			castShadow(brush, x, y);
			place(brush.context, picture, snap(x - width / 2), y - height);
		};
		return [{ y, draw }];
	});
}
