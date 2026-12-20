/**
 * The page's ledger of commands sent to the simulation worker, so each reply is matched to the
 * command it answers: a preview the player has since moved past is dropped, and only a
 * command the player ran is reported as done.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Command } from "~/app/services/simulation/commands";

/** What a reply from the worker answers. */
export type Settled =
	| { kind: "preview"; command: Command }
	| { kind: "command"; command: Command }
	| { kind: "stale" };

/** Hands out request ids and remembers which command each one carried. */
export class Requests {
	#nextId = 1;
	#latestPreview = 0;
	#previews = new Map<number, Command>();
	#commands = new Map<number, Command>();

	/** Registers a preview; it supersedes every earlier one, whose replies then settle as stale. */
	preview(command: Command): number {
		let id = this.#nextId++;
		this.#latestPreview = id;
		this.#previews.set(id, command);
		return id;
	}

	/** Registers a command the player ran. */
	execute(command: Command): number {
		let id = this.#nextId++;
		this.#commands.set(id, command);
		return id;
	}

	/** An id for a request whose reply carries no command result, such as a save. */
	reserve(): number {
		return this.#nextId++;
	}

	/** Matches the reply with `id` to its request, once; a second reply for it settles as stale. */
	settle(id: number): Settled {
		let preview = this.#previews.get(id);
		if (preview !== undefined) {
			this.#previews.delete(id);
			return id === this.#latestPreview ? { kind: "preview", command: preview } : { kind: "stale" };
		}
		let command = this.#commands.get(id);
		if (command === undefined) return { kind: "stale" };
		this.#commands.delete(id);
		return { kind: "command", command };
	}
}
