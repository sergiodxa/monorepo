/**
 * The game's wiki has nothing wrong the checker can find, run as `sdxc run wiki check` runs it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { invoke } from "@sdxc/cli/test";
import { expect, test } from "vitest";

import { cli } from "~/app/initializers/cli";

test("finds no problem in the wiki", async () => {
	let run = await invoke(cli, ["wiki", "check"]);

	expect(run.stdout).toBe("The wiki has no problems.\n");
	expect(run.code).toBe(0);
});
