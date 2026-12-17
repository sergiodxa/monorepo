/**
 * Tests for the client secrets model: the first secret every registration gets, adding more,
 * the bounded record of when each was used, revocation that always leaves one, and the
 * migration that copies the secrets registered before the table existed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Database } from "remix/data-table";

import { unwrap } from "@sdxc/result";
import { beforeEach, describe, expect, test, vi } from "vitest";

import type { AuthModels } from "~/app/models";
import type { SelectClient } from "~/database/schema";

import {
	CLIENT_SECRET_USE_INTERVAL,
	ClientSecrets,
	FIRST_CLIENT_SECRET_NAME,
} from "~/app/models/client-secrets";
import { applyMigrations, createTestDatabase } from "~/app/test/db";
import { bindModels, createTestModels } from "~/app/test/models";
import { AUTH_SERVER_CLIENT_ID } from "~/config/oidc";
import { clientSecrets } from "~/database/schema";

/** An arbitrary instant the use tests count from. */
const NOW = 1_800_000_000_000;

let db: Database;
let models: AuthModels;
let client: SelectClient;

/** Registers a client at an address of its own. */
async function register(name: string): Promise<SelectClient> {
	return unwrap(
		await models.clients.create({
			name,
			redirect_uri: `https://${name}.example.com/callback`,
			logout_uri: `https://${name}.example.com/logout`,
		}),
	);
}

beforeEach(async () => {
	({ db, models } = createTestModels());
	client = await register("blog");
});

describe("a new client", () => {
	test("has one unused secret, the one its registration carries", async () => {
		let secrets = await models.clientSecrets.listByClient(client.id);

		expect(secrets).toHaveLength(1);
		expect(secrets[0]).toMatchObject({
			name: FIRST_CLIENT_SECRET_NAME,
			secret: client.secret,
			last_used_at: null,
		});
	});

	test("includes this server's own client, created once", async () => {
		let own = unwrap(
			await models.clients.ensureAuthServerClient(new URL("http://localhost:3002/authorize")),
		);
		await models.clients.ensureAuthServerClient(new URL("http://localhost:3002/authorize"));

		let secrets = await models.clientSecrets.listByClient(AUTH_SERVER_CLIENT_ID);
		expect(secrets.map((secret) => secret.secret)).toEqual([own.secret]);
	});

	test("is not left behind when its secret cannot be stored", async () => {
		let bind = vi.spyOn(ClientSecrets, "bind").mockImplementation(() => {
			throw new Error("The database is unavailable");
		});

		await expect(register("shop")).rejects.toThrow("The database is unavailable");
		bind.mockRestore();

		expect(await models.clients.query().where({ name: "shop" }).count()).toBe(0);
	});
});

describe("clientSecrets.issue", () => {
	test("adds a random secret beside the ones the client has", async () => {
		let issued = unwrap(await models.clientSecrets.issue(client.id, "Production"));

		expect(issued.secret).toMatch(/^[\w-]{43}$/);
		expect(issued.secret).not.toBe(client.secret);

		let secrets = await models.clientSecrets.listByClient(client.id);
		expect(secrets.map((secret) => secret.name)).toEqual(["Production", FIRST_CLIENT_SECRET_NAME]);
	});

	test("makes it the newest one", async () => {
		let issued = unwrap(await models.clientSecrets.issue(client.id, "Production"));

		expect((await models.clientSecrets.newest(client.id))?.id).toBe(issued.id);
		expect(await models.clientSecrets.newest("nobody")).toBeNull();
	});
});

describe("clientSecrets.recordUse", () => {
	/** When the client's first secret was last used, as stored. */
	async function lastUsed(): Promise<number | null | undefined> {
		return (await models.clientSecrets.newest(client.id))?.last_used_at;
	}

	test("records the first use", async () => {
		let secret = (await models.clientSecrets.newest(client.id))!;
		await models.clientSecrets.recordUse(secret, NOW);

		expect(await lastUsed()).toBe(NOW);
	});

	test("writes again only once the interval is over", async () => {
		let { id } = (await models.clientSecrets.newest(client.id))!;
		await models.clientSecrets.recordUse({ id, last_used_at: null }, NOW);

		let soon = NOW + CLIENT_SECRET_USE_INTERVAL - 1;
		await models.clientSecrets.recordUse({ id, last_used_at: NOW }, soon);
		expect(await lastUsed()).toBe(NOW);

		let later = NOW + CLIENT_SECRET_USE_INTERVAL;
		await models.clientSecrets.recordUse({ id, last_used_at: NOW }, later);
		expect(await lastUsed()).toBe(later);
	});

	/** Two requests can read the secret before either of them records its use. */
	test("keeps the first of two uses recorded at once", async () => {
		let { id } = (await models.clientSecrets.newest(client.id))!;
		await models.clientSecrets.recordUse({ id, last_used_at: null }, NOW);
		await models.clientSecrets.recordUse({ id, last_used_at: null }, NOW + 1);

		expect(await lastUsed()).toBe(NOW);
	});
});

describe("clientSecrets.revoke", () => {
	test("removes one secret and keeps the rest", async () => {
		let first = (await models.clientSecrets.newest(client.id))!;
		let second = unwrap(await models.clientSecrets.issue(client.id, "Production"));

		expect(await models.clientSecrets.revoke(client.id, first.id)).toBe(true);
		expect((await models.clientSecrets.listByClient(client.id)).map((row) => row.id)).toEqual([
			second.id,
		]);
	});

	test("refuses the last one, whichever of two goes first", async () => {
		let first = (await models.clientSecrets.newest(client.id))!;
		let second = unwrap(await models.clientSecrets.issue(client.id, "Production"));

		let revoked = await Promise.all([
			models.clientSecrets.revoke(client.id, first.id),
			models.clientSecrets.revoke(client.id, second.id),
		]);

		expect(revoked.filter(Boolean)).toHaveLength(1);
		expect(await models.clientSecrets.listByClient(client.id)).toHaveLength(1);
	});

	test("refuses a secret another client holds", async () => {
		let other = await register("shop");
		await models.clientSecrets.issue(client.id, "Production");
		await models.clientSecrets.issue(other.id, "Production");
		let theirs = (await models.clientSecrets.newest(other.id))!;

		expect(await models.clientSecrets.revoke(client.id, theirs.id)).toBe(false);
		expect(await models.clientSecrets.listByClient(other.id)).toHaveLength(2);
	});
});

test("deleting a client deletes its secrets", async () => {
	unwrap(await models.clients.delete(client.id));

	expect(await db.query(clientSecrets).count()).toBe(0);
});

describe("the migration", () => {
	/** The file that creates the table and fills it. */
	let migration = "20261216210000_create_client_secrets.sql";

	test("copies each registered secret, so every client keeps authenticating", async () => {
		let old = createTestDatabase((file) => file < migration);
		for (let id of ["one", "two"]) {
			old.sqliteDb
				.prepare(
					"INSERT INTO clients (id, created_at, updated_at, name, secret, redirect_uri, logout_uri) VALUES (?, 1, 2, 'App', ?, ?, 'https://app.example.com/out')",
				)
				.run(id, `secret-${id}`, `https://${id}.example.com/cb`);
		}

		applyMigrations(old.sqliteDb, (file) => file >= migration);

		let migrated = bindModels(old.db);
		for (let id of ["one", "two"]) {
			expect(await migrated.clientSecrets.listByClient(id)).toEqual([
				expect.objectContaining({
					client_id: id,
					name: FIRST_CLIENT_SECRET_NAME,
					secret: `secret-${id}`,
					created_at: 1,
					last_used_at: null,
				}),
			]);
			expect((await migrated.clients.find(id))?.secret).toBe(`secret-${id}`);
		}
	});

	/** An empty secret proves nothing, so it never becomes one that authenticates. */
	test("leaves out a client registered with an empty secret", async () => {
		let old = createTestDatabase((file) => file < migration);
		old.sqliteDb
			.prepare(
				"INSERT INTO clients (id, created_at, updated_at, name, secret, redirect_uri, logout_uri) VALUES ('open', 1, 2, 'App', '', 'https://open.example.com/cb', 'https://open.example.com/out')",
			)
			.run();

		applyMigrations(old.sqliteDb, (file) => file >= migration);

		expect(await bindModels(old.db).clientSecrets.listByClient("open")).toEqual([]);
	});
});
