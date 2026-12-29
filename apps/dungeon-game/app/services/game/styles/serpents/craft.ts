/**
 * What the Temple of Serpents does: heads of stone that spit venom, a coil that squeezes, and looks that turn to stone
 * whoever returns them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../../engine";
import type { Foe } from "../../types";
import type { TrapArrow } from "../../world/traps";
import type { MonsterCraft, StyleCraft } from "../craft";

import { hold, isHolding, stepHold } from "../../foes/grip";
import { mindOf } from "../../foes/mind";
import { isAwake, powerOf } from "../../foes/state";
import { blowOf, trapBlow } from "../../last-blow";
import { trapPower } from "../../world/traps";

import type { StoneHeads } from "./stone-heads";

import { landGaze, setInStone } from "./gaze";
import { COIL } from "./lamia";
import { rouseHeads, spitsBetween, STONE_HEADS } from "./stone-heads";

/** The seconds each lamia has been squeezing for since the last time it hurt. */
const SQUEEZED = new WeakMap<Foe, number>();

/** How near the next squeeze of a lamia that holds the character is, from 0 to 1, or null while she holds nobody. */
export function squeezeOf(foe: Foe): number | null {
	if (!isHolding(foe)) return null;
	return Math.min(1, (SQUEEZED.get(foe) ?? 0) / COIL.squeezes);
}

/** Hurts whoever a lamia holds each time she squeezes. */
function squeeze(game: Game, foe: Foe, seconds: number): void {
	let since = (SQUEEZED.get(foe) ?? 0) + seconds;
	SQUEEZED.set(foe, since);
	if (since < COIL.squeezes) return;
	SQUEEZED.set(foe, 0);
	game.strikeHero({
		power: powerOf(foe, { power: COIL.power }),
		direction: { x: 0, y: 0 },
		damage: "blunt",
		by: blowOf(game.room, foe),
	});
}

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
				let isCaught = isCoil && action.kind === "charge" && action.struck && game.hero.slowed > 0;
				if (isCaught && !isHolding(foe)) {
					SQUEEZED.set(foe, 0);
					hold(foe, COIL.holds);
				}
				if (!stepHold(game, foe, { rests: COIL.rests, seconds })) return false;
				squeeze(game, foe, seconds);
				return true;
			},
			/** Opens her coil with any hit, even one her scales stop. */
			take(_game, foe, hit) {
				if (isHolding(foe)) hold(foe, 0);
				return hit;
			},
		},
		gorgon: GAZER,
		basilisk: GAZER,
	},
};
