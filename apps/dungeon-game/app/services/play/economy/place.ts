/**
 * The place with a screen of the economy the character is visiting. The screen opens while there is one,
 * and leaving it ends the visit, which lets the game go on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "~/app/services/game/engine";
import type { VisitId } from "~/app/services/game/homes";

/** The engine with the place being visited, while the rules have one. */
type Host = Game & { visiting?: VisitId | null; closeVisit?: () => void };

/** The place the character is visiting, or null. */
export function visitOf(engine: Game): VisitId | null {
	return (engine as Host).visiting ?? null;
}

/** Leaves the place, and lets the game go on. */
export function endVisit(engine: Game): void {
	(engine as Host).closeVisit?.();
}
