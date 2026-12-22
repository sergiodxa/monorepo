/**
 * `clients create`, run against an in-memory stand-in for production.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { invoke } from "@sdxc/cli/test";
import { describe, expect, test } from "vitest";

import { cli } from "~/app/initializers/cli";
import registry from "~/app/models";
import { createRemoteD1 } from "~/app/test/cf-d1";

const REDIRECT_URI = "https://reader.example.com/auth/callback";

/** Production with no app in it. */
function production() {
	let { db, exec, commands } = createRemoteD1();
	let create = (...flags: string[]) =>
		invoke(cli, ["clients", "create", "--name", "Reader", ...flags, "--remote"], { exec });
	return { models: registry.bind({ db }), create, commands };
}

describe("clients create --remote", () => {
	test("registers the app and prints an ID and a secret that work", async () => {
		let { models, create } = production();

		let run = await create("--redirect-uri", REDIRECT_URI, "--json");

		expect(run.code).toBe(0);
		let { clientId, clientSecret } = JSON.parse(run.stdout) as Record<string, string>;
		expect(await models.clients.find(clientId!)).toMatchObject({
			name: "Reader",
			redirect_uri: REDIRECT_URI,
			logout_uri: "https://reader.example.com/",
			additional_redirect_uris: [],
			second_factor_required: "false",
		});
		expect((await models.clientSecrets.newest(clientId!))?.secret).toBe(clientSecret);
	});

	test("keeps every address given, the website and the two-step requirement", async () => {
		let { models, create } = production();

		let run = await create(
			`--redirect-uri=${REDIRECT_URI}`,
			"--redirect-uri=http://localhost:3006/auth/callback",
			"--logout-uri=https://reader.example.com/bye",
			"--website=https://reader.example.com",
			"--require-two-step",
		);

		expect(run.code).toBe(0);
		expect(await models.clients.query().first()).toMatchObject({
			redirect_uri: REDIRECT_URI,
			additional_redirect_uris: ["http://localhost:3006/auth/callback"],
			logout_uri: "https://reader.example.com/bye",
			website_url: "https://reader.example.com",
			second_factor_required: "true",
		});
	});

	test("never passes the secret on a command line", async () => {
		let { create, commands } = production();

		let run = await create("--redirect-uri", REDIRECT_URI, "--json");

		let { clientSecret } = JSON.parse(run.stdout) as { clientSecret: string };
		expect(commands.flat().join(" ")).not.toContain(clientSecret);
		expect(run.stderr).not.toContain(clientSecret);
	});

	test("refuses an address another app uses, or one that is no address", async () => {
		let { models, create } = production();
		await create("--redirect-uri", REDIRECT_URI);

		let again = await create("--redirect-uri", REDIRECT_URI);
		expect(again.code).toBe(1);
		expect(again.stderr).toContain(`Another app already uses ${REDIRECT_URI}`);

		expect((await create("--redirect-uri", "reader")).code).toBe(2);
		expect(await models.clients.query().count()).toBe(1);
	});
});
