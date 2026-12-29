/**
 * What a style of floors declares: the groups that wait in it and the detail it lays in its rooms. The
 * generator reads it, so everything here comes from a room and a stream of chance.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import type { Room, Vector } from "../types";
import type { Conditions } from "../world/conditions";
import type { NewStyleId, Party, RoomKind, RoomWorld } from "../world/types";

import type { DragonColor } from "./dragons/colors";

/** What a style knows of a room when it lays its detail. */
export interface Laying {
	/** The number of the room, and the one that has the stairs down. */
	id: number;
	end: number;
	kind: RoomKind;
	floor: number;
	/** Every room of the floor, for a detail that leads from one to another. */
	rooms: ReadonlyArray<Pick<Room, "depth" | "doors" | "id" | "tiles">>;
	tiles: ReadonlyArray<string>;
	ground: RoomWorld["ground"];
	/**
	 * The tiles a detail may take, as `.`: free floor away from the doors, the stairs, the chests and
	 * everything else that is used there. Any other tile is `x`.
	 */
	free: ReadonlyArray<string>;
	/** The color of the dragons of the floor, in a lair of them. */
	dragons?: DragonColor;
}

/** What a place of a style changes for whoever stands on it, each number multiplying the usual one. */
export type Change = Partial<Pick<Conditions, "cost" | "noise" | "recovery" | "slide" | "speed">>;

/** A style, with its detail in the shape its own file gives it. */
export interface Style<Laid extends object = object> {
	id: NewStyleId;
	/**
	 * Its groups, by the floor of its three they are first met on, from the first to the last. Every monster of
	 * the style comes alone or with its own kind before it comes with others. Empty until the style is made.
	 */
	parties: ReadonlyArray<Party>;
	/** The numbers of its detail, by the names the wiki asks for them with: `{{styles.mine.every}}`. */
	numbers?: Readonly<Record<string, unknown>>;
	/** Lays the detail in a room, or null where there is no place for it. Rooms at peace and the boss's never ask. */
	lay?(room: Laying, random: SeededRandom): Laid | null;
	/** What a point of a room with the detail changes for whoever stands on it. */
	changes?(laid: Laid, at: Vector, spent: ReadonlyArray<number>): Change | null;
}

/** Declares a style, keeping the shape of its detail for its own step and its own drawing. */
export function defineStyle<Laid extends object>(style: Style<Laid>): Style<Laid> {
	return style;
}

/** The detail a style laid in a room, in its own shape, or null in any other room. */
export function laidIn<Laid extends object>(
	{ world }: { world?: Pick<RoomWorld, "detail"> },
	{ id }: Style<Laid>,
): Laid | null {
	let detail = world?.detail ?? null;
	return detail?.style === id ? (detail.laid as Laid) : null;
}
