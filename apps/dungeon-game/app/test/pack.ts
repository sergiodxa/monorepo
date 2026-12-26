/**
 * Helpers for the tests of the animals: one that is already in a fight, and foes that stand still and take
 * any number of hits, so a test sees what an animal does and nothing else.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AllyKind } from "../services/game/allies/kinds/index";
import type { Ally } from "../services/game/allies/state";
import type { Game } from "../services/game/engine";
import type { Vector } from "../services/game/types";

import { createAlly } from "../services/game/allies/state";

/** Puts a risen ally in a fight. */
export function joinAlly(game: Game, kind: AllyKind, at: Vector, level = 1): Ally {
	let ally = createAlly(kind, at, { level });
	ally.action = { kind: "free", time: 0 };
	game.allies.push(ally);
	return ally;
}

/** Leaves every foe open and harmless where it is, with life for any number of hits. */
export function keepStill(game: Game): void {
	for (let foe of game.room.foes) {
		foe.life = 1000;
		foe.armor.condition = 0;
		foe.action = { kind: "stagger", time: 0, length: 600, push: { x: 0, y: 0 } };
	}
}
