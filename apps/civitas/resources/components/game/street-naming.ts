/**
 * Naming part of a street by dragging along its blocks: the blocks the drag crosses on the
 * picked street, the roads as they will read once named, and the command that names them, so
 * the map can show the new name before the player lets go.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Command } from "~/app/services/simulation/commands";
import type { RoadSegment, Roads } from "~/app/services/simulation/road-graph";

/** A rename in progress: the street being renamed, the name it gets and the blocks picked so far. */
export interface Naming {
	street: string;
	owner: string;
	name: string;
	segments: ReadonlyArray<string>;
}

/** A rename of `segment`'s street to `name`, with no block picked yet; an empty name means its number. */
export function startNaming(segment: RoadSegment, name: string): Naming {
	return { street: segment.street, owner: segment.owner, name: name.trim(), segments: [] };
}

/**
 * `naming` with `segment` picked when it is a block of the same street with the same owner, so a
 * drag that strays onto a crossing street or someone else's road leaves those untouched.
 */
export function extendNaming(naming: Naming, segment: RoadSegment | undefined): Naming {
	if (segment === undefined || naming.segments.includes(segment.id)) return naming;
	if (segment.street !== naming.street || segment.owner !== naming.owner) return naming;
	return { ...naming, segments: [...naming.segments, segment.id] };
}

/** `roads` with the picked blocks already carrying the new name, for labels drawn mid-drag. */
export function namedRoads(roads: Roads, naming: Naming): Roads {
	let segments = { ...roads.segments };
	for (let id of naming.segments) {
		let segment = segments[id];
		if (segment === undefined) continue;
		let { name: _old, ...rest } = segment;
		segments[id] = naming.name === "" ? rest : { ...rest, name: naming.name };
	}
	return { ...roads, segments };
}

/** The command naming the picked blocks, or null when the drag picked none. */
export function namingCommand(actor: string, naming: Naming): Command | null {
	if (naming.segments.length === 0) return null;
	return { type: "name-street", actor, segments: naming.segments, name: naming.name };
}
