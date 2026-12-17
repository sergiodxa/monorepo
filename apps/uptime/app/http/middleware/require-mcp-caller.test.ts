/**
 * Calls `/mcp` with access tokens from the identity provider, as an AI tool does after a person
 * connects it: which tokens are accepted, which tools the permissions open, whose role caps
 * them, and which of a person's teams a call reaches.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Database } from "remix/data-table";

import { parse as parseChallenge } from "@sdxc/auth/bearer-challenge";
import { createEnv, createKVNamespace } from "@sdxc/cloudflare-mocks";
import { unwrap } from "@sdxc/result";
import { parse as parseMetadata } from "@sdxc/well-known/oauth-protected-resource";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { createRouter } from "remix/router";
import { afterAll, afterEach, beforeAll, describe, expect, test, vi } from "vitest";

import { PERMISSION_NAMES } from "~/app/policies/permissions";
import { createTestDatabase } from "~/app/test/db";
import { createTestProvider, epoch, PROVIDER_ISSUER, PROVIDER_ORIGIN } from "~/app/test/provider";
import { monitors } from "~/database/schema";
import routes from "~/routes/web";

vi.doMock("cloudflare:workers", async (importOriginal) => ({
	...(await importOriginal<typeof import("cloudflare:workers")>()),
	env: createEnv<Env>({ KV: createKVNamespace() }),
	waitUntil: (promise: Promise<unknown>) => promise,
}));

let { callTool, postMcp, seedKey, seedTeam, sendMcp } = await import("~/app/test/mcp");
let { bindModels } = await import("~/app/test/models");
let { default: mcpMetadata } = await import("~/app/http/controllers/mcp-metadata");

let provider = await createTestProvider();
let server = setupServer(...provider.handlers);

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

/** Seeds a team and adds a person to it with `role`. */
async function seedTeamOf(db: Database, subjectId: string, role: "admin" | "member") {
	let team = await seedTeam(db);
	unwrap(
		await bindModels(db).memberships.create({ team_id: team.id, subject_id: subjectId, role }),
	);
	return team;
}

/** The names of the tools a token may list. */
async function toolNames(db: Database, token: string): Promise<string[]> {
	let body = await sendMcp(db, token, "tools/list");
	return (body.result?.tools ?? []).map((tool) => tool.name);
}

/** Runs first, while no test has loaded the provider's keys into the isolate yet. */
test("asks a tool to retry while the provider's keys cannot be read", async () => {
	server.use(
		http.get(`${PROVIDER_ORIGIN}/.well-known/oauth-authorization-server`, () =>
			HttpResponse.error(),
		),
	);
	let { db } = createTestDatabase();
	let token = await provider.toolToken({ sub: "person-1", scope: "monitors:read" });

	expect((await postMcp(db, token, "tools/list")).status).toBe(503);
});

describe("signing in to the MCP address", () => {
	test("points an anonymous tool at the metadata, which names the provider exactly", async () => {
		let { db } = createTestDatabase();
		let response = await postMcp(db, null, "tools/list");

		expect(response.status).toBe(401);
		let [challenge] = unwrap(parseChallenge(response.headers.get("WWW-Authenticate") ?? ""));
		expect(challenge?.error).toBeNull();
		expect(challenge?.resourceMetadata?.href).toBe(
			`https://uptime.test${routes.mcpMetadata.href()}`,
		);

		let router = createRouter();
		router.map(routes.mcpMetadata, mcpMetadata);
		let document = await router.fetch(`https://uptime.test${routes.mcpMetadata.href()}`);
		let metadata = unwrap(
			parseMetadata(await document.text(), { resource: "https://uptime.test/mcp" }),
		);
		expect(metadata.resource.href).toBe("https://uptime.test/mcp");
		expect(metadata.authorizationServers).toEqual([PROVIDER_ORIGIN]);
		expect(metadata.scopesSupported).toEqual(PERMISSION_NAMES);
	});

	test.each([
		["for another address", { aud: "https://uptime.test/api/v1" }],
		["that expired", { exp: epoch(-600) }],
		["from a login to the app itself", { iss: PROVIDER_ISSUER }],
		["for no person", { sub: "" }],
	])("refuses a token %s", async (_, claims) => {
		let { db } = createTestDatabase();
		let person = "person-1";
		await seedTeamOf(db, person, "admin");
		let token = await provider.toolToken({ sub: person, scope: "monitors:read", ...claims });

		let response = await postMcp(db, token, "tools/list");

		expect(response.status).toBe(401);
		let [challenge] = unwrap(parseChallenge(response.headers.get("WWW-Authenticate") ?? ""));
		expect(challenge?.error).toBe("invalid_token");
	});

	test("refuses a token another provider signed", async () => {
		let { db } = createTestDatabase();
		await seedTeamOf(db, "person-1", "admin");
		let impostor = await createTestProvider();
		let token = await impostor.toolToken({ sub: "person-1", scope: "monitors:read" });

		expect((await postMcp(db, token, "tools/list")).status).toBe(401);
	});
});

describe("permissions", () => {
	test("list only the tools they grant, a write permission including its reads", async () => {
		let { db } = createTestDatabase();
		await seedTeamOf(db, "person-1", "admin");
		let names = await toolNames(
			db,
			await provider.toolToken({ sub: "person-1", scope: "monitors:write unknown:thing" }),
		);

		expect(names).toContain("list_monitors");
		expect(names).toContain("create_dns_monitor");
		expect(names).not.toContain("delete_monitor");
		expect(names).not.toContain("list_alerts");
		expect(names).not.toContain("ping_http");
	});

	test("open nothing when the token carries none of them", async () => {
		let { db } = createTestDatabase();
		await seedTeamOf(db, "person-1", "admin");
		let token = await provider.toolToken({ sub: "person-1", scope: "openid" });

		expect(await toolNames(db, token)).toEqual([]);
	});

	test("never open the team's people, domains and API keys, even to its owner", async () => {
		let { db } = createTestDatabase();
		let team = await seedTeam(db);
		let token = await provider.toolToken({
			sub: team.owner_id,
			scope: PERMISSION_NAMES.join(" "),
		});

		let names = await toolNames(db, token);
		expect(names).toContain("delete_monitor");
		for (let refused of [
			"create_api_key",
			"list_api_keys",
			"create_invite",
			"create_team_domain",
			"update_team",
		]) {
			expect(names).not.toContain(refused);
		}
	});

	test("stay within the person's own role", async () => {
		let { db } = createTestDatabase();
		await seedTeamOf(db, "person-1", "member");
		let token = await provider.toolToken({ sub: "person-1", scope: "monitors:delete" });

		let names = await toolNames(db, token);
		expect(names).toContain("list_monitors");
		expect(names).not.toContain("delete_monitor");
	});

	test("attribute what a tool creates to the person who connected it", async () => {
		let { db } = createTestDatabase();
		let team = await seedTeamOf(db, "person-1", "member");
		let token = await provider.toolToken({ sub: "person-1", scope: "monitors:write" });

		let answer = await callTool(db, token, "create_monitor", {
			name: "Home",
			url: "https://example.com",
		});

		expect(answer.isError, answer.text).toBe(false);
		let [row] = await db.findMany(monitors, { where: { team_id: team.id } });
		expect(row?.author_id).toBe("person-1");
	});
});

describe("the team a call reaches", () => {
	test("is the person's only team when the call names none", async () => {
		let { db } = createTestDatabase();
		let team = await seedTeamOf(db, "person-1", "member");
		let token = await provider.toolToken({ sub: "person-1", scope: "team:read" });

		let answer = await callTool(db, token, "get_team");
		expect(answer.json).toMatchObject({ team: { slug: team.slug } });
	});

	test("is asked for when they have several, and is the one named", async () => {
		let { db } = createTestDatabase();
		let first = await seedTeamOf(db, "person-1", "member");
		let second = await seedTeamOf(db, "person-1", "admin");
		let token = await provider.toolToken({ sub: "person-1", scope: "team:read" });

		let unnamed = await callTool(db, token, "get_team");
		expect(unnamed.isError).toBe(true);
		expect(unnamed.text).toContain(first.slug);
		expect(unnamed.text).toContain(second.slug);

		let named = await callTool(db, token, "get_team", { team: second.slug });
		expect(named.json).toMatchObject({ team: { slug: second.slug } });
	});

	test("is never one the person does not belong to", async () => {
		let { db } = createTestDatabase();
		await seedTeamOf(db, "person-1", "admin");
		let other = await seedTeam(db);
		let token = await provider.toolToken({ sub: "person-1", scope: "team:read" });

		let answer = await callTool(db, token, "get_team", { team: other.slug });
		expect(answer.isError).toBe(true);
		expect(answer.text).not.toContain(other.name);
	});

	test("holds the role of that team, not the highest of them all", async () => {
		let { db } = createTestDatabase();
		await seedTeamOf(db, "person-1", "admin");
		let plain = await seedTeamOf(db, "person-1", "member");
		let token = await provider.toolToken({ sub: "person-1", scope: "monitors:delete" });

		let answer = await callTool(db, token, "delete_monitor", {
			team: plain.slug,
			monitorId: "monitor-1",
		});
		expect(answer.isError).toBe(true);
		expect(answer.text).not.toContain("Monitor not found");
	});

	test("explains itself to a person with no team", async () => {
		let { db } = createTestDatabase();
		let token = await provider.toolToken({ sub: "stranger", scope: "team:read" });

		let answer = await callTool(db, token, "get_team");
		expect(answer.isError).toBe(true);
		expect(answer.text).toContain("no team in Uptime");
	});

	test("stays an API key's own team", async () => {
		let { db } = createTestDatabase();
		let team = await seedTeam(db);
		let other = await seedTeam(db);
		let key = await seedKey(db, team.id, ["mcp", "teams:read"]);

		expect((await callTool(db, key, "get_team", { team: team.slug })).json).toMatchObject({
			team: { slug: team.slug },
		});
		expect((await callTool(db, key, "get_team", { team: other.slug })).isError).toBe(true);
	});
});
