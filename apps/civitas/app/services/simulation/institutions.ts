/**
 * The refusal of a command for a government the player does not command. The host applies it
 * to commands from the page, so simulated governments, tests and experiments issue commands for
 * any actor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Failure } from "@sdxc/result";

import { failure } from "@sdxc/result";

import type { GovernedState } from "./control";

import { CommandRejected } from "./commands";
import { controlledGovernments } from "./control";
import { message } from "./messages";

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
