/**
 * Which governments the player commands, by the game's mode: every government in a sandbox
 * game, the player's own otherwise. The host applies it to commands from the page, so simulated
 * governments, tests and experiments issue commands for any actor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Failure } from "@sdxc/result";

import { failure } from "@sdxc/result";

import type { WorldState } from "./types";

/** The parts of a world that decide who governs. */
type GovernedState = Pick<WorldState, "config" | "governments" | "player">;

import { CommandRejected } from "./commands";
import { message } from "./messages";

/** The ids of the governments whose commands the player may issue, in the world's order. */
export function controlledGovernments(state: GovernedState): string[] {
	if (state.config.settings.mode === "sandbox") return Object.keys(state.governments);
	return [state.player.government];
}

/**
 * A `not-controlled` refusal when the player sends a command for a government they do not
 * command, or null when the command may go on to be planned.
 */
export function refuseUncontrolled(
	state: GovernedState,
	command: { actor: string },
): Failure<CommandRejected> | null {
	if (controlledGovernments(state).includes(command.actor)) return null;
	return failure(
		new CommandRejected(
			"not-controlled",
			message("command.not-controlled", { government: state.player.government }),
		),
	);
}
