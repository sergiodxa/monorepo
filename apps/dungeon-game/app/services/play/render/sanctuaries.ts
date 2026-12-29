/**
 * The circle on the floor of a sanctuary, in the colors of its element: faint while it waits for a touch, lit line by
 * line as it calls its lord, bright while the lord is out and dark while it is away.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { LordSpecies } from "~/app/services/game/lords/kinds";
import type { Room, Vector } from "~/app/services/game/types";
import type { Picture } from "~/resources/art/sprite";

import { APPEARS, CIRCLE, SANCTUARIES } from "~/app/services/game/lords/balance";
import { circleOf } from "~/app/services/game/lords/circle";
import { isLord } from "~/app/services/game/lords/kinds";
import { lordOn } from "~/app/services/game/lords/sanctuaries";
import { isSanctuary } from "~/app/services/game/world/geometry";
import { HEADS } from "~/resources/art/creatures/heads";
import { snap } from "~/resources/art/sprite";

import type { Brush, Scene, Standing } from "./scene";

import { drawLight } from "./brush";
import { drawCreature, scaleOf } from "./creatures";
import { drawEffectAt } from "./studio";

/** How strong the circle and its light are, and how far its light reaches, up to 1 and as a share of its picture. */
interface Look {
	circle: number;
	light: number;
	reach: number;
}

/** How a circle looks in each of its moments: waiting for a touch, with its lord out, and with the lord away. */
const LOOKS = {
	waits: { circle: 0.4, light: 0.35, reach: 0.8 },
	ruled: { circle: 0.9, light: 0.85, reach: 1.7 },
	away: { circle: 0.16, light: 0, reach: 0.8 },
} as const satisfies Record<string, Look>;

/**
 * How strong its light is over everything around it, where less of it is left so nobody is washed out, and how much
 * and how fast it beats, in radians a second.
 */
const LIGHT = { over: 0.5, beats: 0.12, pace: 1.8 } as const;

/** The share of the call in which the lines light up, before the lord begins to come out. */
const LINES = 0.55;

/** Half the width of the hole a lord comes out of, how far it sinks past its head, and how far its hem shows, in units. */
const HOLE = { half: 110, under: 12, hem: 5 } as const;

/** The light a circle gives now, over whoever stands there. */
interface CircleLight extends Vector {
	glow: Picture;
	size: number;
	strength: number;
}

/** The lord a room is the sanctuary of, or null for any other room. */
function lordIn({ floor, progress, seed }: Scene["game"], room: Room): LordSpecies | null {
	return isSanctuary(room) ? lordOn(seed, floor, progress.world) : null;
}

/** How far the call of a room has gone, from 0 to 1. */
function callOf({ rising }: Room): number {
	return rising === undefined ? 0 : Math.min(1, rising.time / APPEARS.time);
}

/** How the circle of a room looks now; during a call its light grows until it fills the floor. */
function lookOf(room: Room): Look {
	if (room.foes.some(({ species }) => isLord(species))) return LOOKS.ruled;
	if (room.rising === undefined) return circleOf(room)?.used === true ? LOOKS.away : LOOKS.waits;
	let share = callOf(room);
	let grown = (from: number, to: number) => from + (to - from) * share;
	let { ruled, waits } = LOOKS;
	return {
		circle: waits.circle,
		light: grown(waits.light, ruled.light),
		reach: grown(waits.reach, ruled.reach),
	};
}

/** The light of the circle of a room, in the color of its element, or null for a room where none shines. */
export function circleLightOf({ artwork, game, time }: Scene, room: Room): CircleLight | null {
	let lord = lordIn(game, room);
	let { light, reach } = lookOf(room);
	if (lord === null || light === 0) return null;
	let glow = artwork.lights.circles[SANCTUARIES[lord].element];
	let beat = 1 - LIGHT.beats + LIGHT.beats * Math.sin(time * LIGHT.pace);
	return { ...CIRCLE, glow, size: reach, strength: light * beat };
}

/** The light of the circle of a room as it is left over whoever stands in it. */
export function circleGlowOf(scene: Scene, room: Room): CircleLight | null {
	let light = circleLightOf(scene, room);
	return light === null ? null : { ...light, strength: light.strength * LIGHT.over };
}

/** Draws the lines a call has lit so far, one after another around the circle. */
function drawLit({ context }: Brush, share: number, draw: () => void): void {
	let from = -Math.PI / 2;
	context.save();
	context.beginPath();
	context.moveTo(CIRCLE.x, CIRCLE.y);
	context.arc(CIRCLE.x, CIRCLE.y, HOLE.half, from, from + Math.PI * 2 * share);
	context.closePath();
	context.clip();
	draw();
	context.restore();
}

/** Draws the circle of a room and its light on the floor, under everybody in it; any other room has none. */
export function drawCircleOf(brush: Brush, scene: Scene, room: Room): void {
	let lord = lordIn(scene.game, room);
	if (lord === null) return;
	let { context } = brush;
	let light = circleLightOf(scene, room);
	if (light !== null) {
		context.globalCompositeOperation = "lighter";
		context.globalAlpha = light.strength;
		drawLight(context, light.glow, light, light.size);
		context.globalAlpha = 1;
		context.globalCompositeOperation = "source-over";
	}
	let isTurning = room.foes.some(({ species }) => isLord(species));
	let name = `sanctuary/${SANCTUARIES[lord].element}`;
	let draw = (opacity: number) =>
		void drawEffectAt(brush, name, CIRCLE, { opacity, time: isTurning ? scene.time : 0 });
	draw(lookOf(room).circle);
	let lit = Math.min(1, callOf(room) / LINES);
	if (lit > 0) drawLit(brush, lit, () => draw(1));
}

/** The lord that comes out of the circle of the room the character is in, seen down to where the floor is. */
export function risingOf(brush: Brush, scene: Scene): Standing[] {
	let { rising } = scene.game.room;
	let share = (callOf(scene.game.room) - LINES) / (1 - LINES);
	if (rising === undefined || share <= 0) return [];
	let { lord } = rising;
	let { context } = brush;
	let height = HEADS[lord.species] * scaleOf(lord) + HOLE.under;
	let draw = () => {
		context.save();
		context.beginPath();
		context.rect(lord.x - HOLE.half, 0, HOLE.half * 2, lord.y + HOLE.hem);
		context.clip();
		context.translate(0, snap(height * (1 - share) ** 2));
		drawCreature(brush, scene, lord);
		context.restore();
	};
	return [{ y: lord.y, draw }];
}
