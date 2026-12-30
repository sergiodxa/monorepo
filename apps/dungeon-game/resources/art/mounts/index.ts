/**
 * The animals to ride, as the game draws them: both layers of each at every moment, and whoever sits on
 * them, who is the character of always with their own legs hidden and one over each flank.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { MountId } from "~/app/services/game/mounts/kinds";

import type { View } from "../hero";
import type { Drawing } from "../item";
import type { Grid } from "../sprite";

import { Figure } from "../creatures/figure";

import type { MountLook } from "./mount";

import { CAPYBARA } from "./capybara";
import { FRAME, MOMENTS } from "./mount";

/** The drawing of each animal. */
export const MOUNT_LOOKS: Readonly<Record<MountId, MountLook>> = { capybara: CAPYBARA };

/** The leg of whoever rides, from the side and from the front, in the colors of what they wear. */
export const RIDER_LEGS = {
	side: [".ovvo...", ".ovvVo..", "..ovVo..", "..okkoo.", "..oKKKo.", "...oooo."],
	front: ["ovo.", "ovVo", "okko", "oKKo", ".oo."],
} as const satisfies Readonly<Record<string, Grid>>;

/** How many rows of a figure are its legs. */
const LEGS = 3;

/** The layers of an animal. */
export type MountLayer = "behind" | "front";

/** The grid of a layer of an animal, from a side at one of {@link MOMENTS}. */
export function mountGrid(kind: MountId, layer: MountLayer, view: View, moment: number): string[] {
	let layers = {
		behind: new Figure(FRAME.width, FRAME.height),
		front: new Figure(FRAME.width, FRAME.height),
	};
	MOUNT_LOOKS[kind].draw(view, MOMENTS[moment]!, layers.behind, layers.front);
	return layers[layer].grid();
}

/** The face of an animal, for a button. */
export function mountFace(kind: MountId): Drawing {
	let { face, palette } = MOUNT_LOOKS[kind];
	return { grid: face, palette };
}

/** Whether a key is part of a long coat, which covers the legs and stays over the saddle. */
function isCoat(key: string | undefined): boolean {
	let code = key?.codePointAt(0) ?? 0;
	return code >= 0xe100 && code < 0xe200;
}

/** A figure without its legs, as it is on a saddle. A long coat still falls over it. */
export function seated(grid: Grid): string[] {
	return grid.map((row, y) => {
		if (y < grid.length - LEGS) return row;
		return Array.from(row)
			.map((key, x) => {
				if (isCoat(key)) return key;
				let near = [row[x - 1], row[x + 1], grid[y - 1]?.[x], grid[y + 1]?.[x]];
				return key === "o" && near.some(isCoat) ? key : ".";
			})
			.join("");
	});
}
