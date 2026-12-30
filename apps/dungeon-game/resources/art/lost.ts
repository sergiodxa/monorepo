/**
 * The adventurers of the Guild who may not come back, as they are found on the floor of a room: hurt, with
 * their lamp still lit beside them, or gray and still, with the lamp out.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { GuildmateId } from "~/app/services/game/guildmates/cast";
import type { CandidateId } from "~/app/services/game/guildmates/stories";

import { CANDIDATES } from "~/app/services/game/guildmates/stories";

import type { Drawing } from "./item";

import { fade } from "./loot";
import { personFrames, personPalette } from "./people";

/** How each of them is found. */
export type LostPose = "lost" | "remains";

/** A small lamp on the floor; its flame is `2`. */
const LAMP = ["..oo..", ".o33o.", ".oooo.", "o3223o", "o2112o", "o3223o", ".oooo."];

/** The colors of the lamp, lit and out. */
const FLAMES = {
	lost: { "1": "#fff8c0", "2": "#f8b030", "3": "#b06820" },
	remains: { "1": "#485058", "2": "#303840", "3": "#586068" },
} as const satisfies Record<LostPose, Record<string, string>>;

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
export function lyingFrame(who: GuildmateId, pose: LostPose): Drawing {
	let standing = { grid: personFrames(who).down[0]!, palette: personPalette(who) };
	let { grid: body, palette } = pose === "lost" ? standing : stillOf(standing);
	let width = body[0]!.length;
	let turned = Array.from({ length: width }, (_, y) =>
		body.map((row) => row[width - 1 - y]!).join(""),
	);
	let drawn = turned.filter((row) => /[^.]/.test(row));
	let top = drawn.length - LAMP.length;
	let grid = drawn.map((row, y) => `${row}.${LAMP[y - top] ?? "......"}`);
	return { grid, palette: { ...palette, ...FLAMES[pose] } };
}

/** All of them, in both ways. */
export const LOST_DRAWINGS = Object.fromEntries(
	CANDIDATES.map((who) => [
		who,
		{ lost: lyingFrame(who, "lost"), remains: lyingFrame(who, "remains") },
	]),
) as Readonly<Record<CandidateId, Readonly<Record<LostPose, Drawing>>>>;
