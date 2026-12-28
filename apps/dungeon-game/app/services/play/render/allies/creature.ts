/**
 * How a room draws an ally that looks like one of the creatures: with the sheet of that creature, in the
 * pose of what the ally is doing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Ally } from "~/app/services/game/allies/state";
import type { Condition, CreaturePose } from "~/resources/art/creatures/creature";
import type { CreatureId } from "~/resources/art/studio/sheet";

import { POSES } from "~/resources/art/creatures/creature";
import { CREATURES } from "~/resources/art/creatures/index";

import { isMoving } from "../creatures";
import { drawLookAt } from "../studio";

import type { AllyDrawing } from "./drawing";

import { FLASH, placeOf } from "./drawing";

/** The pose of the creature now, and its frame. */
function postureOf(ally: Ally, time: number): { pose: CreaturePose; frame: number } {
	let { action, walked } = ally;
	if (action.kind === "windup") {
		return { pose: "signal", frame: action.time < ally.form.windup * 0.3 ? 0 : 1 };
	}
	if (action.kind === "strike") return { pose: "attack", frame: action.time < 0.08 ? 0 : 1 };
	if (action.kind === "stagger") return { pose: "stagger", frame: 0 };
	if (isMoving(ally, time))
		return { pose: "walk", frame: Math.floor(walked / 7) % POSES.walk.frames };
	return { pose: "idle", frame: Math.floor(time * POSES.idle.rate) % POSES.idle.frames };
}

/**
 * The shadow and the figure of an ally drawn as a creature, in white for the instant of a hit. `conditionOf` says
 * what changes how it looks now, for one that has more than one attack.
 */
export function asCreature(
	id: CreatureId,
	conditionOf: (ally: Ally) => Condition = () => ({}),
): Pick<AllyDrawing, "draw" | "shadow"> {
	return {
		shadow: CREATURES[id].shadow,
		draw: (brush, { time }, ally) => {
			let condition = conditionOf(ally);
			let look = { id, coat: "common", condition, isGiant: brush.isGiant } as const;
			drawLookAt(brush, look, placeOf(ally, time), {
				...postureOf(ally, time),
				facing: ally.facing,
				size: 1,
				tone: ally.sinceHit < FLASH ? "flash" : null,
			});
		},
	};
}
