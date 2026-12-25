/**
 * The marks on the floor: the warning of where a blow is about to land, which fills up until it does and
 * shows in the dark, and what stays there and goes on hurting.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Mark, MarkKind } from "~/app/services/game/foes/mind";
import type { Vector } from "~/app/services/game/types";

import { BLOW_RADIUS } from "~/resources/art/spells/blows";
import { snap } from "~/resources/art/sprite";

import type { Brush, Scene, Standing } from "./scene";

import { drawEffectAt } from "./studio";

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
	ice: "#80dcff",
	burst: "#ff7a3c",
};

/** What stays burning, frozen or sticky, by the kind that left it, and the radius it is drawn for. */
const LEFT: Readonly<Partial<Record<MarkKind, { name: string; radius: number }>>> = {
	venom: { name: "patch/venom", radius: BLOW_RADIUS },
	web: { name: "patch/web", radius: BLOW_RADIUS },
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
function fillCircle(context: CanvasRenderingContext2D, { x, y }: Vector, radius: number): void {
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

/** Draws every warning over the dark: a rim as wide as the blow, which fills up until it lands. */
export function drawWarnings({ context }: Brush, scene: Scene): void {
	for (let mark of marksIn(scene)) {
		let { kind, lands, lasts, radius, time } = mark;
		let isWarning = time < lands;
		let share = Math.min(1, time / lands);
		context.save();
		context.fillStyle = PAINTS[kind];
		if (isWarning) {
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

/** What the marks that have landed leave on the floor. */
export function patchesOf(brush: Brush, scene: Scene): Standing[] {
	return marksIn(scene).flatMap((mark): Standing[] => {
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
}

/** Where the marks shine: the ones of fire, ice and lightning that are still there. */
export function shiningMarks(scene: Pick<Scene, "game">): Mark[] {
	return marksIn(scene).filter(
		({ kind, lands, time }) =>
			time >= lands && (kind === "fire" || kind === "ice" || kind === "shock"),
	);
}
