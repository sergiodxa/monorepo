/**
 * The marks on the floor: the warning of where a blow is about to land, which fills up until it does and
 * shows in the dark, and what stays there and goes on hurting.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Mark, MarkKind } from "~/app/services/game/foes/mind";
import type { Vector } from "~/app/services/game/types";

import { moveOf } from "~/app/services/game/foes/state";
import { isWall } from "~/app/services/game/world/geometry";
import { BLOW_RADIUS } from "~/resources/art/spells/blows/blow-radius";
import { snap } from "~/resources/art/sprite";

import type { Brush, Scene, Standing } from "./scene";

import { drawBeam } from "./beam";
import { drawEffectAt } from "./studio";
import { warningPaint } from "./warning-paint";

/** Below everything that stands, for what lies on the floor. */
export const FLOOR = -1000;

/** The seconds something on the floor takes to fade at its end. */
const FADES = 0.4;

/** The color of each warning, by what is coming. */
const PAINTS: Readonly<Record<MarkKind, string>> = {
	slam: "#ff6048",
	rubble: "#ff6048",
	bite: "#ff6048",
	roots: "#e8a050",
	shock: "#c8a0ff",
	fire: "#ff9040",
	venom: "#a8e848",
	web: "#e8ecff",
	snare: "#d8b078",
	ice: "#80dcff",
	wave: "#58b8f0",
	shade: "#b080ff",
	beam: "#ffe9a0",
	burst: "#ff7a3c",
};

/** What stays burning, frozen or sticky, by the kind that left it, and the radius it is drawn for. */
const LEFT: Readonly<Partial<Record<MarkKind, { name: string; radius: number }>>> = {
	venom: { name: "patch/venom", radius: BLOW_RADIUS },
	web: { name: "patch/web", radius: BLOW_RADIUS },
	snare: { name: "burrow/kobold-snare", radius: 14 },
	fire: { name: "meteor/area", radius: 30 },
	ice: { name: "ice-prison/area", radius: 30 },
	shock: { name: "storm/area", radius: 14 },
};

/** Every mark of the room that can already be seen. */
function marksIn({ game }: Pick<Scene, "game">): Mark[] {
	let { bursts = [], foes } = game.room;
	let marks = [...foes.flatMap(({ mind }) => mind?.marks ?? []), ...bursts];
	return marks.filter(({ time }) => time >= 0);
}

/** Fills a circle row by row, so its edge keeps the size of the pixels around it. */
export function fillCircle(
	context: CanvasRenderingContext2D,
	{ x, y }: Vector,
	radius: number,
): void {
	for (let row = -radius; row < radius; row++) {
		let half = snap(Math.sqrt(Math.max(0, radius * radius - (row + 0.5) ** 2)));
		context.fillRect(snap(x) - half, snap(y) + row, half * 2, 1);
	}
}

/** Draws the edge of a circle, broken in dashes that turn. */
export function drawRim(
	context: CanvasRenderingContext2D,
	{ x, y }: Vector,
	radius: number,
	turned: number,
): void {
	let dots = Math.max(12, Math.round(radius * 3));
	for (let dot = 0; dot < dots; dot++) {
		if (dot % 6 > 3) continue;
		let angle = (dot / dots) * Math.PI * 2 + turned;
		let [column, row] = [Math.cos(angle) * radius, Math.sin(angle) * radius];
		context.fillRect(snap(x + column) - 1, snap(y + row) - 1, 2, 2);
	}
}

/** The waves of a ring: how far each one is behind the first, in units, and how solid it is. */
const WAVES = [
	[0, 1],
	[6, 0.55],
	[12, 0.25],
] as const;

/** Draws a ring that grows: the edge that hurts, and two fainter waves inside it. */
export function drawRing(
	context: CanvasRenderingContext2D,
	{ x, y }: Vector,
	radius: number,
): void {
	for (let [behind, opacity] of WAVES) {
		let far = radius - behind;
		if (far <= 0) continue;
		context.globalAlpha = opacity;
		let dots = Math.round(far * 7);
		for (let dot = 0; dot < dots; dot++) {
			let angle = (dot / dots) * Math.PI * 2;
			let [column, row] = [Math.cos(angle) * far, Math.sin(angle) * far];
			context.fillRect(snap(x + column) - 1, snap(y + row) - 1, 2, 2);
		}
	}
}

/** The light that comes through a wall where somebody is about to walk out of it, and how tall it grows. */
const WAY = { paint: "#a8e8ff", tall: 26, half: 8 } as const;

/** Draws the wall giving way: a pale shape the size of a body that gets solid, with motes that rise from it. */
function drawWay(
	context: CanvasRenderingContext2D,
	{ x, y }: Vector,
	share: number,
	time: number,
): void {
	let tall = Math.round(WAY.tall * (0.35 + share * 0.65));
	context.save();
	context.fillStyle = WAY.paint;
	for (let row = 0; row < tall; row++) {
		let up = row / tall;
		let half = Math.round(WAY.half * Math.sqrt(1 - up ** 3) + Math.sin(time * 9 + row * 0.7));
		context.globalAlpha = (0.12 + share * 0.38) * (1 - up * 0.5);
		context.fillRect(snap(x) - half, snap(y) - row, half * 2, 1);
	}
	context.globalAlpha = 0.5 + share * 0.5;
	for (let mote = 0; mote < 5; mote++) {
		let up = (time * 0.9 + mote * 0.21) % 1;
		let across = Math.sin(mote * 2.3 + time * 2) * WAY.half;
		context.fillRect(snap(x + across), snap(y - up * (WAY.tall + 8)), 1, 2);
	}
	context.restore();
}

/** How far apart the pieces of a crack are, and the seconds each one stays open, in pixels and seconds. */
const CRACK = { gap: 5, stays: 1.6 } as const;

/** Where each mark that travels has been, and when. */
const TRAILS = new WeakMap<Mark, (Vector & { since: number })[]>();

/** The crack that whoever travels under the floor leaves behind, which closes after a moment. */
function cracksOf({ context }: Brush, scene: Scene): Standing[] {
	let moving = marksIn(scene).filter(({ speed }) => speed !== undefined);
	return moving.flatMap((mark): Standing[] => {
		let trail = TRAILS.get(mark) ?? [];
		TRAILS.set(mark, trail);
		let last = trail.at(-1);
		if (last === undefined || Math.hypot(last.x - mark.x, last.y - mark.y) >= CRACK.gap)
			trail.push({ x: mark.x, y: mark.y, since: scene.time });
		let draw = () => {
			for (let [index, { since, x, y }] of trail.entries()) {
				let left = 1 - (scene.time - since) / CRACK.stays;
				if (left <= 0) continue;
				let side = index % 2 === 0 ? -2 : 2;
				let wide = Math.max(1, Math.round(5 * left));
				context.fillStyle = "#120c14";
				context.fillRect(snap(x + side) - wide, snap(y) - 1, wide * 2, 3);
				context.fillStyle = "#a08878";
				context.fillRect(snap(x + side) - wide - 1, snap(y) - 2, 3, 1);
				context.fillRect(snap(x + side) + wide - 2, snap(y) + 2, 3, 1);
			}
		};
		return [{ y: FLOOR, draw }];
	});
}

/** The line along which a shot will go: how far it is drawn, the space between its dots, and its color. */
const AIM = { far: 260, gap: 5, paint: "#ffd8f0" } as const;

/** Draws a thin line from each foe that shows where its shot will go, up to the first wall, brighter as it nears. */
function drawAims({ context, warnings }: Brush, { game }: Scene): void {
	for (let foe of game.room.foes) {
		let { action, x, y } = foe;
		if (action.kind !== "windup") continue;
		let move = moveOf(game, foe, action.move);
		if (move.kind !== "shoot" || move.shows !== true) continue;
		let share = Math.min(1, action.time / move.windup);
		context.save();
		context.fillStyle = warningPaint(warnings, AIM.paint, share > 0.7);
		context.globalAlpha = 0.3 + share * 0.6;
		for (let far = 12; far < AIM.far; far += share > 0.6 ? 1 : AIM.gap) {
			let at = { x: x + action.aim.x * far, y: y + action.aim.y * far };
			if (isWall(game.room, at.x, at.y)) break;
			context.fillRect(snap(at.x), snap(at.y - 4), 1, 1);
		}
		context.restore();
	}
}

/** Draws every warning over the dark: a rim as wide as the blow, which fills up until it lands. */
export function drawWarnings(brush: Brush, scene: Scene): void {
	let { context, warnings } = brush;
	drawAims(brush, scene);
	for (let mark of marksIn(scene)) {
		let { kind, lands, lasts, radius, time } = mark;
		if (kind === "beam") {
			drawBeam(brush, scene, mark);
			continue;
		}
		let isWarning = time < lands;
		let share = Math.min(1, time / lands);
		if (mark.isWay === true) {
			drawWay(context, mark, share, scene.time);
			continue;
		}
		context.save();
		context.fillStyle = warningPaint(warnings, PAINTS[kind], share > 0.7);
		if (mark.isRing === true) {
			drawRing(context, mark, radius * share);
			context.globalAlpha = 0.5;
			drawRim(context, mark, radius, scene.time * 0.8);
		} else if (isWarning) {
			context.globalAlpha = 0.16 + share * 0.16;
			fillCircle(context, mark, Math.round(radius * share));
			context.globalAlpha = share > 0.7 ? 1 : 0.75;
			drawRim(context, mark, radius, scene.time * 0.8);
		} else {
			context.globalAlpha = 0.45 * Math.min(1, (lands + lasts - time) / FADES);
			drawRim(context, mark, radius, 0);
		}
		context.restore();
	}
}

/** The puddles, frost, shadow and sprouts that lie in the room. */
function leavingsOf(brush: Brush, { game }: Scene): Standing[] {
	return (game.room.leavings ?? []).map(({ kind, lasts, radius, time, x, y }): Standing => {
		let play = {
			time,
			size: radius / BLOW_RADIUS,
			opacity: Math.max(0, Math.min(1, (lasts - time) / FADES)),
		};
		return { y: FLOOR, draw: () => void drawEffectAt(brush, `left/${kind}`, { x, y }, play) };
	});
}

/** What the marks that have landed leave on the floor, and the cracks of whoever goes under it. */
export function patchesOf(brush: Brush, scene: Scene): Standing[] {
	let patches = marksIn(scene).flatMap((mark): Standing[] => {
		let { kind, lands, lasts, radius, time } = mark;
		let left = LEFT[kind];
		if (left === undefined || time < lands) return [];
		let play = {
			time: time - lands,
			size: radius / left.radius,
			opacity: Math.max(0, Math.min(1, (lands + lasts - time) / FADES)),
		};
		return [{ y: FLOOR, draw: () => void drawEffectAt(brush, left.name, mark, play) }];
	});
	return [...leavingsOf(brush, scene), ...patches, ...cracksOf(brush, scene)];
}

/** Where the marks shine: the ones of fire, ice and lightning that are still there. */
export function shiningMarks(scene: Pick<Scene, "game">): Mark[] {
	return marksIn(scene).filter(
		({ kind, lands, time }) =>
			time >= lands && (kind === "fire" || kind === "ice" || kind === "shock"),
	);
}
