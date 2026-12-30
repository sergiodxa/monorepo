/**
 * The movements of those who guard stairs, frame by frame: which one shows as a blow gathers, falls and ends.
 * The rules set every moment of it, so more frames never change when a blow lands.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Foe } from "~/app/services/game/types";
import type { CreatureDrawing } from "~/resources/art/creatures/creature";

import { isGuard } from "~/app/services/game/foes/bosses";
import { signalOf } from "~/app/services/game/foes/state";
import { poseFor, POSES } from "~/resources/art/creatures/creature";

import type { Posture } from "./creatures";

/** A frame, and the moment it ends at. */
type Step = readonly [until: number, pose: Posture["pose"], frame: number];

/** By share of the signal: it gathers, holds, and gives it everything as the blow is about to leave. */
const GATHERS: ReadonlyArray<Step> = [
	[0.12, "gather", 0],
	[0.25, "signal", 0],
	[0.82, "signal", 1],
	[1, "gather", 1],
];

/** By seconds since the blow began. The one that lands comes when it does for everybody else. */
const STRIKES: ReadonlyArray<Step> = [
	[0.05, "swing", 0],
	[0.1, "attack", 0],
	[0.2, "attack", 1],
	[Infinity, "swing", 1],
];

/** By seconds of the rest after a blow that struck as its signal ended: it has just landed. */
const LANDS: ReadonlyArray<Step> = [
	[0.14, "attack", 1],
	[0.3, "swing", 1],
];

/** The seconds a blow shows as it lands when another signal follows it at once. */
const LINKS = LANDS[0]![0];

/** By seconds since its weight was on the blow. */
const RECOVERS: ReadonlyArray<Step> = [
	[0.13, "recover", 0],
	[0.26, "recover", 1],
];

/** The distance it covers in each frame of a charge, in units. */
const BOUND = 20;

/** The seconds of a charge in which it lunges, before its legs carry it. */
const LUNGES = 0.1;

/** What each one was doing, and what it did right before. */
const DOINGS = new WeakMap<Foe["mind"] & object, { now: Foe["action"]; before: string | null }>();

/** What somebody did right before what they do now, or null for one nobody was watching. */
function beforeOf({ action, mind }: Foe): string | null {
	if (mind === null || mind === undefined) return null;
	let known = DOINGS.get(mind);
	if (known?.now === action) return known.before;
	let before = known?.now.kind ?? null;
	DOINGS.set(mind, { now: action, before });
	return before;
}

/** The frame of some steps at a moment, or null once they are over. */
function at(steps: ReadonlyArray<Step>, moment: number): Posture | null {
	let step = steps.find(([until]) => moment < until);
	return step === undefined ? null : { pose: step[1], frame: step[2] };
}

/** The frame of the rest after a blow, or null once it has come back from it. */
function comingBack(before: string | null, seconds: number): Posture | null {
	if (before === "windup") {
		return at(LANDS, seconds) ?? at(RECOVERS, seconds - LANDS.at(-1)![0]);
	}
	return before === "act" || before === "charge" ? at(RECOVERS, seconds) : null;
}

/** The frame of a moment of a blow, named as one who has a drawing for every one of them does. */
function momentOf(foe: Foe, drawing: CreatureDrawing): Posture | null {
	let { action } = foe;
	let before = beforeOf(foe);
	switch (action.kind) {
		case "windup":
			if (before === "windup" && action.time < LINKS) return { pose: "attack", frame: 1 };
			return at(GATHERS, signalOf(foe) ?? 0) ?? { pose: "gather", frame: 1 };
		case "act":
			return action.move === "roar" ? null : at(STRIKES, action.time);
		case "charge": {
			if (action.time < LUNGES || poseFor(drawing, "rush") !== "rush") {
				return at(STRIKES, action.time);
			}
			return { pose: "rush", frame: Math.floor(foe.walked / BOUND) % POSES.rush.frames };
		}
		case "rest":
			return action.length === Infinity ? null : comingBack(before, action.time);
		default:
			return null;
	}
}

/**
 * The frame of a blow of one who guards stairs, or null for the rest of what they do and for everybody else. One
 * without a drawing for a moment shows the nearest it has. Ask in every frame, since a rest begins as what came before.
 */
export function heavyPosture(foe: Foe, drawing: CreatureDrawing): Posture | null {
	if (!isGuard(foe.species)) return null;
	let moment = momentOf(foe, drawing);
	return moment && { ...moment, pose: poseFor(drawing, moment.pose) };
}
