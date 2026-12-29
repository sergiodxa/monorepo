/**
 * The slime king: a slime of any variant, as large as three of them, with a crown that sank into the top of
 * it. It is drawn at a few sizes, since each blow leaves less of it, and the crown shrinks with it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SlimeSpecies } from "~/app/services/game/styles/slimes/species";

import type { StyleCreature } from "../../styles/look";
import type { Room, Variant, Within } from "../../styles/slimes/slime";
import type { Moment } from "../creature";
import type { Figure } from "../figure";

import { VARIANT_OF } from "../../styles/slimes/by-species";
import { drawSlime, PLAIN, roomOf } from "../../styles/slimes/slime";
import { ball, flat } from "../figure";

/** How many times a common slime each of its drawings is, from the largest to the smallest. */
export const SIZES = [3.2, 2.6, 2, 1.5, 1.1] as const;

/** The drawing that is closest to a size, by its place in {@link SIZES}. */
export function stepOf(size: number): number {
	let far = SIZES.map((one) => Math.abs(one - size));
	return far.indexOf(Math.min(...far));
}

/** How much taller than a slime of its size the room it is drawn in is, for the crown. */
const OVER = 26;

/** The room of the largest, where every size stands on the same feet. */
const ROOM: Room = {
	width: roomOf(SIZES[0]).width,
	height: roomOf(SIZES[0]).height + OVER,
	feet: [roomOf(SIZES[0]).feet[0], roomOf(SIZES[0]).feet[1] + OVER],
};

/** The crown, tilted and half sunk in the jelly, which goes down with it as it flattens. */
function drawCrown(figure: Figure, at: Within, { isTired, thrust }: Moment): void {
	let [x, y] = at(-0.04, 0.95);
	let tilt = isTired ? 1.6 : 0.8 + thrust * 0.6;
	figure.draw(
		flat(
			[
				[x - 5.6, y + 1.6 - tilt * 0.5],
				[x - 6.8, y - 5 - tilt],
				[x - 3.2, y - 2 - tilt * 0.4],
				[x + 0.4, y - 6.8],
				[x + 3.4, y - 1.6 + tilt * 0.4],
				[x + 7, y - 4.4 + tilt],
				[x + 5.6, y + 1.8 + tilt * 0.5],
			],
			"y",
		),
		flat(
			[
				[x - 5.8, y - 0.4 - tilt * 0.5],
				[x + 5.8, y - 0.2 + tilt * 0.5],
				[x + 5.6, y + 1.8 + tilt * 0.5],
				[x - 5.6, y + 1.6 - tilt * 0.5],
			],
			"Y",
		),
	);
	figure.mark(ball(x, y - 1.4, 1.1, 1.2, "R"));
	for (let [across, up] of [
		[-6.8, 5 + tilt],
		[0.4, 6.8],
		[7, 4.4 - tilt],
	] as const) {
		figure.mark(ball(x + across, y - up, 0.8, 0.8, "R"));
	}
}

/** The colors of the crown, over those of a variant. */
const GOLD = { y: "#ffd850", Y: "#c08020", R: "#e04858" } as const;

/** A variant with the crown on. */
function crowned(variant: Variant): Variant {
	let { common, rare, "rare-strong": both, strong } = variant.palettes;
	return {
		...variant,
		palettes: {
			common: { ...common, ...GOLD },
			strong: { ...strong, ...GOLD },
			rare: { ...rare, ...GOLD },
			"rare-strong": { ...both, ...GOLD },
		},
		inside(figure, at, moment) {
			variant.inside?.(figure, at, moment);
			drawCrown(figure, at, moment);
		},
	};
}

/** Each variant as a king, made the first time it is asked for. */
const CROWNED = new Map<SlimeSpecies, Variant>();

/** A variant as a king. */
function kingOf(id: SlimeSpecies): Variant {
	let known = CROWNED.get(id) ?? crowned(id === "slime" ? PLAIN : VARIANT_OF[id]);
	CROWNED.set(id, known);
	return known;
}

/** The slime king. */
export const SLIME_KING: StyleCreature = {
	head: 66,
	drawing: {
		...ROOM,
		shadow: 1.1 * SIZES[0],
		rest: null,
		draw: (moment) => {
			return drawSlime(moment, SIZES[moment.phase] ?? SIZES[0], kingOf(moment.variant), ROOM);
		},
		palettes: kingOf("slime").palettes,
		paletteFor: ({ variant = "slime" }, coat) => kingOf(variant).palettes[coat],
	},
};
