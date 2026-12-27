/**
 * A neighbor being taken to a floor, as a room draws them: in the clothes they wear in town, walking, down with
 * their hands over their ears, or on their knees.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Escorted } from "~/app/services/game/allies/state";
import type { View } from "~/resources/art/hero";

import { snap } from "~/resources/art/sprite";

import type { Brush, Scene } from "../scene";

import { FLASH } from "../allies/drawing";
import { castShadow, drawBody, stride } from "../brush";
import { isMoving } from "../creatures";
import { toned } from "../studio";

import type { EscortedPictures } from "./pictures";

import { escortedPicturesOf } from "./pictures";

import { NECK } from "./index";

/** What somebody shows of themselves, by what they are doing. */
function poseOf({ action }: Escorted): keyof EscortedPictures {
	if (action.kind === "kneel" || action.kind === "crouch") return action.kind;
	return "walk";
}

/** Draws a neighbor, who trembles while they are down. */
export function drawEscorted(brush: Brush, { artwork, time }: Scene, ally: Escorted): void {
	let { context } = brush;
	let { action, facing, mate, safe, sinceHit, walked, x, y } = ally;
	castShadow(brush, x, y);
	let isSide = facing === "left" || facing === "right";
	let front: View = facing === "up" ? "up" : "down";
	let view: View = isSide ? "side" : front;
	let pose = poseOf(ally);
	let frame = pose === "walk" && isMoving(ally, time) ? stride(walked) : 0;
	let pictures = escortedPicturesOf(mate.who);
	let picture = pictures?.[pose][view][frame] ?? artwork.people[mate.who][view][0]!;
	let tremble = action.kind === "crouch" ? snap(Math.sin(time * 40) * 0.4) : 0;
	let blinks = Number.isFinite(safe) && safe > 0 && Math.floor(time * 18) % 2 === 0;
	context.save();
	context.globalAlpha *= blinks ? 0.35 : 1;
	context.translate(snap(x) + tremble, snap(y));
	if (facing === "left") context.scale(-1, 1);
	drawBody(brush, toned(picture, sinceHit < FLASH ? "flash" : null), 0, 0, 1, NECK);
	context.restore();
}
