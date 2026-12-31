/**
 * The panel in the upper corners of the window: hearts, stamina, the condition of the gear and the belt
 * on one side; coins and crystals, or the crystals carried and the map of the floor, on the other.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Game } from "~/app/services/game/engine";
import type { BeltItem, Gear, Room, Side, Slot, Vector } from "~/app/services/game/types";
import type { Art, Plate } from "~/resources/art/bitmap";
import type { Picture } from "~/resources/art/sprite";

import { STAMINA_POTION, WOUNDS } from "~/app/services/game/balance";
import { SCREEN, spanOf, wayShift } from "~/app/services/game/floor";
import { otherHand } from "~/app/services/game/gear";
import { TRAITS } from "~/app/services/game/mounts/balance";
import { riddenBy } from "~/app/services/game/mounts/riding";
import { isAskedAbout } from "~/app/services/game/requests/placing";
import { isSanctuary } from "~/app/services/game/world/geometry";
import { flatOf } from "~/resources/art/bitmap";
import { LOST_ARMOR } from "~/resources/art/hud/armor";
import { COIN } from "~/resources/art/hud/coin";
import { CONE } from "~/resources/art/hud/cone";
import { DIGITS } from "~/resources/art/hud/digits";
import { FLASK } from "~/resources/art/hud/flask";
import { HEART } from "~/resources/art/hud/heart";
import { LOST_SHIELD } from "~/resources/art/hud/shield";
import { SMALL_HEART } from "~/resources/art/hud/small-heart";
import { SQUARE } from "~/resources/art/hud/square";
import { STAIRS } from "~/resources/art/hud/stairs";
import { STONE } from "~/resources/art/hud/stone";
import { LOST_SWORD } from "~/resources/art/hud/sword";
import { mountFace } from "~/resources/art/mounts/index";
import { DETAIL, place, sizeOf, snap } from "~/resources/art/sprite";

import type { Effects } from "./effects";
import type { BeltPlace, HudLayout } from "./hud-layout";

import { shortAmount } from "./amounts";
import { fillBitmap } from "./fill-bitmap";
import { hasGuardian } from "./floor-map";
import {
	BAR,
	BELT,
	CELL,
	isWalked,
	knownRooms,
	mapArea,
	mapWindow,
	mountLineOf,
} from "./hud-layout";
import { iconFor } from "./items";
import { trace } from "./silhouette";
import { WORN, wornView } from "./worn-view";

/** A drawing of the status, for what is there and for what is gone. */
interface Held {
	full: Plate;
	empty: Plate;
}

/** Puts a drawing in the colors of what is there and of what is gone. */
function heldOf(bitmap: Bitmap<any, "empty">): Held {
	return { full: { bitmap }, empty: { bitmap: bitmap.recolor("empty") } };
}

/** What each thing of the belt looks like on the status. */
const BELT_ICONS: Readonly<Record<BeltItem, Held>> = {
	potion: heldOf(FLASK),
	mana: heldOf(CONE),
	stamina: heldOf(SQUARE),
	stone: heldOf(STONE),
};

/** A heart of the character and one of a mount. */
const HEARTS = { hero: heldOf(HEART), mount: heldOf(SMALL_HEART) } as const;

/** Draws something to show on the game's canvas, with two of its pixels for each unit. */
export function paintArt(context: CanvasRenderingContext2D, art: Art, x: number, y: number): void {
	fillBitmap(context, flatOf(art), { x, y, unit: 1 / DETAIL });
}

/** Whether there is a drawing for a character of a number. */
function isDigit(character: string): character is (typeof DIGITS.frames)[number] {
	return (DIGITS.frames as ReadonlyArray<string>).includes(character);
}

/** Writes digits with a dark edge, readable over anything. */
export function drawNumber(
	context: CanvasRenderingContext2D,
	text: string,
	x: number,
	y: number,
	color = "#ffffff",
): void {
	Array.from(text).forEach((character, index) => {
		if (!isDigit(character)) return;
		let glyph = DIGITS.frame(character);
		let left = x + index * 4;
		for (let [across, down] of [
			[-0.5, 0],
			[0.5, 0],
			[0, -0.5],
			[0, 0.5],
			[0.5, 0.5],
			[1, 1],
		] as const) {
			let at = { x: left + across, y: y + down, unit: 1 / DETAIL };
			fillBitmap(context, glyph, { ...at, color: "#1a1624" });
		}
		fillBitmap(context, glyph, { x: left, y, unit: 1 / DETAIL, color });
	});
}

/** A bar with a dark frame, filled by a share of its width. */
export function drawBar(
	context: CanvasRenderingContext2D,
	at: { x: number; y: number; width: number },
	share: number,
	[light, dark]: readonly [string, string],
): void {
	let filled = snap((at.width - 1) * Math.min(1, Math.max(0, share)));
	context.fillStyle = "#1a1624";
	context.fillRect(at.x + 0.5, at.y, at.width - 1, 5);
	context.fillRect(at.x, at.y + 0.5, at.width, 4);
	context.fillStyle = "#332c42";
	context.fillRect(at.x + 0.5, at.y + 0.5, at.width - 1, 4);
	context.fillStyle = "#4a4160";
	context.fillRect(at.x + 0.5, at.y + 3.5, at.width - 1, 1);
	context.fillStyle = dark;
	context.fillRect(at.x + 0.5, at.y + 0.5, filled, 4);
	context.fillStyle = light;
	context.fillRect(at.x + 0.5, at.y + 1, filled, 1.5);
	context.fillStyle = "#ffffff80";
	context.fillRect(at.x + 0.5, at.y + 0.5, filled, 0.5);
}

/** The bar of something worn, which empties downwards beside its icon. */
function drawWear(context: CanvasRenderingContext2D, { x, y }: Vector, condition: number): void {
	let { height, width } = WORN.bar;
	let [light, dark] = wearPaint(condition);
	let share = Math.min(1, Math.max(0, condition));
	let filled = share === 0 ? 0 : Math.max(0.5, snap((height - 1) * share));
	let top = y + height - 0.5 - filled;
	context.fillStyle = "#1a1624";
	context.fillRect(x, y, width, height);
	context.fillStyle = "#4a4160";
	context.fillRect(x + 0.5, y + 0.5, width - 1, height - 1);
	context.fillStyle = dark;
	context.fillRect(x + 0.5, top, width - 1, filled);
	context.fillStyle = light;
	context.fillRect(x + 0.5, top, 1, filled);
}

/** How worn something is, from whole to about to break. */
function wearPaint(condition: number): readonly [string, string] {
	if (condition > 0.5) return ["#e0e8f8", "#98a8c8"];
	return condition > 0.25 ? ["#ffe090", "#d8a040"] : ["#ff9080", "#c84838"];
}

/** The colors of the map. A room only seen through a door is dimmer than one already walked. */
const MAP = {
	edge: "#1a1624",
	seen: "#4a4468",
	visited: "#9a94c4",
	here: "#ffe48a",
	stairs: "#1a1624",
	stairsHere: "#a04a28",
	guardian: "#d83848",
	guardianLit: "#ffb0a0",
	request: "#8ce0ff",
	chest: "#b4642c",
	chestLid: "#e8a050",
	chestLock: "#ffe48a",
	circle: "#8cf0d0",
	circleLit: "#ffffff",
} as const;

/** Whether a chest of a room is still to open today. */
function hasClosedChest({ fixtures }: Room): boolean {
	return fixtures.some(({ isOpen, kind }) => kind === "chest" && isOpen !== true);
}

/** Draws the closed chest that the map shows in a room, from the corner of the room. */
function drawChestMark(context: CanvasRenderingContext2D, x: number, y: number): void {
	context.fillStyle = MAP.edge;
	context.fillRect(x + 1, y + 0.5, 5, 4);
	context.fillStyle = MAP.chest;
	context.fillRect(x + 1.5, y + 1, 4, 3);
	context.fillStyle = MAP.chestLid;
	context.fillRect(x + 1.5, y + 1, 4, 1);
	context.fillStyle = MAP.chestLock;
	context.fillRect(x + 3, y + 1.5, 1, 1.5);
}

/** Draws the circle that the map shows in the sanctuary of an element, from the corner of the room. */
function drawCircleMark(context: CanvasRenderingContext2D, x: number, y: number): void {
	context.fillStyle = MAP.edge;
	context.fillRect(x + 1.5, y, 4, 5);
	context.fillRect(x + 1, y + 0.5, 5, 4);
	context.fillStyle = MAP.circle;
	context.fillRect(x + 2, y + 0.5, 3, 4);
	context.fillRect(x + 1.5, y + 1, 4, 3);
	context.fillStyle = MAP.edge;
	context.fillRect(x + 2.5, y + 1.5, 2, 2);
	context.fillStyle = MAP.circleLit;
	context.fillRect(x + 3, y + 2, 1, 1);
}

/** Fills a path that begins at a point, as much of it as is inside a rectangle. */
function fillWithin(
	context: CanvasRenderingContext2D,
	path: Path2D,
	{
		height,
		left,
		top,
		width,
		x,
		y,
	}: Record<"x" | "y" | "width" | "height" | "left" | "top", number>,
): void {
	context.save();
	context.beginPath();
	context.rect(x, y, width, height);
	context.clip();
	context.translate(left, top);
	context.fill(path);
	context.restore();
}

/** Draws the map of the floor in its place, as much of it as fits there. */
function drawMap(context: CanvasRenderingContext2D, game: Game, layout: HudLayout): void {
	let area = mapArea(game, layout);
	if (area === null) return;
	let { at, columns, rows } = mapWindow(game, layout);
	let boxes = knownRooms(game.rooms)
		.map((room) => {
			let { across, down } = spanOf(room);
			let left = Math.max(0, room.at.x - at.x);
			let top = Math.max(0, room.at.y - at.y);
			let right = Math.min(columns, room.at.x - at.x + across);
			let bottom = Math.min(rows, room.at.y - at.y + down);
			return {
				room,
				/** Where the whole room begins, whatever part of it is out of the map. */
				whole: {
					x: (room.at.x - at.x - left) * CELL.width,
					y: (room.at.y - at.y - top) * CELL.height,
				},
				traced: isWalked(room)
					? trace(room, {
							width: across * CELL.width - CELL.gap,
							height: down * CELL.height - CELL.gap,
						})
					: null,
				x: area.left + left * CELL.width,
				y: area.top + top * CELL.height,
				width: (right - left) * CELL.width - CELL.gap,
				height: (bottom - top) * CELL.height - CELL.gap,
			};
		})
		.filter(({ height, width }) => width > 0 && height > 0);
	context.fillStyle = MAP.edge;
	for (let { height, traced, whole, width, x, y } of boxes) {
		if (traced === null) context.fillRect(x - 1, y - 1, width + 2, height + 2);
		else
			fillWithin(context, traced.edge, {
				x: x - 1,
				y: y - 1,
				width: width + 2,
				height: height + 2,
				left: x + whole.x,
				top: y + whole.y,
			});
	}
	for (let { height, room, traced, whole, width, x, y } of boxes) {
		let isHere = room === game.room;
		let walked = isWalked(room);
		context.fillStyle = walked ? MAP.visited : MAP.seen;
		for (let side of walked ? (Object.keys(room.doors) as Side[]) : []) {
			let isLying = side === "up" || side === "down";
			let shift = wayShift(room, side);
			let along = isLying
				? whole.x + (shift / SCREEN.width) * CELL.width
				: whole.y + (shift / SCREEN.height) * CELL.height;
			if (along < 0 || along >= (isLying ? width : height)) continue;
			if (side === "up") context.fillRect(x + along + 3, y - 1, 1, 1);
			if (side === "down") context.fillRect(x + along + 3, y + height, 1, 1);
			if (side === "left") context.fillRect(x - 1, y + along + 2, 1, 1);
			if (side === "right") context.fillRect(x + width, y + along + 2, 1, 1);
		}
		if (isHere) context.fillStyle = MAP.here;
		let place = { x, y, width, height, left: x + whole.x, top: y + whole.y };
		if (traced === null) context.fillRect(x, y, width, height);
		else fillWithin(context, traced.floor, place);
		context.fillStyle = walked ? "#c0bbe0" : "#5c567e";
		if (isHere) context.fillStyle = "#fff6cc";
		if (traced === null) context.fillRect(x, y, width, 0.5);
		else fillWithin(context, traced.lit, place);
		if (hasGuardian(room)) {
			context.fillStyle = MAP.edge;
			context.fillRect(x + 1.5, y, 4, height);
			context.fillStyle = MAP.guardian;
			context.fillRect(x + 2, y + 0.5, 3, height - 1);
			context.fillStyle = MAP.guardianLit;
			context.fillRect(x + 2.5, y + 1.5, 0.5, 1);
			context.fillRect(x + 4, y + 1.5, 0.5, 1);
			continue;
		}
		if (isAskedAbout(game, room)) {
			context.fillStyle = MAP.edge;
			context.fillRect(x + 2, y, 3, height);
			context.fillStyle = MAP.request;
			context.fillRect(x + 2.5, y + 0.5, 2, height - 3);
			context.fillRect(x + 2.5, y + height - 2, 2, 1.5);
			continue;
		}
		if (!walked) continue;
		if (isSanctuary(room)) drawCircleMark(context, x, y);
		if (hasClosedChest(room)) drawChestMark(context, x, y);
		context.fillStyle = isHere ? MAP.stairsHere : MAP.stairs;
		for (let { kind } of room.fixtures) {
			if (kind !== "stairs-down" && kind !== "stairs-up") continue;
			for (let step = 0; step < 5; step++) {
				let row = kind === "stairs-down" ? step : 4 - step;
				context.fillRect(x + 1 + step / 2, y + 1 + row / 2, 5 - step, 0.5);
			}
		}
	}
}

/** Darkens the place of the panel, so it reads over the bright streets of the town. */
function drawBacking(
	context: CanvasRenderingContext2D,
	x: number,
	y: number,
	width: number,
	height: number,
): void {
	context.fillStyle = "#141830c8";
	context.fillRect(x, y, width, height);
	context.fillRect(x + 1, y + height, width - 2, 1);
}

/** The dark shape in the place of what is not worn: a shield for the hand free beside a weapon. */
function lostIn(gear: Gear, slot: Slot): Bitmap<any> {
	if (slot !== "right" && slot !== "left") return LOST_ARMOR;
	let hasWeapon = gear[otherHand(slot)]?.type === "weapon";
	return hasWeapon || (slot === "left" && gear.right === null) ? LOST_SHIELD : LOST_SWORD;
}

/** Whether something that blinks shows itself at a moment: longer on than off. */
function isBlinkOn(time: number): boolean {
	return time % 0.7 < 0.46;
}

/** How much of a broken piece still shows on the status. */
const FADED = 0.35;

/** Draws the gear worn. A piece about to break blinks, a broken one fades, and the place of a lost one stays empty. */
function drawGear(
	context: CanvasRenderingContext2D,
	{ progress }: Game,
	at: Vector,
	time: number,
): void {
	for (let { hasBar, isAtRisk, isBroken, item, slot, x } of wornView(progress.gear)) {
		let left = at.x + x;
		if (item === null) {
			paintArt(context, { bitmap: lostIn(progress.gear, slot) }, left, at.y);
		} else if (!isAtRisk || isBlinkOn(time)) {
			context.globalAlpha = isBroken ? FADED : 1;
			paintArt(context, iconFor(item), left, at.y - 1);
			context.globalAlpha = 1;
		}
		if (hasBar) drawWear(context, { x: left + WORN.icon, y: at.y - 1 }, item?.condition ?? 0);
	}
}

/** The edge and the inside of a place of the belt: chosen, with something else, and free. */
const PLACE_PAINT = {
	chosen: ["#ffe48a", "#3c3560"],
	full: ["#1a1624", "#2a2540"],
	free: ["#1a1624", "#231e34"],
} as const;

/** Draws a place of the belt with what it holds; a free one has a dot, or the shape of a stone. */
function drawPlace(
	context: CanvasRenderingContext2D,
	{ isChosen, isFull, item, width, x }: BeltPlace,
): void {
	let holding = isFull ? ("full" as const) : ("free" as const);
	let [edge, inside] = PLACE_PAINT[isChosen ? "chosen" : holding];
	context.fillStyle = edge;
	context.fillRect(x, 1, width, BELT.height);
	context.fillStyle = inside;
	context.fillRect(x + 1, 2, width - 2, BELT.height - 2);
	if (item === null) {
		context.fillStyle = "#5c5480";
		context.fillRect(x + width / 2 - 1, 6.5, 2, 2);
		return;
	}
	paintArt(context, BELT_ICONS[item][isFull ? "full" : "empty"], x + width / 2 - 3.5, 4.5);
}

/**
 * Draws the belt place by place, each with its bottle or free. The chosen ones go last, so their edges are
 * whole, and with nothing between them: one frame holds every potion the item button could use.
 */
export function drawBelt(
	context: CanvasRenderingContext2D,
	places: ReadonlyArray<BeltPlace>,
): void {
	for (let place of places) if (!place.isChosen) drawPlace(context, place);
	let chosen = places.filter(({ isChosen }) => isChosen);
	for (let place of chosen) drawPlace(context, place);
	context.fillStyle = "#585082";
	for (let { x } of chosen.slice(1)) context.fillRect(x, 2, 1, BELT.height - 2);
}

/** The colors of the bar of stamina: the usual ones, the ones of a potion, and after being refused. */
const ENERGY = {
	usual: ["#b0f080", "#58b048"],
	tireless: ["#ffe890", "#e8a030"],
	tired: ["#ff9080", "#c84838"],
} as const;

/** From how many seconds left the bar blinks, to tell that a stamina potion is about to end. */
const ENDING = 3;

/**
 * Draws the stamina as the share left of all the character can have, in red after being refused. While
 * nothing costs any it is golden, over a line that gets shorter with the time left of a potion.
 */
export function drawEnergy(
	context: CanvasRenderingContext2D,
	{ effects: { cost, stamina: full }, hero }: Pick<Game, "effects" | "hero">,
	{ isTired, y }: { isTired: boolean; y: number },
): void {
	let { stamina, tireless = 0 } = hero;
	let isEndless = tireless <= 0 && cost === 0;
	let isGolden = isEndless || tireless > ENDING || (tireless > 0 && isBlinkOn(tireless));
	let paints = isGolden ? ENERGY.tireless : ENERGY.usual;
	drawBar(context, { ...BAR, y }, stamina / full, isTired ? ENERGY.tired : paints);
	if (tireless <= 0) return;
	context.fillStyle = "#fff6c0";
	let left = Math.min(1, tireless / STAMINA_POTION.lasts);
	context.fillRect(BAR.x + 0.5, y + 4, snap((BAR.width - 1) * left), 0.5);
}

/** The colors of the bar of a mount, and once it has run out, while it only walks. */
const VIGOR_PAINTS = {
	usual: ["#ffb85a", "#c86a28"],
	spent: ["#f07860", "#a83838"],
} as const;

/** The parts of the line of a mount, in units: its face, a small heart, and the bar at its longest. */
const MOUNT_LINE = { face: 9, heart: 5.5, bar: 26, gap: 1 } as const;

/**
 * Draws the animal the character is on in a single line: its face, its bar and its hearts. The bar takes
 * the room the others leave, so the line ends before what follows it.
 */
function drawMountLine(context: CanvasRenderingContext2D, game: Game, layout: HudLayout): void {
	let mount = riddenBy(game.hero);
	if (mount === null) return;
	let { end, x, y } = mountLineOf(layout, wornView(game.progress.gear).length);
	let { bar: longest, face: wide, gap, heart } = MOUNT_LINE;
	let { hearts: most, vigor } = TRAITS[mount.kind];
	let hearts = most * heart;
	let width = Math.min(longest, end - x - wide - hearts - gap);
	paintArt(context, mountFace(mount.kind), x, y - 1.5);
	let paints = mount.isSpent ? VIGOR_PAINTS.spent : VIGOR_PAINTS.usual;
	drawBar(context, { x: x + wide, y, width }, mount.vigor / vigor, paints);
	for (let at = 0; at < most; at++) {
		let left = x + wide + width + gap + at * heart;
		paintArt(context, HEARTS.mount[at < mount.hearts ? "full" : "empty"], left, y + 0.5);
	}
}

/** What the status is drawn with, besides the game. */
interface HudView {
	crystal: Picture;
	layout: HudLayout;
	/** Writes a number as the player's language does. */
	write: (count: number) => string;
	time: number;
}

/** Draws the whole status in its places. */
export function drawHud(
	context: CanvasRenderingContext2D,
	game: Game,
	effects: Effects,
	{ crystal, layout, time, write }: HudView,
): void {
	let { hero, progress } = game;
	let isBelow = game.place === "floor";
	let count = shortAmount(isBelow ? game.carried : progress.crystals, write);
	let coins = shortAmount(progress.coins, write);
	let map = layout.isBeside ? mapArea(game, layout) : null;
	let edge = map === null ? layout.width : map.left;
	let left = edge - 5 - count.length * 4;
	let { height, width: wide } = sizeOf(crystal);
	let isStacked = layout.isStacked;
	let purse = (isStacked ? edge - 5 : left - wide - 6) - coins.length * 4;
	if (game.place === "town") {
		let start = Math.min(purse, isStacked ? left : purse) - 12;
		drawBacking(context, 1, 0, layout.panel, layout.height);
		drawBacking(context, start, 0, edge - start - 1, layout.height);
	}
	for (let heart = 0; heart < WOUNDS; heart++) {
		let state = heart < WOUNDS - hero.wounds ? ("full" as const) : ("empty" as const);
		paintArt(context, HEARTS.hero[state], 4 + heart * 8, layout.hearts);
	}
	drawEnergy(context, game, { isTired: effects.tired > 0, y: layout.energy });
	drawGear(context, game, layout.gear, time);
	drawBelt(context, layout.places);
	drawMountLine(context, game, layout);

	place(context, crystal, left - wide - 2, 8 - height / 2);
	drawNumber(context, count, left, 5);
	if (!isBelow) {
		let top = isStacked ? 15 : 5;
		paintArt(context, { bitmap: COIN }, purse - 8, top - 0.5);
		drawNumber(context, coins, purse, top);
		return;
	}
	let floor = String(game.floor);
	let number = edge - 5 - floor.length * 4;
	paintArt(context, { bitmap: STAIRS }, number - 11, 14.5);
	drawNumber(context, floor, number, 15);
	drawMap(context, game, layout);
}
