/**
 * The adventurers of the Guild who may not come back, as they are found on the floor of a room: hurt, with
 * their lamp still lit beside them, or gray and still, with the lamp out.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { GuildmateId } from "~/app/services/game/guildmates/cast";
import type { CandidateId } from "~/app/services/game/guildmates/stories";

import { CANDIDATES } from "~/app/services/game/guildmates/stories";

import type { Plate } from "./bitmap";

import { fade } from "./loot";
import { LAMP } from "./lost/lamp";
import { personFrames } from "./people";

/** How each of them is found. */
export type LostPose = "lost" | "remains";

/** How far the ones who did not come back are on the way to the gray of the floor. */
const FADED = 0.6;

/** Somebody who did not come back: the same drawing in gray, with the eyes shut for good. */
export function stillOf(drawing: Bitmap): Bitmap {
	let faded = Object.entries(drawing.colors).map(([name, color]) => [name, fade(color, FADED)]);
	return drawing
		.recolor(Object.fromEntries(faded))
		.paint((_x, _y, color) => (color === "w" || color === "e" ? "S" : undefined));
}

/** The rows of a drawing with something in them, one after the other. */
function drawnRows(drawing: Bitmap): number[] {
	return Array.from({ length: drawing.height }, (_, y) => y).filter((y) =>
		Array.from({ length: drawing.width }, (_, x) => drawing.get(x, y)).some(
			(color) => color !== null,
		),
	);
}

/** Draws one of them lying on their back with their lamp at their feet, the eyes shut for good or open. */
export function lyingFrame(who: GuildmateId, pose: LostPose): Plate {
	let standing = personFrames(who).down[0]!;
	let body = (pose === "lost" ? standing : stillOf(standing)).rotate(270);
	let rows = drawnRows(body);
	let lamp = LAMP.recolor(pose);
	let bitmap = new Bitmap({
		width: body.width + 1 + lamp.width,
		height: rows.length,
		palettes: { default: { ...lamp.colors, ...body.colors } },
	}) as unknown as Bitmap;
	for (let [y, row] of rows.entries()) {
		let line = body.crop({ x: 0, y: row, width: body.width, height: 1 });
		bitmap.stamp(line, line.anchor.x, y + line.anchor.y);
	}
	return { bitmap: bitmap.stamp(lamp, body.width + 1, rows.length - lamp.height) };
}

/** All of them, in both ways. */
export const LOST_DRAWINGS = Object.fromEntries(
	CANDIDATES.map((who) => [
		who,
		{ lost: lyingFrame(who, "lost"), remains: lyingFrame(who, "remains") },
	]),
) as Readonly<Record<CandidateId, Readonly<Record<LostPose, Plate>>>>;
