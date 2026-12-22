/**
 * Which governments the player commands, by the game's mode: every government in a sandbox
 * game, the player's own otherwise. Everything else is a simulated government that decides by
 * its rules, so this module stays free of the command layer that consults it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { WorldState } from "./types";

/** The parts of a world that decide who governs. */
export type GovernedState = Pick<WorldState, "config" | "governments" | "player">;

/** The ids of the governments whose commands the player may issue, in the world's order. */
export function controlledGovernments(state: GovernedState): string[] {
	if (state.config.settings.mode === "sandbox") return Object.keys(state.governments);
	return [state.player.government];
}
