/**
 * Draws a frame of the dungeon: the ground, everything that stands on it from the back to the front, and
 * over them the marks of what just happened and what the player is about to do.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Direction, FigureId, Point, Pose } from "~/app/services/game/types";
import type { Art, Picture } from "~/resources/art/types";

import { STEPS_PER_SECOND } from "~/app/services/game/types";
import { FRAMES_PER_SECOND, TILE_HEIGHT, TILE_WIDTH } from "~/resources/art/types";

import type { Camera, Region } from "./camera";
import type { Layer } from "./depth";
import type { Effect, Effects } from "./effects";
import type { FloorWorld } from "./floors";
import type { Selected, Target } from "./selection";
import type { Plan, ToolId } from "./tools";

import { depthOf, rocksInFront } from "./depth";
import { createCanvas, Ground } from "./ground";
import { centerOf, toPixels } from "./iso";
import { LENS, lensAt } from "./lens";
import { LightField } from "./light";
import { lightsOf } from "./lights";
import { isSame } from "./selection";
import { mirror, Shades, toneOf } from "./shades";
import { orderOf } from "./tools";

/** Milliseconds between two looks at the light. */
const LIGHT_EVERY = 50;

/** Art pixels around the page whose light is ready before the view gets there. */
const MARGIN = 48;

/** The dark past the edges of the floor. */
const NIGHT = "#07060d";

const GOOD = "#8ee07a";
const BAD = "#ff6f5e";
const PICKED = "#ffe9a8";
const TEXT = "600 13px ui-sans-serif, system-ui, sans-serif";

/** Milliseconds a refusal is on the page, and how many of them each blink of its tile takes. */
export const REFUSED_FOR = 1600;
const BLINK = 160;

/** Something the player asked for and could not have. */
export interface Refused {
	/** Why, in words. */
	text: string;
	/** The tile that refused, which may be past the edge of the floor. */
	tile: Point;
	/** Where the pointer was, in screen pixels. */
	at: Point;
	born: number;
}

/** What the scene shows of the player, with its places in the whole dungeon. */
export interface Hand {
	selected: Selected | null;
	hovered: Selected | null;
	plan: Plan | null;
	/** What the pointer says of the plan: why it is refused, or what the whole line costs. */
	label: { text: string; isBad: boolean } | null;
	pointer: Point | null;
	/** The pointer is a finger, which hides what is under it. */
	isFinger: boolean;
	refused: Refused | null;
	/** The digging tool is in the hand: the walls are cut and the tiles of the rock are marked. */
	isDigging: boolean;
	/** The reader asked for less motion. */
	isStill: boolean;
}

/** Something to draw, with its place in the order. */
interface Item {
	depth: number;
	draw: () => void;
}

/** The drawing of one floor. It works with the places of the floor, and answers with those of the dungeon. */
export class Scene {
	/** Where everything that can be clicked is, from the back to the front. */
	targets: Target[] = [];
	readonly ground: Ground;
	readonly #field: LightField;
	readonly #shades = new Shades();
	readonly #patch = createCanvas(TILE_WIDTH, TILE_HEIGHT * 2);
	/** Where people come in. */
	readonly #arrival: Picture;
	#litAt = -Infinity;
	#litRegion: Region | null = null;

	constructor(
		readonly world: FloorWorld,
		readonly art: Art,
		readonly camera: Camera,
		readonly effects: Effects,
	) {
		this.ground = new Ground(world, art);
		this.#field = new LightField(world);
		this.#arrival = this.#drawArrival();
	}

	/** Draws the floor as it is at `now`, in milliseconds. */
	draw(context: CanvasRenderingContext2D, given: Hand, now: number): void {
		this.world.sync();
		let hand = this.#place(given);
		let { camera, ground } = this;
		let region = camera.region;
		this.#light(region, hand, now);
		context.setTransform(1, 0, 0, 1, 0, 0);
		context.imageSmoothingEnabled = false;
		context.fillStyle = NIGHT;
		context.fillRect(0, 0, camera.width, camera.height);
		let { origin, scale } = camera;
		context.setTransform(scale, 0, 0, scale, origin.x, origin.y);
		context.drawImage(ground.image, ground.left, ground.top);
		if (hand.isDigging) this.#drawGrid(context);
		if (hand.plan !== null) this.#drawPlan(context, hand.plan, "floor");
		this.targets = [];
		if (!this.world.isLast) this.#drawStairsDown(context, hand);
		for (let item of this.#itemsOf(context, region, hand, now)) item.draw();
		if (hand.plan !== null) {
			this.#drawPlan(context, hand.plan, "rock");
			this.#drawGhost(context, hand.plan);
		}
		if (hand.refused !== null) this.#drawRefused(context, hand.refused, hand.isStill, now);
		this.#drawBars(context, region, hand);
		this.#drawEffects(context, hand.isStill, now);
		context.setTransform(1, 0, 0, 1, 0, 0);
		if (hand.isFinger && hand.plan !== null) this.#drawLens(context, hand);
		this.#drawLabel(context, hand);
	}

	/** Stairs whose way goes toward the back stand on the other wall, so whoever comes out of them is seen. */
	#drawArrival(): Picture {
		let { art, world } = this;
		if (world.isFirst) return art.entrance();
		let stairs = art.stairs("up");
		return world.core.x < world.entrance.x ? mirror(stairs) : stairs;
	}

	/** What the player does, with its places on this floor. */
	#place(hand: Hand): Hand {
		let { plan, refused } = hand;
		let { world } = this;
		return {
			...hand,
			plan: plan && { ...plan, tiles: plan.tiles.map((tile) => world.toLocal(tile)) },
			refused: refused && { ...refused, tile: world.toLocal(refused.tile) },
		};
	}

	/** Draws the stairs down as part of the ground, so whoever is near them is always drawn over. */
	#drawStairsDown(context: CanvasRenderingContext2D, hand: Hand): void {
		let { art, world } = this;
		let at = centerOf(world.core);
		let picture = art.stairs("down");
		let selected: Selected = { kind: "stairs", to: "down", floor: world.index };
		let place = toPixels(at);
		let left = Math.round(place.x) - picture.anchorX;
		let top = Math.round(place.y) - picture.anchorY;
		let { height, image, width, x, y } = picture;
		context.drawImage(image, x, y, width, height, left, top, width, height);
		let isPicked = isSame(hand.selected, selected);
		if (isPicked || isSame(hand.hovered, selected)) {
			ring(context, at, isPicked ? PICKED : "#ffffff", isPicked);
		}
		this.targets.push({ selected, left, top, right: left + width, bottom: top + height });
	}

	/** Works the light out again when it is old, or when the page shows more than was lit. */
	#light(region: Region, hand: Hand, now: number): void {
		let isChanged = this.ground.update(hand.isDigging);
		let lit = this.#litRegion;
		let isCovered =
			lit !== null &&
			lit.left <= region.left &&
			lit.top <= region.top &&
			lit.right >= region.right &&
			lit.bottom >= region.bottom;
		let isOld = now - this.#litAt >= LIGHT_EVERY;
		if (!isOld && !isChanged && isCovered) return;
		if (isOld || isChanged) {
			this.#field.shine(lightsOf(this.world, hand.isStill ? 1 : Math.floor(now / 180)));
			this.#litAt = now;
		}
		this.#litRegion = {
			left: region.left - MARGIN,
			top: region.top - MARGIN,
			right: region.right + MARGIN,
			bottom: region.bottom + MARGIN,
		};
		this.ground.light(this.#field, this.#litRegion);
	}

	/** Everything that stands on the ground and is on the page, in the order to draw it. */
	#itemsOf(context: CanvasRenderingContext2D, region: Region, hand: Hand, now: number): Item[] {
		let { art, effects, world } = this;
		let items: Item[] = [];
		let rocks = new Set<number>();
		let add = (thing: {
			at: Point;
			picture: Picture;
			selected: Selected | null;
			layer: Layer;
			glows?: boolean;
			lift?: number;
			isHit?: boolean;
		}) => {
			let { at, layer, lift = 0, picture, selected } = thing;
			let place = toPixels(at);
			let left = Math.round(place.x) - picture.anchorX;
			let top = Math.round(place.y) - picture.anchorY - lift;
			let [right, bottom] = [left + picture.width, top + picture.height];
			if (right < region.left || left > region.right) return;
			if (bottom < region.top || top > region.bottom) return;
			let isPicked = isSame(hand.selected, selected) && selected !== null;
			let isHovered = isSame(hand.hovered, selected) && selected !== null;
			if (layer !== "flat") for (let rock of rocksInFront(world, at)) rocks.add(rock);
			items.push({
				depth: depthOf(at, layer),
				draw: () => {
					if (isPicked || isHovered) ring(context, at, isPicked ? PICKED : "#ffffff", isPicked);
					let shown = picture;
					if (thing.isHit === true) shown = this.#shades.flash(picture);
					else if (thing.glows !== true) {
						shown = this.#shades.of(picture, toneOf(this.#field.brightnessAt(at)));
					}
					let { height, image, width, x, y } = shown;
					context.drawImage(image, x, y, width, height, left, top, width, height);
					if (selected !== null) this.targets.push({ selected, ...tighten(left, top, picture) });
				},
			});
		};

		let core = centerOf(world.core);
		let fullness = world.capacity === 0 ? 0 : world.ether / world.capacity;
		let beat = hand.isStill ? 0 : Math.floor(now / 120);
		if (world.isLast) {
			add({
				at: core,
				picture: art.core(fullness, beat),
				selected: { kind: "core" },
				layer: "standing",
				glows: true,
			});
		}
		add({
			at: centerOf(world.entrance),
			picture: this.#arrival,
			selected: world.isFirst
				? { kind: "entrance" }
				: { kind: "stairs", to: "up", floor: world.index },
			layer: "lying",
		});
		world.tiles.forEach(({ piece }, index) => {
			if (piece === null) return;
			let [x, y] = [index % world.width, Math.floor(index / world.width)];
			let isSpent = piece.id === "chest" ? piece.gold <= 0 : piece.rearm > 0;
			add({
				at: { x: x + 0.5, y: y + 0.5 },
				picture: art.piece(piece.id, isSpent ? "spent" : "ready"),
				selected: { kind: "piece", x, y: y + world.top },
				layer: piece.id === "chest" || piece.id === "nest" ? "standing" : "flat",
			});
		});
		for (let { id, kind, x, y } of world.belongings) {
			let picture = art.belongings(kind);
			add({ at: { x, y }, picture, selected: { kind: "belongings", id }, layer: "lying" });
		}
		let addFigure = (
			one: Point & { id: string; pose: Pose; poseSteps: number; direction: Direction },
			figure: FigureId,
			kind: "adventurer" | "monster",
		) => {
			let frame = Math.floor((one.poseSteps / STEPS_PER_SECOND) * FRAMES_PER_SECOND[one.pose]);
			add({
				at: one,
				picture: art.figure(figure, one.pose, one.direction, frame),
				selected: { kind, id: one.id },
				layer: "standing",
				isHit: !hand.isStill && effects.flashOf(one.id, now) > 0,
			});
		};
		for (let monster of world.monsters) addFigure(monster, monster.species, "monster");
		for (let one of world.adventurers) addFigure(one, one.class, "adventurer");
		for (let anima of world.animas) {
			let lift = hand.isStill ? 6 : 6 + Math.round(Math.sin(now / 420 + anima.x) * 2);
			add({
				at: anima,
				picture: art.anima(anima.class, beat),
				selected: null,
				layer: "floating",
				glows: true,
				lift,
			});
		}
		for (let index of rocks) {
			let [x, y] = [index % world.width, Math.floor(index / world.width)];
			items.push({ depth: x + y + 1, draw: () => this.#drawRock(context, x, y) });
		}
		return items.toSorted((one, other) => one.depth - other.depth);
	}

	/** Draws a block again as the ground has it, light included, over what stands behind it. */
	#drawRock(context: CanvasRenderingContext2D, x: number, y: number): void {
		let { ground } = this;
		let height = ground.heights[y * this.world.width + x] ?? null;
		if (height === null || ground.riseOf(height) === 0) return;
		let picture = this.art.rock(x, y, height);
		let { canvas, context: patch } = this.#patch;
		if (canvas.width < picture.width || canvas.height < picture.height) {
			canvas.width = Math.max(canvas.width, picture.width);
			canvas.height = Math.max(canvas.height, picture.height);
		}
		let center = toPixels({ x: x + 0.5, y: y + 0.5 });
		let left = Math.round(center.x - picture.anchorX);
		let top = Math.round(center.y - picture.anchorY);
		let { height: tall, image, width: wide } = picture;
		patch.globalCompositeOperation = "copy";
		patch.drawImage(image, picture.x, picture.y, wide, tall, 0, 0, wide, tall);
		patch.globalCompositeOperation = "source-in";
		patch.drawImage(ground.image, ground.left - left, ground.top - top);
		context.drawImage(canvas, 0, 0, wide, tall, left, top, wide, tall);
	}

	/** Marks the tiles of the whole floor, at the height of the rock that is still buried. */
	#drawGrid(context: CanvasRenderingContext2D): void {
		let { height, width } = this.world;
		let rise = this.ground.riseOf("buried");
		context.beginPath();
		for (let line = 0; line <= width; line += 1) trace(context, line, 0, line, height, rise);
		for (let line = 0; line <= height; line += 1) trace(context, 0, line, width, line, rise);
		context.strokeStyle = "rgb(170 160 220 / 0.13)";
		context.lineWidth = 1;
		context.stroke();
	}

	/**
	 * Paints the tiles a tool would change. The floor goes under whoever stands on it, and the top of
	 * the rock over everything, since blocks are drawn again in front of the figures.
	 */
	#drawPlan(context: CanvasRenderingContext2D, plan: Plan, ground: "floor" | "rock"): void {
		for (let { isDone, refusal, x, y } of plan.tiles) {
			let height = this.ground.heights[y * this.world.width + x] ?? null;
			if ((height === null) !== (ground === "floor")) continue;
			let rise = height === null ? 0 : this.ground.riseOf(height);
			let color = refusal === null ? GOOD : BAD;
			diamond(context, x, y, rise);
			context.globalAlpha = isDone ? 0.12 : 0.34;
			context.fillStyle = color;
			context.fill();
			context.globalAlpha = isDone ? 0.4 : 1;
			context.strokeStyle = color;
			context.lineWidth = 1;
			context.stroke();
			context.globalAlpha = 1;
		}
	}

	/** Fills the tile that refused, blinking at first so the eye goes there. */
	#drawRefused(
		context: CanvasRenderingContext2D,
		{ born, tile }: Refused,
		isStill: boolean,
		now: number,
	): void {
		let blink = Math.floor((now - born) / BLINK);
		let isDim = !isStill && blink < 5 && blink % 2 === 1;
		let height = this.ground.heights[tile.y * this.world.width + tile.x] ?? null;
		diamond(context, tile.x, tile.y, height === null ? 0 : this.ground.riseOf(height));
		context.globalAlpha = isDim ? 0.2 : 0.75;
		context.fillStyle = BAD;
		context.fill();
		context.globalAlpha = 1;
		context.strokeStyle = "#ffd9d2";
		context.lineWidth = 1.5;
		context.stroke();
	}

	/** Draws what would stand on the tile. */
	#drawGhost(context: CanvasRenderingContext2D, plan: Plan): void {
		let tile = plan.tiles.at(-1);
		let picture = tile === undefined ? null : this.#pictureOf(plan.tool);
		if (tile === undefined || picture === null) return;
		let { x, y } = toPixels(centerOf(tile));
		let { height, image, width } = picture;
		context.globalAlpha = tile.refusal === null ? 0.75 : 0.4;
		context.drawImage(
			image,
			picture.x,
			picture.y,
			width,
			height,
			Math.round(x) - picture.anchorX,
			Math.round(y) - picture.anchorY,
			width,
			height,
		);
		context.globalAlpha = 1;
	}

	#pictureOf(tool: ToolId): Picture | null {
		let order = orderOf(tool, { x: 0, y: 0 });
		if (order.do === "place") return this.art.piece(order.piece, "ready");
		if (order.do === "summon") return this.art.figure(order.species, "stand", "x-", 0);
		return null;
	}

	/** A bar over whoever is hurt or picked. */
	#drawBars(context: CanvasRenderingContext2D, region: Region, hand: Hand): void {
		let { adventurers, monsters } = this.world;
		let draw = (
			one: Point & { health: number; id: string; maxHealth: number },
			figure: FigureId,
			color: string,
		) => {
			let isPicked = hand.selected !== null && "id" in hand.selected && hand.selected.id === one.id;
			if (one.health >= one.maxHealth && !isPicked) return;
			let { x, y } = toPixels(one);
			if (x < region.left || x > region.right || y < region.top) return;
			let { anchorY } = this.art.figure(figure, "stand", "x+", 0);
			let [left, top] = [Math.round(x) - 10, Math.round(y) - anchorY - 4];
			let share = Math.max(0, Math.min(1, one.health / one.maxHealth));
			context.fillStyle = "#0b0a12";
			context.fillRect(left - 1, top - 1, 22, 4);
			context.fillStyle = "#3a3448";
			context.fillRect(left, top, 20, 2);
			context.fillStyle = color;
			context.fillRect(left, top, Math.ceil(20 * share), 2);
		};
		for (let one of monsters) draw(one, one.species, "#b6e05a");
		for (let one of adventurers) draw(one, one.class, "#ff8a6a");
	}

	#drawEffects(context: CanvasRenderingContext2D, isStill: boolean, now: number): void {
		let marks = this.effects.marks.filter((mark) => this.world.has(mark));
		for (let effect of marks.map((mark) => this.world.toLocal(mark))) {
			let age = (now - effect.born) / effect.life;
			if (age < 0 || age >= 1) continue;
			if (effect.kind === "number") this.#drawNumber(context, effect, age, isStill);
			else if (effect.kind === "ring") drawWave(context, effect, isStill ? 0.5 : age);
			else if (!isStill) drawBurst(context, effect, age);
		}
	}

	/** A number that rises over a figure, at the size of the page's text. */
	#drawNumber(
		context: CanvasRenderingContext2D,
		effect: Effect,
		age: number,
		isStill: boolean,
	): void {
		let { camera } = this;
		let { x, y } = camera.toScreen(toPixels(effect));
		let rise = 46 * camera.scale + (isStill ? 0 : age * 22 * camera.density);
		context.save();
		context.setTransform(camera.density, 0, 0, camera.density, x, y - rise);
		context.globalAlpha = age < 0.7 ? 1 : (1 - age) / 0.3;
		context.font = "700 15px ui-sans-serif, system-ui, sans-serif";
		context.textAlign = "center";
		outlined(context, effect.text, 0, 0, effect.color);
		context.restore();
	}

	/** Shows over the finger what it hides, larger. */
	#drawLens(context: CanvasRenderingContext2D, { pointer }: Hand): void {
		if (pointer === null) return;
		let { density, width } = this.camera;
		let finger = { x: pointer.x / density, y: pointer.y / density };
		let { x, y } = lensAt(finger, width / density);
		let [wide, tall] = [LENS.width * density, LENS.height * density];
		let [fromWide, fromTall] = [wide / LENS.zoom, tall / LENS.zoom];
		context.save();
		context.beginPath();
		context.roundRect(x * density, y * density, wide, tall, 14 * density);
		context.fillStyle = NIGHT;
		context.fill();
		context.save();
		context.clip();
		context.drawImage(
			context.canvas,
			Math.round(pointer.x - fromWide / 2),
			Math.round(pointer.y - fromTall / 2),
			fromWide,
			fromTall,
			x * density,
			y * density,
			wide,
			tall,
		);
		context.restore();
		context.strokeStyle = "#e9e4f2";
		context.lineWidth = 2 * density;
		context.stroke();
		context.restore();
	}

	/** What was just refused or, without that, what the plan says; beside the pointer, inside the page. */
	#drawLabel(
		context: CanvasRenderingContext2D,
		{ isFinger, label, plan, pointer, refused }: Hand,
	): void {
		let text = refused?.text ?? label?.text;
		let at = refused?.at ?? pointer;
		if (at === null || text === undefined) return;
		let { density, width } = this.camera;
		context.save();
		context.setTransform(density, 0, 0, density, 0, 0);
		context.font = TEXT;
		context.textAlign = "left";
		let long = context.measureText(text).width;
		let place = { x: at.x / density + 18, y: at.y / density + 30 };
		if (isFinger && plan !== null && refused === null) {
			let lens = lensAt({ x: at.x / density, y: at.y / density }, width / density);
			place = { x: lens.x + (LENS.width - long) / 2, y: lens.y - 14 };
		}
		let x = Math.max(16, Math.min(place.x, width / density - long - 20));
		let { y } = place;
		context.fillStyle = refused === null ? "rgb(12 10 20 / 0.88)" : "#a92f22";
		context.beginPath();
		context.roundRect(x - 8, y - 16, long + 16, 24, 5);
		context.fill();
		let color = label?.isBad === true ? "#ffb3a6" : "#7ff5ec";
		context.fillStyle = refused === null ? color : "#ffffff";
		context.fillText(text, x, y);
		context.restore();
	}
}

/** The part of a picture that answers to a click: figures leave air around them. */
function tighten(left: number, top: number, { height, width }: Picture): Region {
	let side = width > TILE_WIDTH / 2 ? Math.round(width * 0.18) : 0;
	return { left: left + side, top: top + 2, right: left + width - side, bottom: top + height };
}

/** Traces the outline of a tile, this many art pixels over the floor. */
function diamond(context: CanvasRenderingContext2D, x: number, y: number, rise: number): void {
	let center = toPixels({ x: x + 0.5, y: y + 0.5 });
	let [middle, height] = [center.x, center.y - rise];
	context.beginPath();
	context.moveTo(middle, height - TILE_HEIGHT / 2 + 1);
	context.lineTo(middle + TILE_WIDTH / 2 - 2, height);
	context.lineTo(middle, height + TILE_HEIGHT / 2 - 1);
	context.lineTo(middle - TILE_WIDTH / 2 + 2, height);
	context.closePath();
}

/** Adds a line between two corners of tiles to the path. */
function trace(
	context: CanvasRenderingContext2D,
	fromX: number,
	fromY: number,
	toX: number,
	toY: number,
	rise: number,
): void {
	let from = toPixels({ x: fromX, y: fromY });
	let to = toPixels({ x: toX, y: toY });
	context.moveTo(from.x, from.y - rise);
	context.lineTo(to.x, to.y - rise);
}

/** The ring on the floor around something that is picked or pointed at. */
function ring(
	context: CanvasRenderingContext2D,
	at: Point,
	color: string,
	isStrong: boolean,
): void {
	let { x, y } = toPixels(at);
	context.beginPath();
	context.ellipse(x, y, 17, 8.5, 0, 0, Math.PI * 2);
	context.globalAlpha = isStrong ? 0.95 : 0.4;
	context.strokeStyle = color;
	context.lineWidth = isStrong ? 1.5 : 1;
	context.stroke();
	context.globalAlpha = 1;
}

/** A ring that opens on the floor. */
function drawWave(context: CanvasRenderingContext2D, effect: Effect, age: number): void {
	let { x, y } = toPixels(effect);
	let wide = 8 + age * 26;
	context.beginPath();
	context.ellipse(x, y, wide, wide / 2, 0, 0, Math.PI * 2);
	context.globalAlpha = 1 - age;
	context.strokeStyle = effect.color;
	context.lineWidth = 2;
	context.stroke();
	context.globalAlpha = 1;
}

/** Square sparks that fly out and fall. */
function drawBurst(context: CanvasRenderingContext2D, effect: Effect, age: number): void {
	let { x, y } = toPixels(effect);
	context.fillStyle = effect.color;
	context.globalAlpha = age < 0.6 ? 1 : (1 - age) / 0.4;
	for (let spark = 0; spark < 9; spark += 1) {
		let angle = (spark / 9) * Math.PI * 2 + 0.4;
		let far = 6 + age * (14 + (spark % 3) * 5);
		let lift = 14 + Math.sin(age * Math.PI) * (10 + (spark % 4) * 5) - age * 12;
		let size = spark % 2 === 0 ? 2 : 1;
		context.fillRect(
			Math.round(x + Math.cos(angle) * far),
			Math.round(y + (Math.sin(angle) * far) / 2 - lift),
			size,
			size,
		);
	}
	context.globalAlpha = 1;
}

/** Text with a dark edge, legible over anything. */
function outlined(
	context: CanvasRenderingContext2D,
	text: string,
	x: number,
	y: number,
	color: string,
): void {
	context.lineJoin = "round";
	context.lineWidth = 4;
	context.strokeStyle = "rgb(8 6 14 / 0.9)";
	context.strokeText(text, x, y);
	context.fillStyle = color;
	context.fillText(text, x, y);
}
