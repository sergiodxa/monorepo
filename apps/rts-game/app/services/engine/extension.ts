/**
 * How a mechanic joins the engine. An extension names a capability that packs give to their units and
 * says what it does: the state it keeps, the orders it follows, the commands it takes and its rules.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Schema } from "remix/data-schema";

import type { Command, Entity, Order, Phase } from "./types";
import type { World } from "./world";

/** What an order may be about: a place, and the entity there when there is one. */
export interface Aim {
	x: number;
	y: number;
	target: Entity | null;
}

/** A blow on its way to an entity's health. */
export interface Blow {
	/** The player it comes from, and the entity while it is still there. */
	owner: number;
	source: Entity | null;
	target: Entity;
	amount: number;
}

/** Moments of the engine an extension can take part in, in the order the match lists them. */
export interface Hooks {
	/** Changes how much a blow takes before health loses it; a shield returns less. */
	soften(world: World, blow: Blow): number;
	/** Told after a blow lands. */
	struck(world: World, blow: Blow): void;
	created(world: World, entity: Entity): void;
	/** Told once a building stands. */
	completed(world: World, entity: Entity): void;
	/** Told before the entity leaves the world, whatever the cause. */
	removed(world: World, entity: Entity): void;
	/** Whether the entity can do anything; one refusal is enough to stop it. */
	works(world: World, entity: Entity): boolean;
	/** Asked each tick an entity wants to walk or to strike; it may get itself ready meanwhile. */
	ready(world: World, entity: Entity, need: "move" | "strike"): boolean;
}

/** A command, with the shape it must have to be run. */
export interface CommandRule<Input> {
	schema: Schema<unknown, Input>;
	run(world: World, player: number, input: Input): void;
}

/** Keeps the type a command's schema gives to its own `run`. */
export function command<Input>(rule: CommandRule<Input>): CommandRule<unknown> {
	return rule as CommandRule<unknown>;
}

/** Everything an extension can bring. Only the id is required. */
export interface ExtensionRules<Raw, Config, State, Shared> {
	/** The name of the capability, as packs write it in an entity. */
	id: string;
	/** The shape of the capability in a pack; an extension without one is a rule of the whole match. */
	schema?: Schema<unknown, Raw>;
	/** The units and technologies the capability names, so a pack is told when one does not exist. */
	names?(raw: Raw): ReadonlyArray<string>;
	/** The resources the capability names, checked the same way. */
	resources?(raw: Raw): ReadonlyArray<string>;
	/** The looks the capability asks for in place of the one of its entity, so all of them are there. */
	looks?(config: Config, look: string): string[];
	/** Turns seconds and tiles into ticks and units, once for each player and type. */
	compile?(raw: Raw): Config;
	/** What each entity with the capability starts with. */
	state?(config: Config): State;
	/** What the match keeps for the whole extension. */
	shared?(world: World): Shared;
	/** Advances an entity one tick under an order of this kind. */
	orders?: Record<string, (world: World, entity: Entity, order: Order) => void>;
	/** What the entity would do about something a player points at, or null when nothing. */
	intend?(world: World, entity: Entity, aim: Aim): Omit<Order, "x" | "y"> | null;
	/** What a unit would do about an entity with the capability that a player points at, or null. */
	receive?(world: World, host: Entity, unit: Entity): Omit<Order, "x" | "y"> | null;
	/** What an entity with the capability does without orders. */
	idle?(world: World, entity: Entity): void;
	commands?: Record<string, CommandRule<unknown>>;
	systems?: ReadonlyArray<{ phase: Phase; every?: number; run(world: World): void }>;
	hooks?: Partial<Hooks>;
}

/** A mechanic, and the typed way to read what it keeps in entities. */
export class Extension<Raw, Config = Raw, State extends object = object, Shared = null> {
	/** The name of its capability. */
	readonly id: string;

	constructor(readonly rules: ExtensionRules<Raw, Config, State, Shared>) {
		this.id = rules.id;
	}

	/** The capability of an entity with its owner's improvements, or undefined when it has none. */
	configOf(world: World, entity: Entity): Config | undefined {
		return world.typeOf(entity).capabilities[this.id] as Config | undefined;
	}

	/** The state it keeps in an entity, or undefined when the entity lacks the capability. */
	stateOf(entity: Entity): State | undefined {
		return entity.parts[this.id] as State | undefined;
	}

	/** What it keeps for the whole match. */
	sharedOf(world: World): Shared {
		return world.shared[this.id] as Shared;
	}
}

/** A command as it arrives, before any extension looked at it. */
export type { Command };
