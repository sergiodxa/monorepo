/**
 * The animals to ride, as the game draws them: both layers of each at every moment, and whoever sits on
 * them, who is the character of always with their own legs hidden and one over each flank.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { MountId } from "~/app/services/game/mounts/kinds";

import type { Plate } from "../bitmap";
import type { View } from "../hero";
import type { Drawing } from "../item";
import type { Grid } from "../sprite";

import { writtenOf } from "../bitmap";
import { dress, Figure, MARGIN, only } from "../creatures/figure";
import { DETAIL } from "../sprite";

import type { Moment, MountLook } from "./mount";

import { ARMADILLO } from "./armadillo";
import { BEETLE } from "./beetle";
import { BOAR } from "./boar";
import { CAPYBARA } from "./capybara";
import { FOX } from "./fox";
import { HARE } from "./hare";
import { LIZARD } from "./lizard";
import { LLAMA } from "./llama";
import { FRAME, MOMENTS } from "./mount";
import { OTTER } from "./otter";
import { PORCUPINE } from "./porcupine";
import { SKUNK } from "./skunk";

/** The drawing of each animal. */
export const MOUNT_LOOKS: Readonly<Record<MountId, MountLook>> = {
	capybara: CAPYBARA,
	hare: HARE,
	armadillo: ARMADILLO,
	lizard: LIZARD,
	otter: OTTER,
	llama: LLAMA,
	skunk: SKUNK,
	fox: FOX,
	beetle: BEETLE,
	boar: BOAR,
	porcupine: PORCUPINE,
};

/** The leg of whoever rides, from the side and from the front, in the colors of what they wear. */
export const RIDER_LEGS = {
	side: [".ovvo...", ".ovvVo..", "..ovVo..", "..okkoo.", "..oKKKo.", "...oooo."],
	front: ["ovo.", "ovVo", "okko", "oKKo", ".oo."],
} as const satisfies Readonly<Record<string, Grid>>;

/** How many rows of a figure are its legs. */
const LEGS = 3;

/** The layers of an animal. */
export type MountLayer = "behind" | "front";

/** Both layers of an animal, from a side at a moment. */
function layersOf(kind: MountId, view: View, moment: Moment): Readonly<Record<MountLayer, Figure>> {
	let behind = new Figure(FRAME.width, FRAME.height);
	let front = new Figure(FRAME.width, FRAME.height);
	MOUNT_LOOKS[kind].draw(view, moment, behind, front);
	return { behind, front };
}

/** The grid of a layer of an animal, from a side at one of {@link MOMENTS}. */
export function mountGrid(kind: MountId, layer: MountLayer, view: View, moment: number): string[] {
	return layersOf(kind, view, MOMENTS[moment]!)[layer].grid();
}

/** The columns of the frame an animal nobody rides is cut to: all of them, since a tail can reach the first. */
const WILD = { from: 0, to: 52 } as const;

/** An animal nobody rides yet, from its right side at a moment, with nothing on its back. */
export function wildDrawing(kind: MountId, moment: Partial<Moment> = {}): Plate {
	let { behind } = layersOf(kind, "side", { ...MOMENTS[0]!, ...moment, isWild: true });
	let { from, to } = WILD;
	let bitmap = dress(behind.grid(), only(MOUNT_LOOKS[kind].palette), [0, 0])
		.crop({ x: MARGIN + from, y: 0, width: to - from, height: MARGIN + FRAME.y })
		.scale(DETAIL);
	return { bitmap, detail: DETAIL };
}

/** The face of an animal for a button, as the rows that buttons are put together from. */
export function mountFace(kind: MountId): Drawing {
	return writtenOf(MOUNT_LOOKS[kind].face);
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
