/**
 * Tiamat in her lair: her circle on the floor, what is out of her put together from its pieces, how she comes out and
 * sinks, the crown over the head about to strike, and the heads that vanish as they fall.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "~/app/services/game/engine";
import type { Emergence, HeadPose, TiamatView } from "~/app/services/game/tiamat/poses";
import type { Tiamat } from "~/app/services/game/tiamat/tiamat";
import type { Room, Vector } from "~/app/services/game/types";
import type { QueenPart, StanceName } from "~/resources/art/tiamat/queen/pieces";

import { isLair } from "~/app/services/game/floor";
import { circleOf } from "~/app/services/game/lords/circle";
import { CIRCLE, CLAWS, VANISHES } from "~/app/services/game/tiamat/balance";
import { TIAMAT_HEADS } from "~/app/services/game/tiamat/kinds";
import { headSpot, placeOf, viewOf } from "~/app/services/game/tiamat/poses";
import { crowned, headPose, isAsleep } from "~/app/services/game/tiamat/tiamat";
import { snap } from "~/resources/art/sprite";
import { queenOrder } from "~/resources/art/studio/orders";
import { TONES } from "~/resources/art/tiamat/colors";
import { bodyPiece, neckPiece, TALL } from "~/resources/art/tiamat/queen/pieces";

import type { BodyLight } from "./body-light";
import type { Brush, Scene, Standing } from "./scene";
import type { Tone } from "./studio";

import { drawLight } from "./brush";
import { toneOf } from "./creatures";
import { drawEffectAt, drawQueenPiece, STUDIO } from "./studio";

/** The heads from the furthest to the nearest, alone and with her body, by whether she is seen from a side. */
const ORDERS = {
	alone: { side: [3, 1, 4, 2, 0], front: [1, 3, 2, 0, 4] },
	whole: { side: [4, 3, 2, 1, 0], front: [2, 1, 3, 0, 4] },
} as const;

/** The head that hangs beside her hind legs once she is seen from a side, where it goes over her body. */
const HINDMOST = 4;

/** How far over a head her crown is, in measures: as it waits, and nearer while the head reaches out. */
const CROWN = { over: 32, near: 23, glides: 9 } as const;

/** Breaths of a head and of her body each second, and the pixels she walks in each of her steps. */
const PACE = { breath: 1.5, step: 11 } as const;

/** The share of a rise the part that was out takes to sink, and the one after which nothing else moves. */
const RISE = { sinks: 0.34, waits: 0.12, ends: 0.92 } as const;

/** The shares of her end in which she still stands and in which the circle goes dark. */
const END = { stands: 0.2, sinks: 0.8 } as const;

/** Seconds the circle takes to close under her once she walks, and to open again. */
const CLOSES = 0.7;

/** How strong the circle is as it waits for a touch, in the fight and once she sleeps. */
const CIRCLES = { waits: 0.75, fights: 1, dark: 0.3 } as const;

/** The light of the circle: its color, how strong it is and how far it reaches, against the picture of its glow. */
const GLOW = {
	element: "darkness",
	waits: 0.45,
	fights: 0.5,
	reach: 1.7,
	beats: 0.12,
	pace: 1.8,
} as const;

/** Her own light, from her feet, in pixels. */
const LIGHT = { across: 150, down: 124, over: 96 } as const;

/** Where her crown was in the last frame, which it leaves little by little. */
const CROWNS = new WeakMap<Tiamat, Vector & { time: number }>();

/** Where she fell in each lair, which is where her crown stays. */
const LEFT = new WeakMap<Room, Vector>();

/** What was last asked to be painted for each playthrough. */
const ASKED = new WeakMap<Game, string>();

/** Has her painted before she is needed: what is out of her first, and what comes next while the character fights it. */
export function prepareQueen(game: Game): void {
	let { room, rooms } = game;
	let lair = rooms.find(isLair);
	if (lair === undefined) return;
	let phase = room === lair ? (lair.tiamat?.phase ?? 0) : null;
	let key = `${room.id}/${phase}`;
	if (ASKED.get(game) === key) return;
	ASKED.set(game, key);
	let next = Math.min(2, (phase ?? 0) + 1) as Emergence;
	let parts: QueenPart[] = phase === null ? ["circle", 0] : ["circle", phase, next];
	let orders = [...new Set(parts)].map(queenOrder);
	if (phase === null) STUDIO.prepare(orders);
	else STUDIO.hurry(orders);
}

/** Lets nothing show under the near edge of the circle, where the floor is open. */
function clipAtCircle({ context }: Brush, { x, y }: Vector): void {
	let { across, down } = CIRCLE;
	context.beginPath();
	context.moveTo(x - across * 1.6, y - TALL * 1.6);
	context.lineTo(x + across * 1.6, y - TALL * 1.6);
	context.lineTo(x + across * 1.6, y);
	context.lineTo(x + across, y);
	context.ellipse(x, y, across, down, 0, 0, Math.PI);
	context.lineTo(x - across * 1.6, y);
	context.closePath();
	context.clip();
}

/** How much of her is under the floor, from 0 to 1, and the phase that shows. */
function sunkOf({ length, phase, stage, time }: Tiamat): { phase: Emergence; sunk: number } {
	let share = Math.min(1, time / length);
	if (stage === "fights") return { phase, sunk: 0 };
	if (stage === "sinks") return { phase, sunk: share ** 2 };
	if (stage === "falls") {
		let gone = (share - END.stands) / (END.sinks - END.stands);
		return { phase, sunk: Math.min(1, Math.max(0, gone)) ** 1.5 };
	}
	if (phase > 0 && share < RISE.sinks) {
		return { phase: (phase - 1) as Emergence, sunk: (share / RISE.sinks) ** 2 };
	}
	let from = phase > 0 ? RISE.sinks : RISE.waits;
	let out = Math.min(1, Math.max(0, (share - from) / (RISE.ends - from)));
	return { phase, sunk: (1 - out) ** 2 };
}

/** How her body holds itself now. */
function stanceOf(
	{ clawing, phase, stage, walked }: Tiamat,
	isWalking: boolean,
	time: number,
): StanceName {
	if (phase === 0) return "calm";
	if (clawing !== null && clawing < CLAWS.lands) return "gather";
	if (phase === 2 && stage === "fights" && isWalking) {
		let steps = ["left", "calm", "right", "calm"] as const;
		return steps[Math.floor(walked / PACE.step) % steps.length]!;
	}
	return Math.floor(time * PACE.breath) % 2 === 0 ? "calm" : "breath";
}

/** How far she had walked in the last frame, and when she last took a step. */
const WALKS = new WeakMap<Tiamat, { walked: number; since: number }>();

/** Whether she is walking, and for a moment after her last step. */
function isWalking(tiamat: Tiamat, time: number): boolean {
	let last = WALKS.get(tiamat);
	if (last === undefined || last.walked !== tiamat.walked) {
		WALKS.set(tiamat, { walked: tiamat.walked, since: last === undefined ? -Infinity : time });
		return last !== undefined;
	}
	return time - last.since < 0.15;
}

/** One of her heads as it shows: its pose, its color and how much of it is left. */
interface Shown {
	index: number;
	pose: HeadPose;
	tone: Tone | null;
	opacity: number;
}

/** The heads that show, from the furthest to the nearest, with whichever strikes over the others. */
function headsOf(tiamat: Tiamat, view: TiamatView, phase: Emergence): Shown[] {
	let order = ORDERS[phase === 0 ? "alone" : "whole"][view === "side" ? "side" : "front"];
	let last = tiamat.asleep.length === TIAMAT_HEADS.length ? tiamat.asleep.at(-1) : null;
	return order
		.flatMap((index): Shown[] => {
			let pose = headPose(tiamat, index);
			let foe = tiamat.heads[index]!;
			if (!isAsleep(tiamat, index)) return [{ index, pose, tone: toneOf(foe), opacity: 1 }];
			if (foe.species === last) return [{ index, pose, tone: null, opacity: 1 }];
			let gone = tiamat.vanishing.find((one) => one.index === index);
			if (gone === undefined) return [];
			let left = 1 - gone.time / VANISHES;
			return [{ index, pose, tone: left > 0.8 ? "flash" : null, opacity: left }];
		})
		.sort((one, other) => Number(one.pose === "strike") - Number(other.pose === "strike"));
}

/** Draws the sparks a head turns into as it vanishes, in its two colors. */
function drawSparks({ context }: Brush, tiamat: Tiamat, { index, opacity }: Shown): void {
	let view = viewOf(tiamat.facing);
	let head = headSpot({ phase: tiamat.phase, view }, index, "tired");
	let up = 1 - opacity;
	context.save();
	context.globalAlpha = Math.min(1, opacity * 1.6);
	for (let spark = 0; spark < 26; spark++) {
		let along = ((spark * 7) % 26) / 26;
		let spot = [
			head[0] * along + Math.sin(spark * 2.4) * 12,
			head[1] * along + 30 * (1 - along),
		] as const;
		let { x, y } = placeOf(tiamat.at, tiamat.facing, spot);
		context.fillStyle = TONES[index]![spark % 2]!;
		context.fillRect(snap(x), snap(y - up * (26 + (spark % 5) * 9)), 2, 2);
	}
	context.restore();
}

/** Where her crown is now, on its way to the head whose turn it is, or null while no head is up to wear it. */
function crownOf(tiamat: Tiamat, time: number): { at: Vector; isLit: boolean } | null {
	let index = crowned(tiamat);
	if (index === null) return null;
	let pose = headPose(tiamat, index);
	let view = viewOf(tiamat.facing);
	let [across, up] = headSpot({ phase: tiamat.phase, view }, index, pose);
	let isNear = pose === "strike" || (view === "side" && pose === "signal");
	let ahead = view === "side" && isNear ? -4 : 0;
	let to = placeOf(tiamat.at, tiamat.facing, [
		across + ahead,
		up + (isNear ? CROWN.near : CROWN.over),
	]);
	let from = CROWNS.get(tiamat) ?? { ...to, time };
	let share = 1 - Math.exp(-CROWN.glides * Math.max(0, time - from.time));
	let at = { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share };
	CROWNS.set(tiamat, { ...at, time });
	return { at, isLit: pose === "signal" };
}

/** Draws what her heads suffer: flames, ice and bubbles where each one is. */
function drawAilments(brush: Brush, { game, time }: Scene, tiamat: Tiamat): void {
	for (let [index, foe] of tiamat.heads.entries()) {
		if (isAsleep(tiamat, index) || !game.room.foes.includes(foe)) continue;
		let mark = (state: string, left: number) => {
			if (left <= 0) return;
			let play = { time: time + index * 0.3, opacity: Math.min(1, left / 0.4) };
			drawEffectAt(brush, `boss-state/${state}`, { x: foe.x, y: foe.y + 12 }, play);
		};
		mark("burning", foe.burning);
		mark("slowed", foe.slowed);
		mark("soaked", foe.soaked);
		mark("poisoned", foe.poisoned);
	}
}

/** Draws all that is out of her now. */
function drawQueen(brush: Brush, scene: Scene, tiamat: Tiamat): void {
	let { context } = brush;
	let { time } = scene;
	let { phase, sunk } = sunkOf(tiamat);
	let view = viewOf(tiamat.facing);
	let isMirrored = tiamat.facing === "left";
	let at = { x: snap(tiamat.at.x), y: snap(tiamat.at.y) };
	let below = { x: at.x, y: at.y + snap(sunk * TALL * 1.12) };
	let stance = stanceOf(tiamat, isWalking(tiamat, time), time);
	let draw = (name: string, tone: Tone | null = null) =>
		drawQueenPiece(brush, phase, name, { at: below, isMirrored, tone });
	let heads = headsOf(tiamat, view, phase);
	context.save();
	if (sunk > 0) clipAtCircle(brush, at);
	draw(bodyPiece("behind", view, stance));
	let drawHead = ({ index, opacity, pose, tone }: Shown) => {
		let frame = Math.floor(time * PACE.breath + index * 0.37);
		context.globalAlpha = opacity;
		draw(neckPiece(view, index, pose, frame), tone);
		context.globalAlpha = 1;
	};
	let isOver = ({ index, pose }: Shown) =>
		phase === 2 && view === "side" && index === HINDMOST && pose === "tired";
	for (let head of heads) if (!isOver(head)) drawHead(head);
	draw(bodyPiece("before", view, stance));
	for (let head of heads) if (isOver(head)) drawHead(head);
	context.restore();
	if (sunk > 0) drawQueenPiece(brush, "circle", "near", { at });
	for (let head of heads) if (head.opacity < 1) drawSparks(brush, tiamat, head);
	if (tiamat.stage !== "fights") {
		CROWNS.delete(tiamat);
		return;
	}
	drawAilments(brush, scene, tiamat);
	let crown = crownOf(tiamat, time);
	if (crown === null) return;
	let place = { x: snap(crown.at.x), y: snap(crown.at.y) };
	drawQueenPiece(brush, "circle", crown.isLit ? "crown-lit" : "crown", { at: place });
}

/** How strong the circle of a lair is now, from 0 to 1, and where it is. */
function circleIn(room: Room): { at: Vector; strength: number; isOut: boolean } {
	let { tiamat } = room;
	if (tiamat === undefined) {
		let isDark = circleOf(room)?.used === true;
		return { at: CIRCLE, strength: isDark ? CIRCLES.dark : CIRCLES.waits, isOut: false };
	}
	let { at, length, phase, stage, time } = tiamat;
	if (stage === "falls") {
		let share = time / length;
		let opens = Math.min(1, time / CLOSES);
		let left = share < END.sinks ? 1 : (1 - share) / (1 - END.sinks);
		return { at, strength: opens * (CIRCLES.dark + (1 - CIRCLES.dark) * left), isOut: true };
	}
	let isClosing = phase === 2 && stage === "fights";
	let strength = isClosing ? Math.max(0, 1 - time / CLOSES) : CIRCLES.fights;
	return { at, strength, isOut: true };
}

/** The light the circle of the lair gives, or null where none shines. */
export function queenGlowOf(
	{ artwork, time }: Scene,
	room: Room,
): (Vector & { glow: Scene["artwork"]["lights"]["torch"]; size: number; strength: number }) | null {
	if (!isLair(room)) return null;
	let { at, isOut, strength } = circleIn(room);
	let isDark = room.tiamat === undefined && circleOf(room)?.used === true;
	if (isDark || strength === 0) return null;
	let beat = 1 - GLOW.beats + GLOW.beats * Math.sin(time * GLOW.pace);
	let power = (isOut ? GLOW.fights : GLOW.waits) * strength * beat;
	let glow = artwork.lights.circles[GLOW.element];
	return { x: at.x, y: at.y, glow, size: GLOW.reach, strength: power };
}

/** Draws the circle of the lair on the floor, under everybody in it. */
export function drawQueenCircle(brush: Brush, scene: Scene, room: Room): void {
	if (!isLair(room)) return;
	let { context } = brush;
	let { at, strength } = circleIn(room);
	let light = queenGlowOf(scene, room);
	if (light !== null) {
		context.globalCompositeOperation = "lighter";
		context.globalAlpha = light.strength;
		drawLight(context, light.glow, light, light.size);
		context.globalCompositeOperation = "source-over";
	}
	context.globalAlpha = strength;
	let place = { x: snap(at.x), y: snap(at.y) };
	drawQueenPiece(brush, "circle", "circle", { at: place });
	drawQueenPiece(brush, "circle", "near", { at: place });
	context.globalAlpha = 1;
}

/** Tiamat in the room the character is in, or the crown she left on the floor of her lair. */
export function queenOf(brush: Brush, scene: Scene): Standing[] {
	let { game } = scene;
	prepareQueen(game);
	let { room } = game;
	let { tiamat } = room;
	if (tiamat !== undefined) {
		LEFT.set(room, { x: tiamat.at.x, y: tiamat.at.y });
		return [{ y: tiamat.at.y, draw: () => drawQueen(brush, scene, tiamat) }];
	}
	if (!isLair(room) || circleOf(room)?.used !== true) return [];
	let { x, y } = LEFT.get(room) ?? CIRCLE;
	let at = { x: snap(x), y: snap(y) };
	return [{ y, draw: () => drawQueenPiece(brush, "circle", "crown", { at }) }];
}

/** The light she carries, which grows as she comes out and goes with her. */
export function queenLightOf({ tiamat }: Room): BodyLight | null {
	if (tiamat === undefined) return null;
	let { across, down, over } = LIGHT;
	let { x, y } = tiamat.at;
	return { x, y: y - over, across, down, strength: 1 - sunkOf(tiamat).sunk };
}
