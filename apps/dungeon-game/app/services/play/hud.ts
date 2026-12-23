/**
 * The panel in the upper corners of the window: hearts, stamina, the condition of the gear and the belt
 * on one side; coins and crystals, or the crystals carried and the map of the floor, on the other.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "~/app/services/game/engine";
import type { GearKind, GearPiece, Room } from "~/app/services/game/types";
import type { Grid, Palette, Picture } from "~/resources/art/sprite";

import { WOUNDS } from "~/app/services/game/balance";
import { isWorn } from "~/app/services/game/gear";
import { DETAIL, place, sizeOf, snap } from "~/resources/art/sprite";

import type { Effects } from "./effects";

/** Digits and the sign before a combo, three units wide. */
const GLYPHS: Readonly<Record<string, Grid>> = {
	"0": [
		".####.",
		"##..##",
		"##..##",
		"##..##",
		"##..##",
		"##..##",
		"##..##",
		"##..##",
		"##..##",
		".####.",
	],
	"1": [
		"..##..",
		".###..",
		"####..",
		"..##..",
		"..##..",
		"..##..",
		"..##..",
		"..##..",
		"######",
		"######",
	],
	"2": [
		".####.",
		"##..##",
		"....##",
		"....##",
		"...##.",
		"..##..",
		".##...",
		"##....",
		"######",
		"######",
	],
	"3": [
		".####.",
		"##..##",
		"....##",
		"....##",
		"..###.",
		"..###.",
		"....##",
		"....##",
		"##..##",
		".####.",
	],
	"4": [
		"...##.",
		"..###.",
		".####.",
		"##.##.",
		"##.##.",
		"######",
		"######",
		"...##.",
		"...##.",
		"...##.",
	],
	"5": [
		"######",
		"######",
		"##....",
		"#####.",
		"######",
		"....##",
		"....##",
		"....##",
		"##..##",
		".####.",
	],
	"6": [
		"..###.",
		".##...",
		"##....",
		"#####.",
		"######",
		"##..##",
		"##..##",
		"##..##",
		"##..##",
		".####.",
	],
	"7": [
		"######",
		"######",
		"....##",
		"....##",
		"...##.",
		"...##.",
		"..##..",
		"..##..",
		".##...",
		".##...",
	],
	"8": [
		".####.",
		"##..##",
		"##..##",
		"##..##",
		".####.",
		".####.",
		"##..##",
		"##..##",
		"##..##",
		".####.",
	],
	"9": [
		".####.",
		"##..##",
		"##..##",
		"##..##",
		"######",
		".#####",
		"....##",
		"....##",
		"...##.",
		".###..",
	],
	x: [
		"......",
		"......",
		"##..##",
		"##..##",
		".####.",
		"..##..",
		".####.",
		"##..##",
		"##..##",
		"......",
	],
};

const HEART: Grid = [
	"..ooo....ooo..",
	".owwroooorrro.",
	"owwrrrrrrrrrRo",
	"owrrrrrrrrrrRo",
	"orrrrrrrrrrrRo",
	"orrrrrrrrrrRRo",
	".orrrrrrrrrRo.",
	"..orrrrrrrRo..",
	"...orrrrrRo...",
	"....orrrRo....",
	".....orRo.....",
	"......oo......",
];

const ARMOR: Grid = [
	".oooo....oooo.",
	"owaaao..oaaaAo",
	"owaaaaooaaaaAo",
	"owaaaaaaaaaaAo",
	"oowaaaaaaaaAoo",
	".oowaaaaaaAoo.",
	"..owaaaaaaAo..",
	"..owaaAaaaAo..",
	"..owaaAaaaAo..",
	"..owaaAaaaAo..",
	"..oAAAAAAAAo..",
	"...oooooooo...",
];

const SHIELD: Grid = [
	".oooooooooooo.",
	".owwwwwwwwwAo.",
	".owaaaaaaaaAo.",
	".owaaAAAAaaAo.",
	".owaaAaaAaaAo.",
	".owaaAaaAaaAo.",
	".owaaAAAAaaAo.",
	"..owaaaaaaAo..",
	"..owaaaaaaAo..",
	"...owaaaaAo...",
	"....ooAAoo....",
	"......oo......",
];

const FLASK: Grid = [
	".....oooo.....",
	".....okko.....",
	"....oooooo....",
	".....owgo.....",
	".....owgo.....",
	"....owgggo....",
	"...owaaaaAo...",
	"..owaaaaaaAo..",
	"..owaaaaaaAo..",
	"..oaaaaaaAAo..",
	"...oAAAAAAo...",
	"....oooooo....",
];

const SWORD: Grid = [
	"..........oooo",
	".........owwwo",
	"........owwaAo",
	".......owwaAo.",
	"......owwaAo..",
	".ooo.owwaAo...",
	".oyyowwaAo....",
	"..oyywaAo.....",
	"...oyyAo......",
	"..okkyyo......",
	".okko.oyyo....",
	".ooo...ooo....",
];

/** A return stone: smooth and violet, with the rune of light it has in the shop. */
const STONE: Grid = [
	"....oooooo....",
	"..oowwwaaaoo..",
	".owwaaccaaaAo.",
	".owaaccccaaAo.",
	"owaaccaaccaaAo",
	"owaccaaaaccaAo",
	"oaaaaaccaaaAAo",
	"oaaaaccccaaAAo",
	".oaaccaaccaAo.",
	".oaccaaaaccAo.",
	"..ooAAAAAAoo..",
	"....oooooo....",
];

const COIN: Grid = [
	"....oooo....",
	"..oowwwyoo..",
	".owwyyyyyYo.",
	".owyyYYyyYo.",
	"owyyYwyyyyYo",
	"owyyYwyyyyYo",
	"owyyYwyyyyYo",
	"oyyyYwyyyyYo",
	".oyyyYYyyYo.",
	".oyyyyyyYYo.",
	"..ooYYYYoo..",
	"....oooo....",
];

/** Steps going down, beside the number of the floor. */
const STAIRS: Grid = [
	"oooo............",
	"owwwo...........",
	"oaaao...........",
	"oaaaoooo........",
	"oaaawwwwo.......",
	"oaaaAAAAo.......",
	"oaaaAAAAoooo....",
	"oaaaAAAAwwwwo...",
	"oaaaAAAAaaaao...",
	"oaaaAAAAaaaaoooo",
	"oaaaAAAAaaaawwwo",
	"oaaaAAAAaaaaAAAo",
	"oaaaAAAAaaaaAAAo",
	"oooooooooooooooo",
];

const STAIRS_PAINT: Palette = { o: "#1a1624", w: "#f0ecff", a: "#a8a2d0", A: "#8680b0" };

const FULL: Palette = {
	o: "#1a1624",
	r: "#e84838",
	R: "#a82c34",
	w: "#ffd0c0",
	a: "#c0c8dc",
	A: "#7c86a4",
	y: "#f0c050",
	k: "#8a5a34",
};
const EMPTY: Palette = {
	o: "#1a1624",
	r: "#483848",
	R: "#3a2c3c",
	w: "#5c4a5c",
	a: "#584858",
	A: "#443648",
	g: "#584858",
	k: "#584858",
	y: "#584858",
	c: "#584858",
};
const STONE_PAINT: Palette = {
	o: "#1a1624",
	w: "#b898f0",
	a: "#7c58c8",
	A: "#4c3490",
	c: "#c8fff0",
};
const COIN_PAINT: Palette = { o: "#1a1624", w: "#fff4c0", y: "#f4c44c", Y: "#b87c28" };
const POTION_PAINT: Palette = {
	o: "#1a1624",
	a: "#58d078",
	A: "#2e9456",
	w: "#e8fff0",
	g: "#9cc8c0",
	k: "#b07840",
};

/** Draws straight to the game's canvas, which suits a few dozen pixels that change often. */
function paint(
	context: CanvasRenderingContext2D,
	grid: Grid,
	palette: Palette,
	x: number,
	y: number,
): void {
	grid.forEach((row, line) => {
		Array.from(row).forEach((key, column) => {
			let color = palette[key];
			if (color === undefined) return;
			context.fillStyle = color;
			context.fillRect(x + column / DETAIL, y + line / DETAIL, 1 / DETAIL, 1 / DETAIL);
		});
	});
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
		let glyph = GLYPHS[character];
		if (glyph === undefined) return;
		let left = x + index * 4;
		for (let [across, down] of [
			[-0.5, 0],
			[0.5, 0],
			[0, -0.5],
			[0, 0.5],
			[0.5, 0.5],
			[1, 1],
		] as const) {
			paint(context, glyph, { "#": "#1a1624" }, left + across, y + down);
		}
		paint(context, glyph, { "#": color }, left, y);
	});
}

/** A bar with a dark frame, filled by a share of its width. */
function drawBar(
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

/** How worn something is, from whole to about to break. */
function wearPaint(condition: number): readonly [string, string] {
	if (condition > 0.5) return ["#e0e8f8", "#98a8c8"];
	return condition > 0.25 ? ["#ffe090", "#d8a040"] : ["#ff9080", "#c84838"];
}

/** The size of a room on the map with the gap after it, in pixels. */
const CELL = { width: 8, height: 6, gap: 1 } as const;

/** The colors of the map. A room only seen through a door is dimmer than one already walked. */
const MAP = {
	edge: "#1a1624",
	seen: "#4a4468",
	visited: "#9a94c4",
	here: "#ffe48a",
	stairs: "#1a1624",
	stairsHere: "#a04a28",
} as const;

/** The rooms of a floor the player knows about: the visited ones and those behind their doors. */
export function knownRooms(rooms: ReadonlyArray<Room>): Room[] {
	return rooms.filter(
		(room) => room.visited || Object.values(room.doors).some((id) => rooms[id]?.visited),
	);
}

/** Draws the map of the floor with its upper right corner at a point. */
function drawMap(context: CanvasRenderingContext2D, game: Game, right: number, top: number): void {
	let columns = game.rooms.map((room) => room.at.x);
	let first = { x: Math.min(...columns), y: Math.min(...game.rooms.map((room) => room.at.y)) };
	let left = right - (Math.max(...columns) - first.x + 1) * CELL.width;
	let boxes = knownRooms(game.rooms).map((room) => ({
		room,
		x: left + (room.at.x - first.x) * CELL.width,
		y: top + (room.at.y - first.y) * CELL.height,
		width: CELL.width - CELL.gap,
		height: CELL.height - CELL.gap,
	}));
	context.fillStyle = MAP.edge;
	for (let { height, width, x, y } of boxes) {
		context.fillRect(x - 1, y - 1, width + 2, height + 2);
	}
	for (let { height, room, width, x, y } of boxes) {
		let isHere = room === game.room;
		context.fillStyle = room.visited ? MAP.visited : MAP.seen;
		if (room.visited && room.doors.right !== undefined) context.fillRect(x + width, y + 2, 1, 1);
		if (room.visited && room.doors.left !== undefined) context.fillRect(x - 1, y + 2, 1, 1);
		if (room.visited && room.doors.down !== undefined) context.fillRect(x + 3, y + height, 1, 1);
		if (room.visited && room.doors.up !== undefined) context.fillRect(x + 3, y - 1, 1, 1);
		if (isHere) context.fillStyle = MAP.here;
		context.fillRect(x, y, width, height);
		context.fillStyle = room.visited ? "#c0bbe0" : "#5c567e";
		if (isHere) context.fillStyle = "#fff6cc";
		context.fillRect(x, y, width, 0.5);
		let hasStairs = room.fixtures.some(({ kind }) => kind === "stairs-down");
		if (!room.visited || !hasStairs) continue;
		context.fillStyle = isHere ? MAP.stairsHere : MAP.stairs;
		for (let step = 0; step < 5; step++) {
			context.fillRect(x + 1 + step / 2, y + 1 + step / 2, 5 - step, 0.5);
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

/** The colors of a piece's icon by its material. */
const MATERIALS: Readonly<Record<GearPiece["material"], Palette>> = {
	leather: { ...FULL, w: "#e8b078", a: "#b07840", A: "#7c4e2c" },
	wood: { ...FULL, w: "#e8c088", a: "#b88850", A: "#805630" },
	iron: { ...FULL, w: "#dce0ea", a: "#a0a6b8", A: "#666c84" },
	steel: { ...FULL, w: "#ffffff", a: "#bcd0f0", A: "#6c8cc4" },
	orichalcum: { ...FULL, w: "#fff4c0", a: "#f0c050", A: "#b87c28" },
};

/** The icon and the bar of each piece of gear, in the order the panel shows them. */
const PIECES: ReadonlyArray<readonly [kind: GearKind, icon: Grid]> = [
	["sword", SWORD],
	["armor", ARMOR],
	["shield", SHIELD],
];

/** Where the gear starts, how far each piece is from the next one, and how long its bar is. */
const GEAR = { left: 33, step: 26, bar: 15 } as const;

/** Where the belt starts, and the size and the gap of its two places. */
const BELT_PLACE = { left: 114, step: 20, width: 18, height: 13 } as const;

/** How wide the panel on the left is, in units. */
const PANEL_WIDTH = BELT_PLACE.left + BELT_PLACE.step * 2;

/** Whether something that blinks shows itself at a moment: longer on than off. */
function isBlinkOn(time: number): boolean {
	return time % 0.7 < 0.46;
}

/** Draws the gear worn. A piece about to break blinks, and the place of a lost one stays empty. */
function drawGear(context: CanvasRenderingContext2D, { progress }: Game, time: number): void {
	for (let [index, [kind, icon]] of PIECES.entries()) {
		let piece = progress.gear[kind];
		let x = GEAR.left + index * GEAR.step;
		let isShown = piece !== null && (!isWorn(piece.condition) || isBlinkOn(time));
		paint(context, icon, isShown ? MATERIALS[piece!.material] : EMPTY, x, 2);
		let condition = piece?.condition ?? 0;
		drawBar(context, { x: x + 8, y: 3, width: GEAR.bar }, condition, wearPaint(condition));
	}
}

/** Draws what the belt holds, with a golden frame around what the item button uses. */
function drawBelt(context: CanvasRenderingContext2D, { progress: { belt } }: Game): void {
	let places = [
		["potion", belt.potions, FLASK, POTION_PAINT],
		["stone", belt.stones, STONE, STONE_PAINT],
	] as const;
	for (let [index, [item, count, icon, palette]] of places.entries()) {
		let x = BELT_PLACE.left + index * BELT_PLACE.step;
		let isSelected = belt.selected === item;
		context.fillStyle = isSelected ? "#ffe48a" : "#1a1624";
		context.fillRect(x, 1, BELT_PLACE.width, BELT_PLACE.height);
		context.fillStyle = isSelected ? "#3c3560" : "#2a2540";
		context.fillRect(x + 1, 2, BELT_PLACE.width - 2, BELT_PLACE.height - 2);
		paint(context, icon, count > 0 ? palette : EMPTY, x + 2, 4.5);
		drawNumber(context, String(count), x + 12, 5, count > 0 ? "#ffffff" : "#8c84a8");
	}
}

/** Draws the whole panel, its right half against the edge of a window that many pixels wide. */
export function drawHud(
	context: CanvasRenderingContext2D,
	game: Game,
	effects: Effects,
	{ crystal, time, width: edge }: { crystal: Picture; time: number; width: number },
): void {
	let { hero, progress } = game;
	let isBelow = game.place === "floor";
	let count = String(isBelow ? game.carried : progress.crystals);
	let coins = String(progress.coins);
	let left = edge - 5 - count.length * 4;
	let { height, width: wide } = sizeOf(crystal);
	let purse = left - wide - 6 - coins.length * 4;
	if (game.place === "town") {
		let start = purse - 12;
		drawBacking(context, 1, 0, PANEL_WIDTH, 17);
		drawBacking(context, start, 0, edge - start - 1, 17);
	}
	for (let heart = 0; heart < WOUNDS; heart++) {
		paint(context, HEART, heart < WOUNDS - hero.wounds ? FULL : EMPTY, 4 + heart * 8, 2);
	}
	let green = ["#b0f080", "#58b048"] as const;
	let red = ["#ff9080", "#c84838"] as const;
	drawBar(
		context,
		{ x: 4, y: 10, width: Math.round(game.effects.stamina * 0.56) },
		hero.stamina / game.effects.stamina,
		effects.tired > 0 ? red : green,
	);
	drawGear(context, game, time);
	drawBelt(context, game);

	place(context, crystal, left - wide - 2, 8 - height / 2);
	drawNumber(context, count, left, 5);
	if (!isBelow) {
		paint(context, COIN, COIN_PAINT, purse - 8, 4.5);
		drawNumber(context, coins, purse, 5);
		return;
	}
	let floor = String(game.floor);
	let number = edge - 5 - floor.length * 4;
	paint(context, STAIRS, STAIRS_PAINT, number - 11, 14.5);
	drawNumber(context, floor, number, 15);
	drawMap(context, game, edge - 4, 24);
}
