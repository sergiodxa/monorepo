/**
 * What can be asked of the studio: a creature in one of its looks, or an effect. Looks that draw the same
 * share a name, so nothing is painted twice.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Condition } from "../creatures/creature";

import { CREATURES } from "../creatures/index";

import type { CreatureId, CreatureLook, PaintedSheet } from "./sheet";

import { EFFECTS } from "./effects";
import { paintAnimation, paintCreature } from "./sheet";

/** Something to paint, with the name the page knows it by. */
export type Order = { name: string } & (
	| { kind: "creature"; look: CreatureLook }
	| { kind: "effect" }
);

/** What changes the look of each creature that has more than one: its phases, its shield or its weapon. */
const CHANGES: Readonly<Partial<Record<CreatureId, ReadonlyArray<keyof Condition>>>> = {
	treant: ["isBare"],
	drowned: ["isBare"],
	golem: ["isBare"],
	fallen: ["isBare"],
	minotaur: ["phase"],
	arachne: ["phase"],
	hydra: ["phase"],
	fenrir: ["phase"],
	talos: ["phase", "isBare"],
	forerunner: ["phase", "isBare", "weapon"],
};

/** Asks for a creature, keeping only the part of its condition that changes how it looks. */
export function orderOf({ coat, condition, id }: CreatureLook): Order {
	let kept = Object.fromEntries(
		(CHANGES[id] ?? [])
			.filter((key) => condition[key] !== undefined)
			.map((key) => [key, condition[key]]),
	);
	let name = [id, coat, ...Object.values(kept)].join("/");
	return { name, kind: "creature", look: { id, coat, condition: kept } };
}

/** Paints what was asked for, on any thread. */
export function paintOrder(order: Order): PaintedSheet {
	if (order.kind === "effect") return paintAnimation(EFFECTS.get(order.name)!);
	return paintCreature(CREATURES[order.look.id], order.look);
}
