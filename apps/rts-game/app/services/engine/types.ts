/**
 * The plain data a match is made of. It holds only numbers, strings, lists and records, so a match can
 * be cloned, hashed or sent to another player as it is.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Extension } from "./extension";

/** A text of a pack in the languages the game speaks. */
export interface Text {
	en: string;
	es: string;
}

/** An amount of each resource, by the resource's id in the pack. */
export type Stock = Record<string, number>;

/** What an entity is doing. Its `kind` names the order of an extension, which reads the rest. */
export interface Order {
	kind: string;
	/** The entity it is about; 0 when it is about a place. */
	target: number;
	x: number;
	y: number;
	/** Where the whole group is going, so all of it shares one way there. */
	groupX?: number;
	groupY?: number;
	/** Where it was sent when it could not get there, for when a way opens. */
	wantedX?: number;
	wantedY?: number;
}

/** Anything on the map: a soldier, a building or a tree. What it can do is in its type. */
export interface Entity {
	id: number;
	type: string;
	/** The player it belongs to; 0 is nature. */
	owner: number;
	x: number;
	y: number;
	born: number;
	order: Order | null;
	/** What it does next, once its order ends. */
	queue: Order[];
	/** The state each extension keeps in it, by the extension's id. */
	parts: Record<string, object>;
}

/** Who is playing and with what. */
export interface PlayerSetup {
	faction: string;
	/** A computer player's level, or null for a person. */
	computer: "easy" | "normal" | null;
}

/** A side of the match. */
export interface PlayerState extends PlayerSetup {
	id: number;
	stock: Stock;
	technologies: string[];
	isDefeated: boolean;
}

/** An order a player gives. Its `kind` names the command of an extension, which checks the rest. */
export interface Command {
	kind: string;
	[field: string]: unknown;
}

/** Something that happened in a tick, for the screen to show. The rules never read it. */
export interface Happening {
	kind:
		| "struck"
		| "died"
		| "created"
		| "completed"
		| "researched"
		| "refused"
		| "converted"
		| "blast"
		| "over";
	player: number;
	x: number;
	y: number;
	/** The type or the technology it is about, or the reason of a refusal. */
	subject: string;
	/** What else the screen needs: the heading of the fallen, or the resource that is missing. */
	detail?: string;
}

/** The moments of a tick, in the order they run. */
export const PHASES = ["think", "act", "move", "strike", "upkeep"] as const;

/** One moment of a tick. */
export type Phase = (typeof PHASES)[number];

/** An extension whose own types do not matter to whoever holds it. */
// oxlint-disable-next-line typescript/no-explicit-any -- a list of extensions holds every config and state
export type AnyExtension = Extension<any, any, any, any>;
