/**
 * What the Wild Garden does: briars that rise between their stumps, a mandrake whose scream brings everybody, and
 * plants that nothing moves from where they grew.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../../engine";
import type { Foe } from "../../types";
import type { StyleCraft } from "../craft";

import { mindOf } from "../../foes/mind";
import { strikeWithDetail } from "../detail";

import type { Briar, Briars } from "./briars";

import { briarAt, BRIARS, isOnBriar } from "./briars";
import { SCREAM } from "./mandrake";

/** Whom each line has already caught, for as long as it stays up. */
const CAUGHT = new WeakMap<Briar, { rise: number; caught: Set<object> }>();

/** The mandrakes that are swelling. */
const SWELLING = new WeakSet<Foe>();

/** Brings out whoever was hiding in the room and rouses everybody but the one who screamed. */
function wake(game: Game, screamer: Foe): void {
	game.alert();
	for (let foe of game.room.foes) {
		if (foe === screamer) continue;
		let mind = mindOf(foe);
		if (foe.action.kind === "idle" && mind.hidden) {
			mind.hidden = false;
			foe.action = { kind: "hunt", time: 0 };
			game.emit("emerged", foe);
		}
		if (!mind.hidden) mind.roused = Math.max(mind.roused, SCREAM.rouses);
	}
}

/** What the style does. */
export const GARDEN_CRAFT: StyleCraft<Briars> = {
	/** Raises the lines, each of which catches whoever is on it once in each rise. */
	step(game, { laid, to }) {
		for (let line of laid.lines) {
			let state = briarAt(line, to);
			if (state.kind !== "up") continue;
			let known = CAUGHT.get(line);
			if (known?.rise !== state.rise) known = { rise: state.rise, caught: new Set() };
			CAUGHT.set(line, known);
			let { caught } = known;
			let reached = strikeWithDetail(
				game,
				{
					damage: "pierce",
					direction: { x: 0, y: 0 },
					power: BRIARS.power,
					effects: { slow: BRIARS.slows },
				},
				(one) => !caught.has(one) && isOnBriar(line, one),
			);
			for (let one of reached) caught.add(one);
		}
	},
	monsters: {
		"snap-plant": {
			/** Holds it to its roots, however hard it is hit. */
			step(_game, foe) {
				if (foe.action.kind === "stagger") foe.action.push = { x: 0, y: 0 };
				return false;
			},
		},
		mandrake: {
			/** Wakes the room at the end of a scream that nobody cut short. */
			step(game, foe) {
				let isSwelling = foe.action.kind === "windup";
				let hasScreamed = SWELLING.has(foe) && !isSwelling && foe.action.kind !== "stagger";
				if (isSwelling) SWELLING.add(foe);
				else SWELLING.delete(foe);
				if (hasScreamed) wake(game, foe);
				return false;
			},
		},
	},
};
