/**
 * `stories recolor`, run through the blog's command line: it needs the story to recolor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { invoke } from "@sdxc/cli/test";
import { describe, expect, test } from "vitest";

import { cli } from "~/app/initializers/cli";

describe("stories recolor", () => {
	test("refuses to run without the story", async () => {
		let run = await invoke(cli, ["stories", "recolor"]);

		expect(run.code).toBe(2);
	});
});
