/**
 * `stories publish`, run through the blog's command line: it needs the story and the last
 * chapter to publish.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { invoke } from "@sdxc/cli/test";
import { describe, expect, test } from "vitest";

import { cli } from "~/app/initializers/cli";

describe("stories publish", () => {
	test("refuses to run without the chapter to publish through", async () => {
		let run = await invoke(cli, ["stories", "publish", "--story", "test"]);

		expect(run.code).toBe(2);
	});
});
