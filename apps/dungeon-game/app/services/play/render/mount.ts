/**
 * The character on an animal: the moment of its gait, how high its back carries them, and the strokes that
 * go behind them and before them. It is only drawn while it is ridden.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "~/app/services/game/engine";
import type { MountId } from "~/app/services/game/mounts/kinds";
import type { Hero, Room, Vector } from "~/app/services/game/types";
import type { MountPictures, Wardrobe } from "~/resources/art/artwork";
import type { View } from "~/resources/art/hero";
import type { Drawing } from "~/resources/art/item";
import type { Picture } from "~/resources/art/sprite";

import { dodgeTime } from "~/app/services/game/hero";
import { SKUNK } from "~/app/services/game/mounts/balance";
import { beetleAt } from "~/app/services/game/mounts/beetle";
import { animalIn } from "~/app/services/game/mounts/finding";
import { mountOf, riddenBy } from "~/app/services/game/mounts/riding";
import { isWall, TILE } from "~/app/services/game/world/geometry";
import { MARGIN } from "~/resources/art/creatures/figure";
import { edged } from "~/resources/art/loot";
import { MOUNT_LOOKS, wildDrawing } from "~/resources/art/mounts/index";
import { FRAME, GAITS, MOMENTS } from "~/resources/art/mounts/mount";
import { place, sizeOf, snap } from "~/resources/art/sprite";

import type { Brush, Scene, Standing } from "./scene";

import { castShadow } from "./brush";

/** How far the character sits into the back of an animal, and how much less when seen from the front. */
const SADDLE = { side: 4, front: 3 } as const;

/** Pixels an animal covers in each moment of its gait. */
const STEP = { walk: 9, run: 12 } as const;

/** How high a dodge lifts the animal, in pixels. */
const LEAP_HEIGHT = 5;

/** How far an animal goes past the feet of its rider from the side, and the most its drawing moves off a wall. */
const LENGTH = { reach: 22, gives: 12 } as const;

/** The character on an animal at this moment. */
export interface Ride {
	/** How far to the side all of it is drawn, so an animal by a wall stands beside it. */
	aside: number;
	pictures: MountPictures;
	view: View;
	isMirrored: boolean;
	moment: number;
	/** How high the whole of them is, for the leap of a dodge. */
	leap: number;
	/** Where the feet of the character would be, from the feet of the animal. */
	seat: Vector;
	/** The leg over each flank. */
	leg: Picture;
}

/** The moment of its gait an animal is drawn at. */
function momentOf({ hero, running }: Pick<Game, "hero" | "running">): number {
	if (hero.action.kind === "dodge") return GAITS.run[2];
	if (!hero.moving) return GAITS.stand[0];
	let gait: "run" | "walk" = running ? "run" : "walk";
	return GAITS[gait][Math.floor(hero.walked / STEP[gait]) % GAITS[gait].length]!;
}

/** The pixels of an animal seen from the side that a wall would cover on one side of its rider. */
function coveredBy(room: Room, { x, y }: Vector, side: -1 | 1): number {
	for (let far = 0; far < LENGTH.reach; far++) {
		if (isWall(room, x + far * side, y - 4)) return LENGTH.reach - far;
	}
	return 0;
}

/**
 * How far to the side an animal is drawn to keep its nose and tail off the walls. The rules know nothing of
 * it: its rider walks as close to a wall as on foot, and never gets stuck by turning.
 */
export function asideOf(room: Room, at: Vector): number {
	let given = coveredBy(room, at, -1) - coveredBy(room, at, 1);
	return Math.max(-LENGTH.gives, Math.min(LENGTH.gives, given));
}

/** The ride of the character, or null on foot. */
export function rideOf(game: Game, wardrobe: Wardrobe): Ride | null {
	let { hero } = game;
	let mount = riddenBy(hero);
	if (mount === null) return null;
	let { action, facing } = hero;
	let isSide = facing === "left" || facing === "right";
	let view: View = facing === "down" || facing === "up" ? facing : "side";
	let struck = action.kind === "stagger" && action.time < 0.09;
	let pictures = struck ? wardrobe.flash : wardrobe.armored;
	let moment = momentOf(game);
	let share = action.kind === "dodge" ? Math.min(1, action.time / dodgeTime(game)) : 0;
	let back = MOUNT_LOOKS[mount.kind].back + Math.round(MOMENTS[moment]!.rise);
	let lean = 0;
	if (isSide) lean = facing === "left" ? 2 : -2;
	return {
		aside: isSide ? asideOf(game.room, hero) : 0,
		pictures: pictures.mounts[mount.kind],
		view,
		isMirrored: facing === "left",
		moment,
		leap: snap(Math.sin(share * Math.PI) * LEAP_HEIGHT),
		seat: { x: lean, y: -(back - (isSide ? SADDLE.side : SADDLE.front)) },
		leg: pictures.legs[isSide ? "side" : "front"][0]!,
	};
}

/** How much higher than on foot what is written over the character goes. */
export function heightOf(hero: Hero): number {
	let mount = riddenBy(hero);
	return mount === null ? 0 : MOUNT_LOOKS[mount.kind].back - SADDLE.side;
}

/** Draws one layer of the animal by the feet of the character. */
function drawLayer({ context }: Brush, { x, y }: Vector, picture: Picture, isMirrored: boolean) {
	context.save();
	context.translate(snap(x), snap(y));
	if (isMirrored) context.scale(-1, 1);
	place(context, picture, -FRAME.x - MARGIN, -FRAME.y - MARGIN);
	context.restore();
}

/** Draws what goes behind the character: all of the animal but a head that faces the screen. */
export function drawMount(brush: Brush, hero: Hero, { isMirrored, moment, pictures, view }: Ride) {
	drawLayer(brush, hero, pictures.behind[view][moment]!, isMirrored);
}

/** Draws what goes over the character, who is already on the saddle: their legs, and the head of the animal. */
export function drawSaddle(brush: Brush, hero: Hero, ride: Ride): void {
	let { context } = brush;
	let { isMirrored, leg, moment, pictures, seat, view } = ride;
	let [x, y] = [snap(hero.x), snap(hero.y)];
	context.save();
	context.translate(x, y);
	if (isMirrored) context.scale(-1, 1);
	if (view === "side") place(context, leg, -4, -5);
	else {
		place(context, leg, -10, -4);
		context.scale(-1, 1);
		place(context, leg, -10, -4);
	}
	context.restore();
	if (view !== "down") return;
	context.save();
	context.translate(-seat.x, -seat.y);
	drawLayer(brush, hero, pictures.front[moment]!, false);
	context.restore();
}

/** How often a scared animal shivers, in seconds, and for how much of it. */
const SHIVER = { every: 1.6, lasts: 0.4 } as const;

/** The heart over the animal that comes along. */
const CHOSEN: Drawing = {
	grid: [
		".oo...oo.",
		"oaao.obbo",
		"oabbobbbo",
		"obbbbbbco",
		".obbbbco.",
		"..obbco..",
		"...oco...",
		"....o....",
	],
	palette: { o: "#241420", a: "#ffb0a8", b: "#e84838", c: "#a82c38" },
};

/** Seconds of each moment of the run of an animal nobody rides. */
const STRIDE = 0.07;

/** Seconds of each moment of its walk. */
const STROLL = 0.13;

/** How far over the ears of an animal its heart is, from its top, in pixels. */
const HEART_OVER = 12;

/** How many times wider than that of a person the shadow of an animal is. */
const SHADOW = 2.4;

/** The same for an armadillo in its ball. */
const BALL_SHADOW = 1.5;

/** How tall each animal is from its feet to its ears, measured once. */
const HEIGHTS = new Map<MountId, number>();

/** How tall an animal is from its feet to its ears, in pixels. */
function heightAtRest(mount: MountId): number {
	let height = HEIGHTS.get(mount);
	if (height !== undefined) return height;
	let { detail = 1, grid } = wildDrawing(mount);
	let empty = grid.findIndex((row) => /[^. ]/.test(row));
	height = (grid.length - empty) / detail;
	HEIGHTS.set(mount, height);
	return height;
}

/** Draws an animal nobody rides by its feet. */
function drawWild(
	context: CanvasRenderingContext2D,
	picture: Picture,
	at: Vector,
	isLeft: boolean,
) {
	let { height, width } = sizeOf(picture);
	context.save();
	context.translate(snap(at.x), snap(at.y));
	if (isLeft) context.scale(-1, 1);
	place(context, picture, -width / 2, 1 - height);
	context.restore();
}

/** The animals of the ranch, with a heart over the one that comes along. */
export function grazerStands(brush: Brush, { artwork, game }: Scene): Standing[] {
	if (game.place !== "town" || game.room.isRanch !== true) return [];
	return game.herd.grazers.flatMap((grazer): Standing[] => {
		let { isFacingLeft, isMoving, isRunning, mount, walked, x, y } = grazer;
		let gait: "run" | "walk" = isRunning ? "run" : "walk";
		let moments = GAITS[gait];
		let moment = isMoving ? moments[Math.floor(walked / STEP[gait]) % moments.length]! : 0;
		let pictureAt = (at: number) =>
			artwork.plain(`grazer-${mount}-${at}`, () => wildDrawing(mount, MOMENTS[at]));
		let picture = pictureAt(moment) ?? pictureAt(0);
		if (picture === null) return [];
		let draw = () => {
			let { context } = brush;
			castShadow(brush, x, y, SHADOW);
			drawWild(context, picture, grazer, isFacingLeft);
			if (mountOf(game.progress) !== mount) return;
			let sign = artwork.plain("grazer-sign", () => CHOSEN);
			if (sign !== null)
				place(
					context,
					sign,
					snap(x - sizeOf(sign).width / 2),
					snap(y) - heightAtRest(mount) - HEART_OVER,
				);
		};
		return [{ y, draw }];
	});
}

/** The crack a lizard lives in, on the floor. */
const CRACK: Drawing = {
	grid: [
		".......dd.........dd....",
		"....ddooooddddddoooodd..",
		"..ddoooooooooooooooooodd",
		"dooooooooooooooooooood..",
		".ddooooooooooooooooodd..",
		"...ddddoooooooooodd.....",
		".......ddddooddd........",
	],
	palette: { o: "#0c0a14", d: "#3a3448" },
};

/** How far below the feet of the lizard its crack reaches, in pixels. */
const CRACK_BELOW = 3;

/** Whether an animal is out of reach in its ball or in its crack. */
function isHidden(kind: MountId, meeting: Room["animal"]): boolean {
	if (kind === "armadillo") return meeting?.mood !== "open";
	return kind === "lizard" && meeting?.mood === "hidden";
}

/** A puff of the smell of a skunk. */
const SMELL: Drawing = {
	grid: [
		"...aabb...",
		"..aaabbb..",
		".aaabbbbc.",
		"aaabbbbbcc",
		"aabbbbbccc",
		".bbbbbccc.",
		"..bbcccc..",
		"....cc....",
	],
	palette: { a: "#dcf8a0", b: "#a8d850", c: "#6ca034" },
};

/** The cloud of a skunk: its puffs, how far they get, how they turn each second, and the seconds they take to fade. */
const CLOUD = { puffs: 11, turns: 0.5, fades: 0.8, opacity: 0.62, rises: 8 } as const;

/** Draws the smell around a skunk, which spreads at once and fades at its end. */
function drawSmell({ context }: Brush, artwork: Scene["artwork"], at: Vector, time: number): void {
	let puff = artwork.plain("skunk-smell", () => SMELL);
	if (puff === null) return;
	let { height, width } = sizeOf(puff);
	let spread = SKUNK.radius * (1 - Math.exp(-time * 5));
	context.save();
	context.globalAlpha = CLOUD.opacity * Math.min(1, (SKUNK.lasts - time) / CLOUD.fades);
	for (let index = 0; index < CLOUD.puffs; index++) {
		let turn = index * 2.4 + time * CLOUD.turns;
		let far = spread * Math.sqrt((index + 0.5) / CLOUD.puffs);
		let x = at.x + Math.cos(turn) * far - width / 2;
		let y = at.y - CLOUD.rises + Math.sin(turn) * far * 0.7 - height / 2;
		place(context, puff, snap(x), snap(y));
	}
	context.restore();
}

/** The moment of its gait an animal that is met is drawn at. */
function momentMet(meeting: Room["animal"]): number {
	if (meeting?.mood !== "dashing" && meeting?.mood !== "coming") return GAITS.stand[0];
	let isRunning = meeting.mood === "dashing";
	let moments = isRunning ? GAITS.run : GAITS.walk;
	return moments[Math.floor(meeting.time / (isRunning ? STRIDE : STROLL)) % moments.length]!;
}

/** Draws the hearts an otter or a boar gained, in a row over it. */
function drawHearts(
	{ context }: Brush,
	artwork: Scene["artwork"],
	{ kind, x, y }: Vector & { kind: MountId },
	count: number,
): void {
	let sign = artwork.plain("grazer-sign", () => CHOSEN);
	if (sign === null) return;
	let { width } = sizeOf(sign);
	for (let index = 0; index < count; index++) {
		let left = x + (index - count / 2) * (width + 1);
		place(context, sign, snap(left), snap(y) - heightAtRest(kind) - HEART_OVER);
	}
}

/**
 * The animal of a room, to be drawn at its turn. It never takes its eyes off the character, and stays as it
 * was for the instant its next moment takes to be ready.
 */
export function animalStands(brush: Brush, { artwork, game, time }: Scene, room: Room): Standing[] {
	let animal = animalIn(game, room);
	if (animal === null) return [];
	let { kind } = animal;
	let meeting = room.animal;
	let { high, x, y } = kind === "beetle" ? beetleAt(animal, meeting) : { ...animal, high: 0 };
	let isBristling = meeting?.mood === "bristling";
	let isAway = isHidden(kind, meeting);
	let isRunning = meeting?.mood === "dashing";
	let pictureAt = (at: number, isIn: boolean) =>
		artwork.plain(`wild-${kind}-${isIn ? "hidden" : at}${isBristling ? "-up" : ""}`, () =>
			edged(wildDrawing(kind, { ...MOMENTS[at]!, isHidden: isIn, isBristling })),
		);
	let picture = pictureAt(momentMet(meeting), isAway) ?? pictureAt(0, kind === "armadillo");
	let stands: Standing[] = [];
	if (kind === "lizard") {
		let home = meeting?.home ?? animal;
		let crack = artwork.plain("lizard-crack", () => CRACK);
		let draw = () => {
			if (crack === null) return;
			let { height, width } = sizeOf(crack);
			place(brush.context, crack, snap(home.x - width / 2), snap(home.y) + CRACK_BELOW - height);
		};
		stands.push({ y: home.y - TILE, draw });
	}
	if (picture === null) return stands;
	let isAiming = meeting?.mood === "aiming";
	let isShivering =
		!isRunning &&
		(isAiming || meeting?.isPlaying !== true) &&
		(isAiming || time % SHIVER.every < SHIVER.lasts) &&
		Math.floor(time * 24) % 2 === 0;
	let isProud = kind === "llama" && meeting?.mood === "waiting" && meeting.hasNoticed;
	let isFacingLeft = isRunning ? meeting!.isFacingLeft : game.hero.x < x !== isProud;
	let draw = () => {
		let at = { x: snap(x) + (isShivering ? 1 : 0), y: y - high };
		if (!isAway) castShadow(brush, x, y, SHADOW);
		else if (kind === "armadillo") castShadow(brush, x, y, BALL_SHADOW);
		drawWild(brush.context, picture, at, isFacingLeft);
		if (meeting === undefined) return;
		if (meeting.rolls > 0) drawHearts(brush, artwork, { ...at, kind }, meeting.rolls);
		if (meeting.mood === "reeking") drawSmell(brush, artwork, at, meeting.time);
	};
	return [...stands, { y, draw }];
}
