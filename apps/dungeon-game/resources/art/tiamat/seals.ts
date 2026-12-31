/**
 * The five seals of Tiamat: the face of each of her heads inside a ring of gold, in stone while it sleeps and in its own
 * colors once its dragon has fallen. They are on her door and over the nest of each head.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { OUTLINE, TONES } from "./colors";
import { BLACK } from "./seals/black";
import { BLUE } from "./seals/blue";
import { FAR_HORN, STONE } from "./seals/colors";
import { GREEN } from "./seals/green";
import { RED } from "./seals/red";
import { WHITE } from "./seals/white";

/** The face of each head, from the left. */
const FACES = [RED, BLUE, WHITE, BLACK, GREEN] as const;

/** The same faces asleep. */
const STILL = FACES.map((face) => face.recolor("still"));

/** How far the ring of a seal is from its middle: where its back ends, where its gold does, and its outline. */
export const RING = { back: 8.4, gold: 10.6, edge: 11.6 } as const;

/** The gold of the lair from its light to its shadow, shining and at rest. */
const GOLD = {
	lit: ["#e8c878", "#b08040", "#6c4830"],
	still: ["#8c7450", "#64503c", "#403230"],
} as const;

/** The gold of the lair at a share of its shadow: 0 for its light, 1 for its body and 2 for its dark side. */
export function goldOf(shade: 0 | 1 | 2, isLit: boolean): string {
	return GOLD[isLit ? "lit" : "still"][shade];
}

/** The shade of something round by how far toward the lower right a pixel of it is. */
export function shadeAt(slope: number, [light, dark]: readonly [number, number]): 0 | 1 | 2 {
	if (slope < light) return 0;
	return slope > dark ? 2 : 1;
}

/** The color of a pixel of half a face, or null where the back of the seal shows. */
function faceAt(head: number, column: number, row: number, isLit: boolean): string | null {
	let face = (isLit ? FACES : STILL)[head]!;
	let part = face.get(face.width - 1 - Math.abs(column), row);
	if (part === null) return null;
	let isDark = column > 2;
	if (isDark && part === "horn" && !isLit) return FAR_HORN;
	return face.colors[isDark && part === "body" ? "shadow" : part];
}

/** The color of a seal some pixels away from its middle, or null past its edge. */
export function sealAt(head: number, across: number, down: number, isLit: boolean): string | null {
	let color = faceAt(head, Math.round(across), Math.round(down) + 8, isLit);
	if (color !== null) return color;
	let far = Math.hypot(across, down);
	if (far >= RING.edge) return null;
	if (far > RING.gold) return OUTLINE;
	if (far > RING.back) return goldOf(shadeAt(across + down, [-4, 6]), isLit);
	return isLit ? TONES[head]![2] : STONE.eye;
}
