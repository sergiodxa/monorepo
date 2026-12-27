/**
 * What an ally says of how a room draws it: its figure, its light and what it shoots.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Ally, Teammate } from "~/app/services/game/allies/state";
import type { SpellElement } from "~/app/services/game/magic/spells";
import type { ArrowLook, Vector } from "~/app/services/game/types";

import { snap } from "~/resources/art/sprite";

import type { Brush, Scene } from "../scene";

/** The light of an ally or of its shots: the branch it takes its color from, and its share of a fire's. */
interface Glow {
	glow: SpellElement;
	size: number;
}

/** How a room draws an ally. */
export interface AllyDrawing {
	/** How high its top is over its feet, in units, where the bar of its life goes. */
	tall: number;
	/** The size of its shadow, as a share of a person's. */
	shadow: number;
	/** The light of its eyes, which keeps it in sight in the dark, and how high it is when not at a person's. */
	light: Glow & { high?: number };
	/** Whether it comes down from the air as it rises, for one that flies; the others come out of the ground. */
	comesFrom?: "air" | "ground";
	/** Draws it whole by its feet; the room hides what has not risen yet. */
	draw: (brush: Brush, scene: Scene, ally: Ally) => void;
	/** What it shoots, turned to where it flies, for one that attacks from far away. */
	shot?: {
		light: Glow;
		draw: (
			brush: Brush,
			scene: Scene,
			at: Vector & { turn: number; look?: ArrowLook | undefined },
		) => void;
	};
}

/** The seconds a hit leaves an ally in white. */
export const FLASH = 0.09;

/** The hop an ally answers an order with: its seconds, and its height in units. */
const HOP = { time: 0.28, high: 5 } as const;

/** Where an ally is drawn: it trembles while it prepares a strike, and hops as it takes an order. */
export function placeOf({ action, sinceSent, x, y }: Teammate, time: number): Vector {
	let tremble = action.kind === "windup" ? snap(Math.sin(time * 70) * 0.5) : 0;
	let hop = sinceSent < HOP.time ? Math.sin((sinceSent / HOP.time) * Math.PI) * HOP.high : 0;
	return { x: snap(x) + tremble, y: snap(y - hop) };
}
