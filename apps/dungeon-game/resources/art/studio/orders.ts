/**
 * What can be asked of the studio: a creature in one of its looks, or an effect. Looks that draw the same
 * share a name, so nothing is painted twice.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Condition } from "../creatures/creature";
import type { QueenPart } from "../tiamat/queen/pieces";

import { CREATURES } from "../creatures/index";
import { STYLE_CHANGES } from "../styles/creatures";
import { paintQueen } from "../tiamat/queen/pieces";

import type { CreatureId, CreatureLook, PaintedSheet } from "./sheet";

import { EFFECTS } from "./effects";
import { paintAnimation, paintCreature } from "./sheet";

/** Something to paint, with the name the page knows it by. */
export type Order = { name: string } & (
	| { kind: "creature"; look: CreatureLook }
	| { kind: "effect" }
	| { kind: "queen"; part: QueenPart }
);

/** What changes the look of each creature that has more than one: its phases, its shield or its weapon. */
const CHANGES: Readonly<Partial<Record<CreatureId, ReadonlyArray<keyof Condition>>>> = {
	treant: ["isBare"],
	drowned: ["isBare"],
	golem: ["isBare"],
	fallen: ["isBare"],
	risen: ["phase", "isBare", "weapon"],
	guardian: ["phase"],
	"slime-king": ["phase", "variant"],
	"triton-king": ["isBare"],
	"lizardman-king": ["isBare"],
	cyclops: ["phase"],
	valkyrie: ["phase"],
	minotaur: ["phase"],
	arachne: ["phase"],
	hydra: ["phase"],
	fenrir: ["phase"],
	fafnir: ["phase"],
	typhon: ["phase"],
	leviathan: ["phase"],
	lindorm: ["phase"],
	nidhogg: ["phase"],
	ladon: ["phase"],
	talos: ["phase", "isBare"],
	forerunner: ["phase", "isBare", "weapon"],
};

/** What changes the look of a creature, whether it is a monster of a style or not. */
function changesOf(id: CreatureId): ReadonlyArray<keyof Condition> {
	let styled: Readonly<Partial<Record<CreatureId, ReadonlyArray<keyof Condition>>>> = STYLE_CHANGES;
	return CHANGES[id] ?? styled[id] ?? [];
}

/** What the names of every sheet of a creature begin with, whose frames all share one size. */
export function familyOf({ id, isGiant = false }: Pick<CreatureLook, "id" | "isGiant">): string {
	return isGiant ? `${id}-giant` : id;
}

/** Asks for a creature, keeping only the part of its condition that changes how it looks. */
export function orderOf({ coat, condition, id, isGiant = false }: CreatureLook): Order {
	let kept = Object.fromEntries(
		changesOf(id)
			.filter((key) => condition[key] !== undefined)
			.map((key) => [key, condition[key]]),
	);
	let name = [familyOf({ id, isGiant }), coat, ...Object.values(kept)].join("/");
	return { name, kind: "creature", look: { id, coat, condition: kept, isGiant } };
}

/** Asks for a part of Tiamat. */
export function queenOrder(part: QueenPart): Order {
	return { name: `tiamat-queen/${part}`, kind: "queen", part };
}

/** Paints what was asked for, on any thread. */
export function paintOrder(order: Order): PaintedSheet {
	if (order.kind === "effect") return paintAnimation(EFFECTS.get(order.name)!);
	if (order.kind === "queen") return paintQueen(order.part);
	return paintCreature(CREATURES[order.look.id], order.look);
}
