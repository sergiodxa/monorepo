/**
 * What foes throw, while it is in the air or lies with its fuse lit: the thing, its shadow, the place it will
 * burst on, and its spark in the dark.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Throw } from "~/app/services/game/foes/throws";

import { heightOf } from "~/app/services/game/foes/throws";
import { lookOf } from "~/resources/art/creatures/kings/index";

import type { SpellLight } from "./magic/drawing";
import type { Brush, Scene, Standing } from "./scene";

import { castShadow } from "./brush";
import { drawRim, fillCircle } from "./marks";
import { drawMissile } from "./missiles";
import { drawEffectAt } from "./studio";
import { warningPaint } from "./warning-paint";

/** What is drawn for a thing no style has a drawing of. */
const USUAL = "shot/stone";

/** The color of the place something will burst on, and of one on its way back to its thrower. */
const PAINTS = { coming: "#ff7a3c", back: "#9ce8ff" } as const;

/** Everything thrown in the room. */
function throwsIn({ game }: Pick<Scene, "game">): ReadonlyArray<Throw> {
	return game.room.throws ?? [];
}

/** The things in the air or on the floor, each at its turn. A weapon turns as it flies. */
export function throwsOf(brush: Brush, scene: Scene): Standing[] {
	return throwsIn(scene).map((thing) => {
		let { by, comes, flies, move, time, x, y } = thing;
		let species = "species" in by ? by.species : null;
		let name = (species === null ? null : lookOf(species)?.thrown?.[move]) ?? USUAL;
		let isFlying = comes || time < flies;
		return {
			y,
			draw: () => {
				castShadow(brush, x, y, 0.5);
				let at = { x, y: y - heightOf(thing) - (comes ? 0 : 2) };
				if (move === "chakram") {
					let metal = "steel" as const;
					drawMissile(brush, scene, { x, y: at.y + 4, turn: 0, weapon: "chakram", metal });
					return;
				}
				drawEffectAt(brush, name, at, { time: scene.time, turn: isFlying ? time * 9 : 0 });
			},
		};
	});
}

/** Draws over the dark the place where each one bursts, which fills up until it does. */
export function drawThrowSigns({ context, warnings }: Brush, scene: Scene): void {
	for (let { comes, flies, fuse, radius, time, to, turned } of throwsIn(scene)) {
		if (comes) continue;
		let share = Math.min(1, time / (flies + (turned ? 0 : fuse)));
		context.save();
		context.fillStyle = turned ? PAINTS.back : warningPaint(warnings, PAINTS.coming, share > 0.7);
		context.globalAlpha = 0.16 + share * 0.16;
		if (!turned) fillCircle(context, to, Math.round(radius * share));
		context.globalAlpha = share > 0.7 ? 1 : 0.75;
		drawRim(context, to, radius, scene.time * 0.8);
		context.restore();
	}
}

/** The spark of each fuse, which shows it in the dark. */
export function throwLights(scene: Pick<Scene, "game">): SpellLight[] {
	return throwsIn(scene).flatMap((thing) =>
		thing.fuse > 0
			? [{ glow: "fire" as const, x: thing.x, y: thing.y - heightOf(thing) - 8, size: 0.3 }]
			: [],
	);
}
