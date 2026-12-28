/**
 * How a room draws the cyclops, who holds a rock over his head before he throws it, and the rock.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { CYCLOPS_LOOK } from "~/resources/art/allies/cyclops";
import { THROWS } from "~/resources/art/creatures/cyclops";

import { drawEffectAt } from "../studio";

import type { AllyDrawing } from "./drawing";

import { asCreature } from "./creature";

/** How a room draws the cyclops. */
export const CYCLOPS_DRAWING: AllyDrawing = {
	...asCreature(CYCLOPS_LOOK.creature, ({ form }) => ({
		phase: form.shot === undefined ? 0 : THROWS,
	})),
	tall: 58,
	light: { glow: "water", size: 0.42, high: 34 },
	shot: {
		light: { glow: "water", size: 0.25 },
		draw: (brush, { time }, { turn, x, y }) => {
			drawEffectAt(brush, "cyclops/flight", { x, y: y - 4 }, { time, turn });
		},
	},
};
