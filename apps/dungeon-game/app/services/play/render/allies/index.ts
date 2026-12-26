/**
 * The allies a spell calls, in a room: how each comes out of the ground, what it throws, its light and the
 * bar of its life for a while after a hit.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AllyKind } from "~/app/services/game/allies/kinds/index";
import type { Ally } from "~/app/services/game/allies/state";

import { ALLY_TIMES } from "~/app/services/game/allies/balance";
import { snap } from "~/resources/art/sprite";

import type { SpellLight } from "../magic/drawing";
import type { Brush, Scene, Standing } from "../scene";

import { castShadow } from "../brush";

import type { AllyDrawing } from "./drawing";

import { ARCHER_DRAWING } from "./archer";
import { GOLEM_DRAWING } from "./golem";
import { MAGE_DRAWING } from "./mage";
import { WARRIOR_DRAWING } from "./warrior";

/** The allies by name. */
export const ALLY_DRAWINGS: { readonly [Kind in AllyKind]: AllyDrawing } = {
	warrior: WARRIOR_DRAWING,
	archer: ARCHER_DRAWING,
	mage: MAGE_DRAWING,
	golem: GOLEM_DRAWING,
};

/** The size of the bar of life over an ally, in units, and the colors of its light and its edge. */
const BAR = { width: 14, height: 3, full: "#58e8c0", low: "#f0b050", edge: "#0e2228" } as const;

/** Draws an ally, or the part of it that is already out of the ground. */
function drawAlly(brush: Brush, scene: Scene, ally: Ally): void {
	let { context } = brush;
	let { action, kind, x, y } = ally;
	let { draw, shadow, tall } = ALLY_DRAWINGS[kind];
	let share = action.kind === "rise" ? Math.min(1, action.time / ALLY_TIMES.rise) : 1;
	castShadow(brush, x, y, shadow * share);
	context.save();
	if (share < 1) {
		context.beginPath();
		context.rect(snap(x) - 40, snap(y) - 60, 80, 61);
		context.clip();
		context.translate(0, snap((1 - share) ** 2 * tall));
	}
	draw(brush, scene, ally);
	context.restore();
}

/** The allies of the character, each to draw at its turn. */
export function alliesOf(brush: Brush, scene: Scene): Standing[] {
	return scene.game.allies.map((ally) => ({ y: ally.y, draw: () => drawAlly(brush, scene, ally) }));
}

/** Draws what the allies shot, with its shadow under it. */
export function drawDarts(brush: Brush, scene: Scene): void {
	for (let { owner, velocity, x, y } of scene.game.darts) {
		castShadow(brush, x, y + 6, 0.5);
		let turn = Math.atan2(velocity.y, velocity.x);
		ALLY_DRAWINGS[owner.kind].shot?.draw(brush, scene, { x, y, turn });
	}
}

/** The light of the eyes of each ally and of each dart, which keeps them in sight in the dark. */
export function alliesLights({ allies, darts }: Scene["game"]): SpellLight[] {
	let eyes = allies.map(({ kind, x, y }) => ({ ...ALLY_DRAWINGS[kind].light, x, y: y - 12 }));
	let thrown = darts.flatMap(({ owner, x, y }) => {
		let { shot } = ALLY_DRAWINGS[owner.kind];
		return shot === undefined ? [] : [{ ...shot.light, x, y }];
	});
	return [...eyes, ...thrown];
}

/** Draws over the dark the life of each ally that was hit a moment ago or has little left. */
export function drawAllySigns({ context }: Brush, { game }: Scene): void {
	for (let { kind, life, sinceHit, x, y } of game.allies) {
		let isLow = life < 0.35;
		if (life >= 1 || (sinceHit > ALLY_TIMES.bar && !isLow)) continue;
		let { edge, full, height, low, width } = BAR;
		let [left, top] = [snap(x - width / 2), snap(y - ALLY_DRAWINGS[kind].tall - 6)];
		let filled = Math.max(0.5, snap((width - 1) * life));
		context.fillStyle = edge;
		context.fillRect(left, top, width, height);
		context.fillStyle = isLow ? low : full;
		context.fillRect(left + 0.5, top + 0.5, filled, height - 1);
	}
}
