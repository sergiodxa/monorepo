/**
 * What can be asked of the studio: a creature in one of its looks, or an effect. Looks that draw the same
 * share a name, so nothing is painted twice.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Sprite } from "@sdxc/pixel-art";

import type { Condition } from "../creatures/creature";
import type { QueenPart } from "../tiamat/queen/pieces";

import { CREATURES } from "../creatures/index";
import { STYLE_CHANGES } from "../styles/creatures";
import { paintQueen } from "../tiamat/queen/pieces";

import type { CreatureId, CreatureLook, PaintedSheet } from "./sheet";

import { EFFECTS } from "./effects";
import { paintAnimation, paintSprite, spriteOf } from "./sheet";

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

/** How many sprites stay, which covers the coats of a species that are asked for one after another. */
const KEPT = 8;

/** The sprites drawn last, the oldest one first. */
const DRAWN = new Map<string, Sprite>();

/** The sprite of a creature in a condition, drawn the first time any of its coats needs it. */
function drawnSprite({ condition, id, isGiant }: CreatureLook): Sprite {
	let name = orderOf({ id, condition, isGiant, coat: "common" }).name;
	let sprite = DRAWN.get(name) ?? spriteOf(CREATURES[id], { condition, isGiant });
	DRAWN.delete(name);
	DRAWN.set(name, sprite);
	let [oldest] = DRAWN.keys();
	if (DRAWN.size > KEPT && oldest !== undefined) DRAWN.delete(oldest);
	return sprite;
}

/** Paints what was asked for, on any thread. */
export function paintOrder(order: Order): PaintedSheet {
	if (order.kind === "effect") return paintAnimation(EFFECTS.get(order.name)!);
	if (order.kind === "queen") return paintQueen(order.part);
	return paintSprite(drawnSprite(order.look), order.look.coat);
}
