/**
 * The one who went before beside the character: the same figure of the last fight, with the weapon of the god
 * they share, turning on their feet as their signature move lands and giving up on their knees.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Companion } from "~/app/services/game/allies/state";
import type { Person } from "~/app/services/game/types";
import type { CreatureLook } from "~/resources/art/studio/sheet";

import { ROLL } from "~/app/services/game/companions/balance";
import { styleOf } from "~/app/services/game/foes/adventurer";
import { POSES } from "~/resources/art/creatures/creature";
import { snap } from "~/resources/art/sprite";

import type { Posture } from "../creatures";
import type { Brush, Scene } from "../scene";

import { FLASH } from "../allies/drawing";
import { castShadow } from "../brush";
import { isMoving, played, STRIDE } from "../creatures";
import { drawLookAt } from "../studio";

/** The way they face in each part of the turn of their signature move. */
const TURN = ["down", "left", "up", "right"] as const;

/** Whoever has their figure: them on a trip, or them waiting for it. */
type Figure = Pick<Person, "facing" | "walked" | "x" | "y">;

/** What the studio paints for them beside a character of a god. */
export function forerunnerLook(god: string | null, isGiant = false): CreatureLook {
	let { shield, weapon } = styleOf(god);
	return {
		isGiant,
		id: "forerunner",
		coat: "common",
		condition: { phase: 0, isBare: !shield, weapon },
	};
}

/** The pose for what they do now. */
function postureOf({ action, form, mate, sinceHit, walked }: Companion, moves: boolean): Posture {
	if (action.kind === "kneel") return played("yield", action.time);
	if (action.kind === "roll") {
		let { frames } = POSES.roll;
		let frame = Math.min(frames - 1, Math.floor((action.time / ROLL.time) * frames));
		return { pose: "roll", frame };
	}
	if (sinceHit < FLASH || action.kind === "stagger") return { pose: "stagger", frame: 0 };
	if (action.kind === "windup") {
		let length = mate.isSigning ? form.signature.windup : form.windup;
		return { pose: "signal", frame: action.time / length < 0.25 ? 0 : 1 };
	}
	if (action.kind === "strike") return played("attack", action.time);
	if (mate.isBraced) return { pose: "guard", frame: 0 };
	return moves ? walking(walked) : played("idle", action.time);
}

/** The frame of the walk after a distance. */
function walking(walked: number): Posture {
	return { pose: "walk", frame: Math.floor(walked / STRIDE) % POSES.walk.frames };
}

/** Draws them on a trip. */
export function drawForerunner(brush: Brush, { game, time }: Scene, ally: Companion): void {
	let { action, form, mate, safe, sinceHit, x, y } = ally;
	let isTurning = action.kind === "strike" && mate.isSigning;
	let part = Math.floor((action.time / form.strike) * TURN.length);
	let facing = isTurning ? TURN[Math.min(TURN.length - 1, part)]! : ally.facing;
	let blinks = safe > 0 && action.kind === "free" && Math.floor(time * 18) % 2 === 0;
	let tremble = action.kind === "windup" && mate.isSigning ? snap(Math.sin(time * 70)) : 0;
	let { context } = brush;
	castShadow(brush, x, y);
	context.save();
	context.globalAlpha *= blinks ? 0.35 : 1;
	drawLookAt(
		brush,
		forerunnerLook(game.progress.god, brush.isGiant),
		{ x: snap(x) + tremble, y: snap(y) },
		{
			...postureOf(ally, isMoving(ally, time)),
			facing,
			size: 1,
			tone: sinceHit < FLASH ? "flash" : null,
		},
	);
	context.restore();
}

/** Draws them waiting by the way down for a trip to begin. */
export function drawWaiting(
	brush: Brush,
	{ game, time }: Scene,
	{ facing, moving, walked, x, y }: Figure & Pick<Person, "moving">,
): void {
	castShadow(brush, x, y);
	drawLookAt(
		brush,
		forerunnerLook(game.progress.god, brush.isGiant),
		{ x: snap(x), y: snap(y) },
		{ ...(moving ? walking(walked) : played("idle", time)), facing, size: 1, tone: null },
	);
}
