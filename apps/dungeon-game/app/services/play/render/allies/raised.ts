/**
 * How a room draws a foe that rose again: as the foe it was, doing what it does, under the color of the pale
 * fire that holds it up and with that fire at its feet. Any species draws itself, one added later included.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Ally } from "~/app/services/game/allies/state";
import type { Foe } from "~/app/services/game/types";

import { isAway } from "~/app/services/game/allies/state";
import { createFoe } from "~/app/services/game/foes/create";
import { mindOf } from "~/app/services/game/foes/mind";

import type { Tone } from "../studio";

import { hold } from "../brush";
import { drawCreature } from "../creatures";
import { drawFoe } from "../foes";
import { drawShot } from "../spells";
import { drawEffectAt, isCreature } from "../studio";

import type { AllyDrawing } from "./drawing";

import { FLASH, placeOf } from "./drawing";

/** The foe each ally is drawn as, which keeps the count of its steps. */
const BODIES = new WeakMap<Ally, Foe>();

/** What the foe does now, by what the ally does. */
function actionOf({ action, form }: Ally): Foe["action"] {
	let { time } = action;
	let move = form.move ?? "";
	switch (action.kind) {
		case "windup":
			return { kind: "windup", time, aim: action.aim, move };
		case "strike":
			return form.runs === undefined
				? { kind: "act", time, length: form.strike, move, aim: action.aim }
				: { kind: "charge", time, aim: action.aim, struck: false, move };
		case "stagger":
			return { kind: "stagger", time: time + FLASH, length: 1, push: { x: 0, y: 0 } };
		case "rest":
			return { kind: "rest", time, length: form.rest };
		default:
			return { kind: "hunt", time };
	}
}

/** The foe an ally was, standing where the ally does and doing the same. */
export function bodyOf(ally: Ally, time: number): Foe {
	let body = BODIES.get(ally) ?? createFoe(0, ally.species ?? "skeleton", ally);
	BODIES.set(ally, body);
	Object.assign(body, placeOf({ ...ally, action: { kind: "free", time: 0 } }, time), {
		facing: ally.facing,
		walked: ally.walked,
		action: actionOf(ally),
	});
	mindOf(body).hidden = isAway(ally);
	return body;
}

/** How a room draws a foe that rose again. */
export const RAISED_DRAWING: AllyDrawing = {
	tall: 34,
	shadow: 0,
	light: { glow: "necromancy", size: 0.4 },
	draw: (brush, scene, ally) => {
		let { time } = scene;
		let body = bodyOf(ally, time);
		drawEffectAt(brush, "raise-fallen/aura", ally, { time });
		if (isAway(ally)) return;
		let tone: Tone = ally.sinceHit < FLASH ? "flash" : "raised";
		if (isCreature(body.species)) drawCreature(brush, scene, body, tone);
		else drawFoe(brush, scene, body, tone);
	},
	shot: {
		light: { glow: "necromancy", size: 0.35 },
		draw: (brush, { artwork, time }, { look, turn, x, y }) => {
			if (drawShot(brush, { ...(look === undefined ? {} : { look }), x, y: y + 4 }, turn, time))
				return;
			hold(brush, artwork.items.ARROW, { x, y, turn, from: [9, 1] });
		},
	},
};
