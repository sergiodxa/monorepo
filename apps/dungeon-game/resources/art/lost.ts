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
import type { Drawing } from "./item";

import { bitmapOf } from "./bitmap";
import { fade } from "./loot";
import { LAMP } from "./lost/lamp";
import { personFrames, personPalette } from "./people";

/** How each of them is found. */
export type LostPose = "lost" | "remains";

/** How far the ones who did not come back are on the way to the gray of the floor. */
const FADED = 0.6;

/** Somebody who did not come back: the same drawing in gray, with the eyes shut for good. */
export function stillOf({ grid, palette }: Drawing): Drawing {
	let colors = Object.entries(palette).map(([key, color]) => [key, fade(color, FADED)]);
	return {
		grid: grid.map((row) => row.replaceAll(/[we]/g, "S")),
		palette: Object.fromEntries(colors),
	};
}

/** Draws one of them lying on their back with their lamp at their feet, the eyes shut for good or open. */
export function lyingFrame(who: GuildmateId, pose: LostPose): Plate {
	let standing = { grid: personFrames(who).down[0]!, palette: personPalette(who) };
	let { grid: body, palette } = pose === "lost" ? standing : stillOf(standing);
	let width = body[0]!.length;
	let turned = Array.from({ length: width }, (_, y) =>
		body.map((row) => row[width - 1 - y]!).join(""),
	);
	let drawn = turned.filter((row) => /[^.]/.test(row));
	let figure = bitmapOf({ grid: drawn, palette });
	let lamp = pose === "lost" ? LAMP : LAMP.recolor(pose);
	let size = { width: figure.width + 1 + lamp.width, height: figure.height };
	let colors = { ...figure.colors, ...lamp.colors };
	let bitmap = new Bitmap<string, "default">({ ...size, palettes: { default: colors } })
		.stamp(figure, figure.anchor.x, figure.anchor.y)
		.stamp(lamp, figure.width + 1 + lamp.anchor.x, figure.height - lamp.height + lamp.anchor.y);
	return { bitmap };
}

/** All of them, in both ways. */
export const LOST_DRAWINGS = Object.fromEntries(
	CANDIDATES.map((who) => [
		who,
		{ lost: lyingFrame(who, "lost"), remains: lyingFrame(who, "remains") },
	]),
) as Readonly<Record<CandidateId, Readonly<Record<LostPose, Plate>>>>;
