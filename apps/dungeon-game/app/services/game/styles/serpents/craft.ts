/**
 * What the Temple of Serpents does: heads of stone that spit venom, a coil that squeezes, and looks that turn to stone
 * whoever returns them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { TrapArrow } from "../../world/traps";
import type { MonsterCraft, StyleCraft } from "../craft";

import { openCoil, stepCoil } from "../../foes/coil";
import { mindOf } from "../../foes/mind";
import { isAwake } from "../../foes/state";
import { trapBlow } from "../../last-blow";
import { trapPower } from "../../world/traps";

import type { StoneHeads } from "./stone-heads";

import { landGaze, setInStone } from "./gaze";
import { COIL } from "./lamia";
import { rouseHeads, spitsBetween, STONE_HEADS } from "./stone-heads";

/** What whoever turns to stone with a look does. */
const GAZER: MonsterCraft = {
	step: setInStone,
	land: landGaze,
};

/** What the style does. */
export const SERPENTS_CRAFT: StyleCraft<StoneHeads> = {
	/** Has the heads spit along their rows while a fight goes on. */
	step(game, { from, laid, to }) {
		rouseHeads(laid, from, game.room.foes.some(isAwake));
		for (let { head } of spitsBetween(laid, from, to)) {
			let drop: TrapArrow = {
				x: head.x + head.towards * 2,
				y: head.y - 4,
				velocity: { x: head.towards * STONE_HEADS.speed, y: 0 },
				power: trapPower(game.floor, STONE_HEADS.power),
				returned: false,
				trap: true,
				look: "venom",
				effects: { poison: STONE_HEADS.poison },
				by: trapBlow("serpents"),
			};
			game.arrows.push(drop);
		}
	},
	monsters: {
		lamia: {
			/** Closes her coil around whoever she has just caught, and squeezes until they are out of it. */
			step(game, foe, seconds) {
				let { action } = foe;
				let isCoil =
					(action.kind === "windup" || action.kind === "charge") && action.move === COIL.move;
				mindOf(foe).phase = isCoil ? 1 : 0;
				return stepCoil(game, foe, COIL, seconds);
			},
			/** Opens her coil with any hit, even one her scales stop. */
			take(_game, foe, hit) {
				openCoil(foe);
				return hit;
			},
		},
		gorgon: GAZER,
		basilisk: GAZER,
	},
};
