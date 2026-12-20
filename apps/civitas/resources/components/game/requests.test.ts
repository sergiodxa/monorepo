/**
 * Matching worker replies to the requests they answer, so an outdated preview never reads as a
 * command the player ran.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Command } from "~/app/services/simulation/commands";

import { Requests } from "./requests";

/** A demolition at `x`, enough to tell requests apart. */
function demolish(x: number): Command {
	return { type: "demolish", actor: "g", x, y: 0 };
}

describe("Requests", () => {
	test("settles the latest preview as a preview", () => {
		let requests = new Requests();
		let id = requests.preview(demolish(1));

		expect(requests.settle(id)).toEqual({ kind: "preview", command: demolish(1) });
	});

	test("drops a superseded preview's reply instead of reporting it as a command", () => {
		let requests = new Requests();
		let old = requests.preview(demolish(1));
		requests.preview(demolish(2));

		expect(requests.settle(old)).toEqual({ kind: "stale" });
	});

	test("settles a run command as a command, once", () => {
		let requests = new Requests();
		requests.preview(demolish(1));
		let id = requests.execute(demolish(3));

		expect(requests.settle(id)).toEqual({ kind: "command", command: demolish(3) });
		expect(requests.settle(id)).toEqual({ kind: "stale" });
	});
});
