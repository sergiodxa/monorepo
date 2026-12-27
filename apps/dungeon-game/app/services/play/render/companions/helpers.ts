/**
 * Whoever a caller calls: a raven that waits at their side, a sheepdog, or what is left of one, which goes for
 * a foe and comes back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Companion } from "~/app/services/game/allies/state";
import type { HelperAt } from "~/app/services/game/companions/mate";
import type { CreaturePose } from "~/resources/art/creatures/creature";
import type { View } from "~/resources/art/hero";
import type { HoundPose } from "~/resources/art/hounds";

import { SIGNATURE } from "~/app/services/game/companions/balance";
import { POSES } from "~/resources/art/creatures/creature";
import { snap } from "~/resources/art/sprite";

import type { Brush, Scene } from "../scene";

import { castShadow, drawBody } from "../brush";
import { isMoving } from "../creatures";
import { drawLookAt } from "../studio";

import { houndOf } from "./pictures";

/** The raven beside a person: its share of the size of a wild one, and how high it waits and dives, in units. */
const RAVEN = { size: 0.6, high: 14, low: 4 } as const;

/** The units a dog covers with each step, and how much it crouches before it goes, in units. */
const DOG = { stride: 9, crouches: 1 } as const;

/** What a helper does. */
interface Doing {
	isSent: boolean;
	isMoving: boolean;
	/** How far through the signal of its attack it is, from 0 to 1, or null without one. */
	signal: number | null;
}

/** What the helper of somebody is doing now. */
function doingOf({ game, time }: Scene, ally: Companion, helper: HelperAt): Doing {
	let { action, form, mate } = ally;
	let length = mate.isSigning ? SIGNATURE.windup.caller : form.windup;
	return {
		isSent: game.darts.some(({ owner }) => owner === ally),
		isMoving: isMoving(helper, time),
		signal: action.kind === "windup" ? Math.min(1, action.time / length) : null,
	};
}

/** Draws the raven, which flaps its wings where it waits and dives with them back. */
function drawRaven(brush: Brush, time: number, helper: HelperAt, doing: Doing): void {
	let pose: CreaturePose = doing.isMoving ? "walk" : "idle";
	let { frames, rate } = POSES[pose];
	let frame = Math.floor(time * rate) % frames;
	if (doing.signal !== null) [pose, frame] = ["signal", doing.signal < 0.3 ? 0 : 1];
	if (doing.isSent) [pose, frame] = ["attack", 1];
	let y = snap(helper.y - (doing.isSent ? RAVEN.low : RAVEN.high));
	let look = { id: "raven", coat: "common", condition: {}, isGiant: brush.isGiant } as const;
	let { facing } = helper;
	drawLookAt(
		brush,
		look,
		{ x: snap(helper.x), y },
		{ pose, frame, facing, size: RAVEN.size, tone: null },
	);
}

/** The pose of a dog. */
function poseOf({ walked }: HelperAt, { isMoving: isWalking, isSent }: Doing): HoundPose {
	if (isSent) return "leap";
	if (!isWalking) return "stand";
	return Math.floor(walked / DOG.stride) % 2 === 0 ? "step" : "stride";
}

/** Draws a dog by its feet, which trembles before it goes. */
function drawHound(brush: Brush, time: number, helper: HelperAt, doing: Doing): void {
	let { facing, kind, x, y } = helper;
	let pictures = kind === "raven" ? null : houndOf(kind);
	if (pictures === null) return;
	let { context } = brush;
	let isSide = facing === "left" || facing === "right";
	let front: View = facing === "up" ? "up" : "down";
	let tremble = doing.signal === null ? 0 : snap(Math.sin(time * 70) * 0.5);
	context.save();
	context.translate(snap(x) + tremble, snap(y) + (doing.signal === null ? 0 : DOG.crouches));
	if (facing === "left") context.scale(-1, 1);
	drawBody(brush, pictures[isSide ? "side" : front][poseOf(helper, doing)], 0, 0, 1);
	context.restore();
}

/** Draws the helper of a caller. */
export function drawHelper(brush: Brush, scene: Scene, ally: Companion, helper: HelperAt): void {
	let doing = doingOf(scene, ally, helper);
	castShadow(brush, helper.x, helper.y, 0.7);
	let draw = helper.kind === "raven" ? drawRaven : drawHound;
	draw(brush, scene.time, helper, doing);
}
