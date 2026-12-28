/**
 * How a room draws the being of energy, the light it closes its hands on before a shot, and what it shoots.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Vector } from "~/app/services/game/types";

import { ENERGY_SPIRIT } from "~/app/services/game/allies/kinds/energy-spirit";
import { ENERGY_SPIRIT_LOOK } from "~/resources/art/allies/energy-spirit";

import { drawEffectAt } from "../studio";

import type { AllyDrawing } from "./drawing";

import { asCreature } from "./creature";
import { placeOf } from "./drawing";

const CREATURE = asCreature(ENERGY_SPIRIT_LOOK.creature);

/** Where its hands meet from its feet, by the side it looks at; behind it from its back. */
const HANDS: Readonly<Record<"down" | "left" | "right", Vector>> = {
	down: { x: 0, y: -15 },
	left: { x: -10, y: -18 },
	right: { x: 10, y: -18 },
};

/** The seconds the light takes to gather in its drawing. */
const GATHERS = 0.26;

/** How a room draws the being of energy. */
export const ENERGY_SPIRIT_DRAWING: AllyDrawing = {
	shadow: CREATURE.shadow,
	tall: 44,
	light: { glow: "energy", size: 0.8, high: 18 },
	draw: (brush, scene, ally) => {
		CREATURE.draw(brush, scene, ally);
		let { action, facing } = ally;
		if (action.kind !== "windup" || facing === "up") return;
		let { x, y } = placeOf(ally, scene.time);
		let from = HANDS[facing];
		let play = { time: action.time * (GATHERS / ENERGY_SPIRIT.windup) };
		drawEffectAt(brush, "energy-spirit/gathers", { x: x + from.x, y: y + from.y }, play);
	},
	shot: {
		light: { glow: "energy", size: 0.4 },
		draw: (brush, { time }, { turn, x, y }) => {
			drawEffectAt(brush, "energy-spirit/flight", { x, y: y - 4 }, { time, turn });
		},
	},
};
