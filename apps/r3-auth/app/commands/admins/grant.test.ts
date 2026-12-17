/**
 * `admins grant`, run against an in-memory stand-in for production.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { invoke } from "@sdxc/cli/test";
import { unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { cli } from "~/app/initializers/cli";
import registry from "~/app/models";
import { createRemoteD1 } from "~/app/test/cf-d1";

/** Production with one person in it. */
async function production() {
	let { db, exec, commands } = createRemoteD1();
	let models = registry.bind({ db });
	let ada = unwrap(
		await models.subjects.create({
			email_address: "ada@example.com",
			display_name: "Ada",
			username: "ada",
			avatar: "https://example.com/ada.png",
		}),
	);
	let grant = (email: string) => invoke(cli, ["admins", "grant", email, "--remote"], { exec });
	return { models, ada, grant, commands };
}

describe("admins grant --remote", () => {
	test("makes the person an admin, whatever the letter case", async () => {
		let { models, ada, grant } = await production();

		let run = await grant("ADA@example.com");

		expect(run.code).toBe(0);
		expect(run.stdout).toContain("ada@example.com is now an admin in production.");
		expect((await models.subjects.find(ada.id))?.role).toBe("admin");
	});

	test("says so when they already are one", async () => {
		let { grant } = await production();
		await grant("ada@example.com");

		let run = await grant("ada@example.com");

		expect(run.code).toBe(0);
		expect(run.stdout).toContain("already an admin");
	});

	test("changes nobody when the address has no account", async () => {
		let { models, ada, grant } = await production();

		let run = await grant("grace@example.com");

		expect(run.code).toBe(1);
		expect(run.stderr).toContain("Nobody in production uses grace@example.com");
		expect((await models.subjects.find(ada.id))?.role).toBe("user");
	});

	test("refuses something that is not an email address before touching production", async () => {
		let { grant, commands } = await production();

		expect((await grant("ada")).code).toBe(2);
		expect(commands).toEqual([]);
	});
});
