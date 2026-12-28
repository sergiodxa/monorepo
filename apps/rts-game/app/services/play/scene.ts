/**
 * Draws a frame of the match: the ground, everything on it from the furthest to the nearest, what flies,
 * the cloth over what is out of sight, and the marks of the player.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Shot } from "~/app/services/engine/extensions/attack";
import type { Spot } from "~/app/services/engine/extensions/build";
import type { StructureConfig } from "~/app/services/engine/extensions/structure";
import type { Footprint } from "~/app/services/engine/grid";
import type { Entity } from "~/app/services/engine/types";
import type { World } from "~/app/services/engine/world";
import type { Look } from "~/resources/art/look";

import { ATTACK } from "~/app/services/engine/extensions/attack";
import { canPlace, configFor, tilesFor } from "~/app/services/engine/extensions/build";
import { GATHER } from "~/app/services/engine/extensions/economy";
import { HEALTH, lifeOf } from "~/app/services/engine/extensions/health";
import { MOVE } from "~/app/services/engine/extensions/move";
import { POWER } from "~/app/services/engine/extensions/power";
import { PRODUCE } from "~/app/services/engine/extensions/produce";
import { SHIELD } from "~/app/services/engine/extensions/shield";
import { NEVER, NOW, viewAt } from "~/app/services/engine/extensions/sight";
import {
	areaOf,
	footprintOf,
	isLaid,
	isStanding,
	joinsAt,
	lookAlone,
	lookOf,
	STRUCTURE,
} from "~/app/services/engine/extensions/structure";
import { ONE, TICKS } from "~/app/services/engine/math";
import { RISE, TILE } from "~/resources/art/draw";
import { DETAIL, rowOf } from "~/resources/art/sheet";

import type { Camera, Place } from "./camera";
import type { Fog } from "./fog";
import type { Ground } from "./ground";
import type { Sprite, Sprites } from "./sprites";

/** The color of each side; the first one is nature's. */
export const SIDES = ["#8b8f98", "#3f78e0", "#d8453c", "#e2b33a", "#8e52c9"] as const;

/** Milliseconds a corpse stays, and a puff of dust. */
const CORPSE_LIFE = 3500;
const PUFF_LIFE = 700;

/** The longest a blow is shown, in ticks. */
const BLOW = 12;

/** Something that is over and still fades from the page. */
interface Remains {
	kind: "blast" | "corpse" | "dust" | "mark";
	x: number;
	y: number;
	at: number;
	look: string;
	side: number;
	size: number;
}

/** What the player has in hand and on the page. */
export interface Hand {
	selected: ReadonlySet<number>;
	hovered: number;
	/** The building about to be placed and where, on more than one spot for a line of walls. */
	placing: { type: string; spots: Spot[] } | null;
	/** The corners of the box being dragged, in pixels. */
	box: { from: Place; to: Place } | null;
}

/** What a scene draws from. */
interface SceneParts {
	world: World;
	player: number;
	camera: Camera;
	sprites: Sprites;
	ground: Ground;
	fog: Fog;
	isOpen: boolean;
}

/** The drawing of a match. */
export class Scene {
	readonly #parts: SceneParts;
	#before = new Map<number, Place>();
	#shotsBefore = new Map<number, Place>();
	#remains: Remains[] = [];
	/** The still things a side has come to know, which it goes on seeing in the dark. */
	#known = new Set<number>();
	#share = 0;
	#now = 0;

	constructor(parts: SceneParts) {
		this.#parts = parts;
	}

	/** Keeps where everything is before a tick, to draw the way in between. */
	remember(): void {
		let { world } = this.#parts;
		this.#before.clear();
		for (let { id, parts, x, y } of world.entities.values()) {
			if (MOVE.id in parts) this.#before.set(id, { x, y });
		}
		this.#shotsBefore.clear();
		for (let { id, x, y } of ATTACK.sharedOf(world).shots) this.#shotsBefore.set(id, { x, y });
	}

	/** Leaves something on the ground that fades. Places are in units of the engine. */
	leave(kind: Remains["kind"], { x, y }: Place, side = 0, type = ""): void {
		let { world } = this.#parts;
		let found = world.players[side]?.types.get(type);
		let config = found?.capabilities[STRUCTURE.id] as StructureConfig | undefined;
		this.#remains.push({
			kind: kind === "corpse" && config !== undefined ? "dust" : kind,
			x: x / ONE,
			y: y / ONE,
			at: this.#now,
			look: found?.look ?? "",
			side,
			size: config === undefined ? 1 : (config.width + config.height) / 2,
		});
	}

	/** Whether the player sees something, or remembers it standing there. */
	isInSight(entity: Entity): boolean {
		let { isOpen, player, world } = this.#parts;
		if (isOpen || entity.owner === player) return true;
		let view = viewAt(world, player, entity.x, entity.y);
		if (MOVE.id in entity.parts) return view === NOW;
		if (view === NOW) this.#known.add(entity.id);
		if (entity.owner === 0) return view !== NEVER;
		return this.#known.has(entity.id);
	}

	/** Where something is now, in tiles, between its last tick and the next. */
	placeOf({ id, x, y }: Pick<Entity, "id" | "x" | "y">): Place {
		let before = this.#before.get(id);
		if (before === undefined) return { x: x / ONE, y: y / ONE };
		return {
			x: (before.x + (x - before.x) * this.#share) / ONE,
			y: (before.y + (y - before.y) * this.#share) / ONE,
		};
	}

	/** How high something floats, in tiles. */
	heightOf(entity: Entity): number {
		let { world } = this.#parts;
		if (!(MOVE.id in entity.parts)) return 0;
		let look = world.pack.data.looks[world.typeOf(entity).look] as Look;
		return "model" in look ? (look.model.hover ?? 0) : 0;
	}

	/** Draws a frame, a share of the way from the last tick to the next. */
	draw(context: CanvasRenderingContext2D, hand: Hand, share: number, now: number): void {
		this.#share = share;
		this.#now = now;
		let { camera, fog, ground, sprites, world } = this.#parts;
		context.fillStyle = "#08070a";
		context.fillRect(0, 0, camera.width, camera.height);
		ground.draw(context, camera, sprites.age);
		let seen: Array<{ entity: Entity; place: Place; depth: number }> = [];
		for (let entity of world.entities.values()) {
			let place = this.placeOf(entity);
			if (!camera.shows(camera.toPage(place.x, place.y), 220) || !this.isInSight(entity)) continue;
			let isFlat = STRUCTURE.configOf(world, entity)?.isWalkable ?? false;
			let isHigh = this.heightOf(entity) > 0.5;
			let depth = place.x + place.y + (isHigh ? 1000 : 0) - (isFlat ? 1000 : 0);
			seen.push({ entity, place, depth });
		}
		seen.sort((one, two) => one.depth - two.depth);
		if (hand.placing !== null) this.#drawPower(context, hand.placing.type);
		for (let { entity, place } of seen) this.#drawFeet(context, entity, place, hand);
		this.#drawRemains(context);
		for (let { entity, place } of seen) this.#drawEntity(context, entity, place);
		for (let shot of ATTACK.sharedOf(world).shots) this.#drawShot(context, shot);
		fog.draw(context, camera);
		for (let { entity, place } of seen) this.#drawBars(context, entity, place, hand);
		if (hand.placing !== null) this.#drawGhost(context, hand.placing);
		if (hand.box !== null) {
			let { from, to } = hand.box;
			context.strokeStyle = "#ffffff";
			context.lineWidth = 1.5;
			context.fillStyle = "#ffffff1c";
			context.fillRect(from.x, from.y, to.x - from.x, to.y - from.y);
			context.strokeRect(from.x, from.y, to.x - from.x, to.y - from.y);
		}
	}

	/** Traces the diamond of a rectangle of tiles. */
	#traceTiles(context: CanvasRenderingContext2D, { height, left, top, width }: Footprint): void {
		let { camera } = this.#parts;
		context.beginPath();
		for (let [x, y] of [
			[left, top],
			[left + width, top],
			[left + width, top + height],
			[left, top + height],
		]) {
			let spot = camera.toPage(x!, y!);
			context.lineTo(spot.x, spot.y);
		}
		context.closePath();
	}

	/** The mark under something that is selected, and where a selected building sends units. */
	#drawFeet(
		context: CanvasRenderingContext2D,
		entity: Entity,
		place: Place,
		{ hovered, selected }: Hand,
	): void {
		let { camera, player, world } = this.#parts;
		let { x, y } = camera.toPage(place.x, place.y);
		let square = footprintOf(world, entity);
		let radius = (MOVE.configOf(world, entity)?.radius ?? 0) / ONE;
		let isSelected = selected.has(entity.id);
		if (!isSelected && hovered !== entity.id) return;
		context.strokeStyle = markOf(entity.owner, player);
		context.globalAlpha = isSelected ? 1 : 0.5;
		context.lineWidth = 2;
		if (square === null) {
			let wide = (radius + 0.06) * TILE.width * camera.zoom * 0.72;
			context.beginPath();
			context.ellipse(x, y, wide, wide / 2, 0, 0, 7);
		} else this.#traceTiles(context, square);
		context.stroke();
		context.globalAlpha = 1;
		let rally = entity.owner === player ? PRODUCE.stateOf(entity)?.rally : null;
		if (!isSelected || rally === null || rally === undefined) return;
		let to = camera.toPage(rally.x / ONE, rally.y / ONE);
		context.setLineDash([6, 5]);
		context.beginPath();
		context.moveTo(x, y);
		context.lineTo(to.x, to.y);
		context.stroke();
		context.setLineDash([]);
		context.fillStyle = SIDES[player]!;
		context.fillRect(to.x - 1, to.y - 22, 2, 22);
		context.fillRect(to.x + 1, to.y - 22, 13, 9);
	}

	/** Shows that something is there, in the color of its side, while its sheet is painted. */
	#drawStandIn(context: CanvasRenderingContext2D, entity: Entity, place: Place): void {
		if (entity.owner === 0) return;
		let { camera, world } = this.#parts;
		let square = footprintOf(world, entity);
		context.fillStyle = SIDES[entity.owner]!;
		context.globalAlpha = 0.6;
		if (square !== null) {
			this.#traceTiles(context, square);
			context.fill();
		} else {
			let { x, y } = camera.toPage(place.x, place.y);
			let radius = Math.max(0.3, (MOVE.configOf(world, entity)?.radius ?? 0) / ONE);
			let wide = radius * TILE.width * camera.zoom * 0.4;
			y -= this.heightOf(entity) * RISE * camera.zoom;
			context.beginPath();
			context.ellipse(x, y - wide, wide * 0.7, wide * 1.4, 0, 0, 7);
			context.fill();
		}
		context.globalAlpha = 1;
	}

	#drawEntity(context: CanvasRenderingContext2D, entity: Entity, place: Place): void {
		let { camera } = this.#parts;
		let sprite = this.#spriteOf(entity);
		if (sprite === null) return this.#drawStandIn(context, entity, place);
		let spot = camera.toPage(place.x, place.y);
		let height = this.heightOf(entity);
		if (height > 0) {
			let sway = Math.sin(this.#now / 420 + entity.id) * 0.04;
			spot.y -= (height + sway) * RISE * camera.zoom;
		}
		let state = STRUCTURE.stateOf(entity);
		if (state === undefined || isStanding(entity)) {
			this.#stamp(context, sprite, spot, this.#frameOf(entity, sprite));
			return;
		}
		/** A site is a faint drawing that fills up from the ground. */
		let frame = { column: 0, heading: 0 };
		let { cell } = sprite;
		let scale = camera.zoom / DETAIL;
		let done = state.work / state.need;
		let top = spot.y - cell.y * scale;
		context.globalAlpha = 0.3;
		this.#stamp(context, sprite, spot, frame);
		context.globalAlpha = 1;
		context.save();
		context.beginPath();
		let tall = cell.height * scale;
		context.rect(spot.x - cell.x * scale, top + tall * (1 - done), cell.width * scale, tall);
		context.clip();
		this.#stamp(context, sprite, spot, frame);
		context.restore();
	}

	/**
	 * The sheet of the look something has now. A piece that just changed keeps its plain look until the new
	 * one is painted, and what is out of sight tells nothing of who is near it.
	 */
	#spriteOf(entity: Entity): Sprite | null {
		let { isOpen, player, sprites, world } = this.#parts;
		let color = SIDES[entity.owner]!;
		let isSeen = isOpen || viewAt(world, player, entity.x, entity.y) === NOW;
		let { isTurned } = STRUCTURE.stateOf(entity) ?? { isTurned: false };
		let config = STRUCTURE.configOf(world, entity);
		let plain = lookAlone(config, world.typeOf(entity).look, isTurned);
		if (config?.isGate === true && !isSeen) return sprites.get(plain, color);
		return sprites.get(lookOf(world, entity), color) ?? sprites.get(plain, color);
	}

	/** Which frame of its sheet shows what something is doing. */
	#frameOf(entity: Entity, { frames }: Sprite): { column: number; heading: number } {
		let { world } = this.#parts;
		let move = MOVE.stateOf(entity);
		let heading = move?.heading ?? 0;
		let time = world.tick + this.#share;
		if (move?.isMoving === true) {
			let { speed } = MOVE.configOf(world, entity)!;
			/** A whole round of the walk for each tile or so. */
			let round = (time * speed) / (ONE * 0.95) + entity.id * 0.37;
			return { column: frameAt(frames.walk, round % 1), heading };
		}
		let since = time - (ATTACK.stateOf(entity)?.struckAt ?? -1000);
		if (since >= 0 && since < BLOW) return { column: frameAt(frames.act, since / BLOW), heading };
		let isBuilding = entity.order?.kind === "build";
		if (isBuilding || GATHER.stateOf(entity)?.isWorking === true) {
			let swing = ((time + entity.id * 5) % TICKS) / TICKS;
			return { column: frameAt(frames.act, swing), heading };
		}
		return { column: frames.idle.from, heading };
	}

	/** Puts a frame of a sheet on the page with its feet on a spot. */
	#stamp(
		context: CanvasRenderingContext2D,
		{ canvas, cell, rows }: Sprite,
		{ x, y }: Place,
		{ column, heading }: { column: number; heading: number },
	): void {
		let { isMirrored, row } = rowOf(heading, rows);
		let scale = this.#parts.camera.zoom / DETAIL;
		if (isMirrored) {
			context.save();
			context.translate(x, 0);
			context.scale(-1, 1);
			context.translate(-x, 0);
		}
		context.drawImage(
			canvas,
			column * cell.width,
			row * cell.height,
			cell.width,
			cell.height,
			x - cell.x * scale,
			y - cell.y * scale,
			cell.width * scale,
			cell.height * scale,
		);
		if (isMirrored) context.restore();
	}

	/** Life, shield, and what is wrong with a building. */
	#drawBars(
		context: CanvasRenderingContext2D,
		entity: Entity,
		place: Place,
		{ hovered, selected }: Hand,
	): void {
		let { camera, player, world } = this.#parts;
		let health = HEALTH.configOf(world, entity);
		if (health === undefined) return;
		let life = lifeOf(world, entity);
		let isMarked = selected.has(entity.id) || hovered === entity.id;
		let isHurt = life < health.max && entity.owner !== 0 && isStanding(entity);
		let square = STRUCTURE.configOf(world, entity);
		let { x, y } = camera.toPage(place.x, place.y);
		let { height, width } = areaOf(world, entity);
		let bulk = (width + height) / 2;
		let up = square === undefined ? 0.95 + this.heightOf(entity) : 0.9 + bulk * 0.55;
		let top = y - up * RISE * camera.zoom;
		if (entity.owner === player && isStanding(entity) && POWER.configOf(world, entity)?.isNeeded) {
			if (this.#now % 1000 < 600 && !world.works(entity)) drawBolt(context, x, top - 16);
		}
		if (!isMarked && !isHurt) return;
		let wide = Math.max(20, bulk * 40) * camera.zoom;
		let bar = (row: number, share: number, color: string) => {
			context.fillStyle = "#120d10";
			context.fillRect(x - wide / 2 - 1, top + row - 1, wide + 2, 5);
			context.fillStyle = color;
			context.fillRect(x - wide / 2, top + row, wide * Math.max(0, Math.min(1, share)), 3);
		};
		bar(0, life / health.max, lifeColor(life / health.max));
		let shield = SHIELD.configOf(world, entity);
		if (shield === undefined || shield.max === 0) return;
		bar(-5, 1 - SHIELD.stateOf(entity)!.spent / shield.max, "#6fd6f2");
	}

	#drawShot(context: CanvasRenderingContext2D, shot: Shot): void {
		let { camera, isOpen, player, world } = this.#parts;
		if (!isOpen && viewAt(world, player, shot.x, shot.y) !== NOW) return;
		let { arc, color, shape, size } = world.pack.data.shots[shot.look]!;
		let before = this.#shotsBefore.get(shot.id) ?? { x: shot.fromX, y: shot.fromY };
		let [x, y] = [
			(before.x + (shot.x - before.x) * this.#share) / ONE,
			(before.y + (shot.y - before.y) * this.#share) / ONE,
		];
		let [fromX, fromY, toX, toY] = [shot.fromX, shot.fromY, shot.toX, shot.toY].map(
			(value) => value / ONE,
		) as [number, number, number, number];
		let way = Math.max(0.01, Math.hypot(toX - fromX, toY - fromY));
		let done = Math.min(1, Math.hypot(x - fromX, y - fromY) / way);
		let heightAt = (part: number) => 0.55 + 4 * arc * way * part * (1 - part);
		let spotAt = (part: number, placeX: number, placeY: number) => {
			let spot = camera.toPage(placeX, placeY);
			return { x: spot.x, y: spot.y - heightAt(part) * RISE * camera.zoom };
		};
		let head = spotAt(done, x, y);
		let back = Math.max(0, done - size / way);
		let tail = spotAt(back, fromX + (toX - fromX) * back, fromY + (toY - fromY) * back);
		context.strokeStyle = color;
		context.fillStyle = color;
		context.lineCap = "round";
		if (shape === "ball") {
			context.beginPath();
			context.arc(head.x, head.y, size * TILE.width * camera.zoom * 0.7, 0, 7);
			context.fill();
			context.strokeStyle = "#1a1418";
			context.lineWidth = 1;
			context.stroke();
			return;
		}
		if (shape === "spin") {
			let turn = this.#now / 60;
			let half = (size * TILE.width * camera.zoom) / 2;
			tail = { x: head.x - Math.cos(turn) * half, y: head.y - Math.sin(turn) * half };
			head = { x: head.x + Math.cos(turn) * half, y: head.y + Math.sin(turn) * half };
		}
		let line = (width: number) => {
			context.lineWidth = width * camera.zoom;
			context.beginPath();
			context.moveTo(tail.x, tail.y);
			context.lineTo(head.x, head.y);
			context.stroke();
		};
		if (shape === "beam") {
			context.globalAlpha = 0.45;
			line(6);
			context.globalAlpha = 1;
			line(2.4);
			return;
		}
		context.strokeStyle = "#1a1418";
		line(4);
		context.strokeStyle = color;
		line(2);
	}

	#drawRemains(context: CanvasRenderingContext2D): void {
		let { camera, sprites } = this.#parts;
		this.#remains = this.#remains.filter(({ at, kind }) => {
			return this.#now - at < (kind === "corpse" ? CORPSE_LIFE : PUFF_LIFE);
		});
		for (let { at, kind, look, side, size, x, y } of this.#remains) {
			let age = this.#now - at;
			let spot = camera.toPage(x, y);
			if (kind === "corpse") {
				let sprite = sprites.get(look, SIDES[side]!);
				if (sprite === null) continue;
				let fall = Math.min(1, age / 260);
				context.save();
				context.globalAlpha = Math.min(1, (CORPSE_LIFE - age) / 1200);
				context.translate(spot.x, spot.y);
				context.rotate((fall * Math.PI) / 2.15);
				this.#stamp(context, sprite, { x: 0, y: 0 }, { column: 0, heading: 1 });
				context.restore();
				continue;
			}
			let done = age / PUFF_LIFE;
			context.globalAlpha = 1 - done;
			if (kind === "mark") {
				context.strokeStyle = "#ffffff";
				context.lineWidth = 2;
				context.beginPath();
				let wide = (1 - done) * 18 * camera.zoom + 2;
				context.ellipse(spot.x, spot.y, wide, wide / 2, 0, 0, 7);
				context.stroke();
			} else if (kind === "blast") {
				for (let [share, color] of [
					[1, "#5a4a42"],
					[0.75, "#f08a2c"],
					[0.4, "#fff1b8"],
				] as const) {
					let wide = (14 + Math.sqrt(done) * 46) * share * camera.zoom;
					context.fillStyle = color;
					context.beginPath();
					context.arc(spot.x, spot.y - wide * 0.45, wide, 0, 7);
					context.fill();
				}
			} else {
				context.fillStyle = "#c9b99c";
				for (let puff = 0; puff < size * 5; puff++) {
					let angle = puff * 2.4;
					let far = (0.2 + ((puff * 37) % 100) / 160) * size * (0.6 + done);
					let wide = (4 + (puff % 3) * 3 + done * 8) * camera.zoom;
					context.beginPath();
					context.arc(
						spot.x + Math.cos(angle) * far * 32 * camera.zoom,
						spot.y + Math.sin(angle) * far * 16 * camera.zoom - done * 24 * camera.zoom,
						wide,
						0,
						7,
					);
					context.fill();
				}
			}
			context.globalAlpha = 1;
		}
		context.globalAlpha = 1;
	}

	/** The building in hand over the ground it would take, every piece of it when it is a line. */
	#drawGhost(
		context: CanvasRenderingContext2D,
		{ spots, type }: NonNullable<Hand["placing"]>,
	): void {
		let { camera, player, sprites, world } = this.#parts;
		let config = configFor(world, player, type);
		let { look } = world.players[player]!.types.get(type)!;
		let line = new Set(spots.map(({ left, top }) => top * world.grid.width + left));
		let lookAt = ({ isTurned, left, top }: Spot): string => {
			if (config === undefined || !isLaid(config)) return lookAlone(config, look, isTurned);
			let ways = joinsAt(world, player, config.joins!, left, top, line);
			return ways === 0 ? look : `${look}-${ways}`;
		};
		let inOrder = spots.toSorted((one, two) => one.left + one.top - two.left - two.top);
		for (let spot of inOrder) {
			let fits = canPlace(world, player, type, spot);
			let tiles = tilesFor(world, player, type, spot);
			this.#traceTiles(context, tiles);
			context.fillStyle = fits ? "#58d06866" : "#e0453c77";
			context.fill();
			let sprite = sprites.get(lookAt(spot), SIDES[player]!) ?? sprites.get(look, SIDES[player]!);
			if (sprite === null) continue;
			context.globalAlpha = fits ? 0.75 : 0.35;
			let { height, left, top, width } = tiles;
			let middle = camera.toPage(left + width / 2, top + height / 2);
			this.#stamp(context, sprite, middle, { column: 0, heading: 0 });
			context.globalAlpha = 1;
		}
	}

	/** How far the energy of a side goes, while it places what needs it or gives it. */
	#drawPower(context: CanvasRenderingContext2D, type: string): void {
		let { camera, player, world } = this.#parts;
		if (!(POWER.id in world.players[player]!.types.get(type)!.capabilities)) return;
		for (let entity of world.entities.values()) {
			let gives = POWER.configOf(world, entity)?.gives ?? 0;
			if (entity.owner !== player || gives === 0 || !isStanding(entity)) continue;
			let { x, y } = camera.toPage(entity.x / ONE, entity.y / ONE);
			let wide = (gives / ONE) * TILE.width * Math.SQRT1_2 * camera.zoom;
			context.fillStyle = "#6fe6f51f";
			context.strokeStyle = "#6fe6f5";
			context.lineWidth = 1.5;
			context.beginPath();
			context.ellipse(x, y, wide, wide / 2, 0, 0, 7);
			context.fill();
			context.stroke();
		}
	}
}

/** The column of a moment of an animation. */
function frameAt({ count, from }: { from: number; count: number }, share: number): number {
	return from + Math.min(count - 1, Math.floor(share * count));
}

/** The color of the mark under something: one's own, nature or an enemy. */
function markOf(owner: number, player: number): string {
	if (owner === player) return "#7dff8a";
	return owner === 0 ? "#ffe27a" : "#ff6a5c";
}

/** Green, yellow or red by how much life is left. */
export function lifeColor(share: number): string {
	if (share > 0.6) return "#5fd35f";
	return share > 0.3 ? "#ecc53e" : "#e5503f";
}

/** The sign of a building without energy. */
function drawBolt(context: CanvasRenderingContext2D, x: number, y: number): void {
	context.beginPath();
	for (let [dx, dy] of [
		[3, -12],
		[-7, 2],
		[-1, 2],
		[-3, 12],
		[7, -2],
		[1, -2],
	]) {
		context.lineTo(x + dx!, y + dy!);
	}
	context.closePath();
	context.fillStyle = "#ffd94a";
	context.strokeStyle = "#1a1418";
	context.lineWidth = 3;
	context.stroke();
	context.fill();
}
