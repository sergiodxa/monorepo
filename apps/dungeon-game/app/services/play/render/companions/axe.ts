/**
 * The axe of a companion in each hand. A sword is the same from both sides, but an axe has one edge, which looks away
 * from the body from the front and from behind, and ahead from the side.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Facing, Hand } from "~/app/services/game/types";
import type { Picture } from "~/resources/art/sprite";

import type { Wielded } from "../arms";

/** The side of the screen the edge of an axe looks to while it is upright. */
export type Edge = "left" | "right";

/** Where the edge looks in each hand, by the side the companion faces. */
const EDGES: Readonly<Record<Facing, Readonly<Record<Hand, Edge>>>> = {
	down: { right: "left", left: "right" },
	up: { right: "right", left: "left" },
	left: { right: "left", left: "left" },
	right: { right: "right", left: "right" },
};

/** The middle of the handle, where a hand closes, by the side of the edge. */
const GRIPS = { left: [5.5, 9], right: [1.5, 9] } as const satisfies Record<Edge, Wielded["from"]>;

/** The axe as a hand holds it. */
export function axeIn(axes: Readonly<Record<Edge, Picture>>, hand: Hand, facing: Facing): Wielded {
	let edge = EDGES[facing][hand];
	return { picture: axes[edge], from: GRIPS[edge] };
}
