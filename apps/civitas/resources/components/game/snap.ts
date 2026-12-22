/**
 * Placing a building where its preview snapped it: the worker moves a building that needs the
 * water's edge onto the nearest spot that has it, and the click that follows places it there,
 * so the building lands where the ghost showed it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Command } from "~/app/services/simulation/commands";
import type { Point } from "~/app/services/simulation/geometry";

/** The pointer's placement, as previewed, and the spot the worker moved it to. */
export interface Snap {
	from: string;
	at: Point;
}

/**
 * A placement moved to where its last preview snapped it, when that preview was for this very
 * command; any other command as it is.
 */
export function snapped(command: Command | null, snap: Snap | null): Command | null {
	if (command?.type !== "place-building" || snap?.from !== JSON.stringify(command)) return command;
	return { ...command, ...snap.at };
}
