/**
 * What lightning does: sparks that fly, a line that jumps from foe to foe, and a storm over the room.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Foe, Vector } from "../../../types";
import type { Release } from "../../craft";
import type { Crafts } from "../crafts";

import { directionTo } from "../../../combat";
import { isSpellClear } from "../../../floor";
import { isBeaten, isUnseen } from "../../../foes/state";
import { nearestTo, pointAhead } from "../../aim";
import { LEFTOVER } from "../../balance";
import { calling, throwBolts } from "../../craft";

import { CHAIN, CHARGE_LEFT, STORM } from "./balance";

/** Sends lightning to the foe aimed at and on to the nearest ones it has not reached, weaker each time. */
function jumpBetween(release: Release, restore: (mana: number) => void): void {
	let { cast, field, target, world } = release;
	let { spell } = cast;
	let from: Vector = { x: world.hero.x, y: world.hero.y };
	let foe: Foe | null = target.foe;
	if (foe === null) {
		let to = pointAhead(world.room, from, target.direction, CHAIN.jump);
		world.emit({ kind: "bolt", spell, ...from, to });
		return;
	}
	let struck = new Set<Foe>();
	let first = foe;
	let most = cast.effects.has("reach") ? CHAIN.more : CHAIN.foes;
	for (let power = cast.power; foe !== null && struck.size < most; power *= CHAIN.kept) {
		struck.add(foe);
		let to: Vector = { x: foe.x, y: foe.y };
		world.emit({ kind: "bolt", spell, ...from, to });
		field.strike(world, cast, foe, { power, direction: directionTo(from, to) });
		if (cast.effects.has("mana")) restore(CHAIN.restores);
		let next = nearestTo(to, world.room.foes).find(
			(other) =>
				!struck.has(other) &&
				Math.hypot(other.x - to.x, other.y - to.y) <= CHAIN.jump &&
				isSpellClear(world.room, to, other),
		);
		from = to;
		foe = next ?? null;
	}
	if (world.returns === 0 || struck.size < 2 || isBeaten(first)) return;
	let back: Vector = { x: first.x, y: first.y };
	world.emit({ kind: "bolt", spell, ...from, to: back });
	field.strike(world, cast, first, {
		power: cast.power * world.returns,
		direction: directionTo(from, back),
	});
}

/** What the branch of lightning does. */
export const LIGHTNING: Crafts<"lightning"> = {
	spells: {
		spark: { release: (release) => throwBolts(release) },
		"chain-lightning": { shapes: () => ({ reach: CHAIN.jump }), release: jumpBetween },
		storm: {
			shapes: ({ room }) => ({ foes: room.foes.filter((one) => !isUnseen(one)), reach: 0 }),
			release: ({ cast, field }) => {
				field.storms.push({ cast, time: 0, next: STORM.every / 2, turns: new Map() });
			},
		},
		"thunder-elemental": calling("thunder-elemental"),
	},
	zones: { charge: {} },
	falls: { bolt: { leaves: { kind: "charge", ...LEFTOVER, ...CHARGE_LEFT } } },
};
