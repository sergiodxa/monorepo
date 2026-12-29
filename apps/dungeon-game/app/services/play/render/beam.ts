/**
 * The light an enemy holds on somebody: a circle on the floor that follows them, and the ray that comes down to it
 * from whoever throws it, so a player sees at once where to step and whom to stop.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Mark } from "~/app/services/game/foes/mind";
import type { Vector } from "~/app/services/game/types";

import { snap } from "~/resources/art/sprite";

import type { Brush, Scene } from "./scene";

import { drawEffectAt } from "./studio";

/** Where a ray begins over the feet of its owner and toward its mark, half its width there, its color and how solid it is. */
const RAY = { up: 52, ahead: 8, thin: 2, paint: "#ffe9a0", opacity: 0.26 } as const;

/** The radius the circle of light is drawn for, so it covers what its mark reaches. */
const LIGHT_RADIUS = 21;

/** Draws the ray between its owner and its mark, a row or a column at a time so its edge stays in pixels. */
function drawRay({ context }: Brush, from: Vector, to: Vector, radius: number): void {
	let [dx, dy] = [to.x - from.x, to.y - from.y];
	let isTall = Math.abs(dy) >= Math.abs(dx);
	let steps = Math.max(1, Math.round(Math.max(Math.abs(dx), Math.abs(dy))));
	context.fillStyle = RAY.paint;
	for (let step = 0; step < steps; step++) {
		let share = step / steps;
		let half = Math.round(RAY.thin + (radius - RAY.thin) * share);
		let [x, y] = [snap(from.x + dx * share), snap(from.y + dy * share)];
		if (isTall) context.fillRect(x - half, y, half * 2, 1);
		else context.fillRect(x, y - half, 1, half * 2);
	}
}

/** Draws the light a mark is, with the ray from whoever has it, which ends at the edge of the light. */
export function drawBeam(brush: Brush, scene: Scene, mark: Mark): void {
	let owner = scene.game.room.foes.find(({ mind }) => mind?.marks.includes(mark) === true);
	let { context } = brush;
	context.save();
	if (owner !== undefined) {
		let from = {
			x: owner.x + Math.sign(mark.x - owner.x) * RAY.ahead,
			y: owner.y - RAY.up,
		};
		context.beginPath();
		context.rect(0, 0, context.canvas.width, context.canvas.height);
		context.arc(mark.x, mark.y, mark.radius, 0, Math.PI * 2);
		context.clip("evenodd");
		context.globalAlpha = RAY.opacity;
		drawRay(brush, from, mark, mark.radius);
	}
	context.restore();
	drawEffectAt(brush, "bronze/light", mark, { time: scene.time, size: mark.radius / LIGHT_RADIUS });
}
