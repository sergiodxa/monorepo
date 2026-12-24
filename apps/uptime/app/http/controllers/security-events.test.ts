/**
 * The account-deletion notice through the real router: a genuine one queues the person's
 * deletion once, and every notice that cannot be proven queues nothing. The provider is answered
 * by MSW with tokens it really signed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createEnv, createKVNamespace } from "@sdxc/cloudflare-mocks";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, test, vi } from "vitest";

import { createTestDatabase } from "~/app/test/db";
import { bindModels } from "~/app/test/models";
import {
	createTestProvider,
	epoch,
	PROVIDER_ISSUER,
	PROVIDER_ORIGIN,
	TEST_CLIENT_ID,
} from "~/app/test/provider";
import routes from "~/routes/web";

const PERSON = "person-1";
const PURGED = "https://schemas.openid.net/secevent/risc/event-type/account-purged";

let { db } = createTestDatabase();
let models = bindModels(db);
let bindings: Record<string, unknown> = { CLIENT_ID: TEST_CLIENT_ID, KV: createKVNamespace() };

vi.doMock("cloudflare:workers", async (importOriginal) => ({
	...(await importOriginal<typeof import("cloudflare:workers")>()),
	env: createEnv<Env>(bindings, { strict: false }),
	waitUntil: (promise: Promise<unknown>) => promise,
}));
vi.doMock("cloudflare:sockets", () => ({ connect: () => undefined }));
vi.doMock("~/app/initializers/database", () => ({ openDatabase: () => db }));

let { env } = await import("cloudflare:workers");
let { createWebRouter } = await import("~/app/initializers/router");
let router = createWebRouter({ kv: env.KV, cookieSecret: "test", secure: false });

let provider = await createTestProvider();
let server = setupServer(...provider.handlers);

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(async () => {
	server.resetHandlers();
	await models.accountDeletions.remove(PERSON);
});
afterAll(() => server.close());

/** The claims of a genuine notice about {@link PERSON}, with a test's changes over them. */
function claims(changes: Record<string, unknown> = {}): Record<string, unknown> {
	return {
		iss: PROVIDER_ISSUER,
		aud: TEST_CLIENT_ID,
		jti: "notice-1",
		sub_id: { format: "iss_sub", iss: PROVIDER_ISSUER, sub: PERSON },
		events: { [PURGED]: {} },
		...changes,
	};
}

/** Posts a token as the provider's server does, with no cookie and no origin. */
function push(token: string): Promise<Response> {
	return router.fetch(
		new Request(`https://uptime.test${routes.securityEvents.href()}`, {
			method: "POST",
			headers: { "Content-Type": "application/secevent+jwt" },
			body: token,
		}),
	);
}

/** Signs and posts a notice of the security-event type. */
async function notify(changes?: Record<string, unknown>, signer = provider): Promise<Response> {
	return push(await signer.sign(claims(changes), "secevent+jwt"));
}

describe("an account-purged notice", () => {
	/** First in the file, since the provider's keys stay cached from the first time they load. */
	test("is asked for again while the provider's keys cannot be read", async () => {
		server.use(
			http.get(`${PROVIDER_ORIGIN}/.well-known/jwks.json`, () =>
				HttpResponse.json(null, { status: 500 }),
			),
		);

		expect((await push("")).status).toBe(400);
		expect((await notify()).status).toBe(503);
		expect(await models.accountDeletions.listPending()).toEqual([]);
	});

	test("is refused past the size any notice has", async () => {
		expect((await push("a".repeat(16 * 1024))).status).toBe(400);
		expect((await push("a".repeat(16 * 1024 + 1))).status).toBe(413);
	});

	test("queues the person's deletion, once however often it is sent", async () => {
		let response = await notify();
		expect(response.status).toBe(202);
		expect(response.headers.get("Cache-Control")).toBe("no-store");
		expect((await notify()).status).toBe(202);

		expect(await models.accountDeletions.listPending()).toMatchObject([
			{ subject_id: PERSON, email: null, purged_at: expect.any(Number) },
		]);
	});

	test("is read whatever origin its sender names", async () => {
		let response = await router.fetch(
			new Request(`https://uptime.test${routes.securityEvents.href()}`, {
				method: "POST",
				headers: {
					"Content-Type": "application/secevent+jwt",
					Origin: PROVIDER_ORIGIN,
					"Sec-Fetch-Site": "cross-site",
				},
				body: await provider.sign(claims(), "secevent+jwt"),
			}),
		);
		expect(response.status).toBe(202);
	});

	test("makes a deletion the person asked for here one they cannot cancel", async () => {
		await models.accountDeletions.enqueue(PERSON, "ada@example.com");
		await notify();
		await models.accountDeletions.cancel(PERSON);

		expect(await models.accountDeletions.listPending()).toMatchObject([
			{ subject_id: PERSON, email: "ada@example.com" },
		]);
	});

	test.each([
		["for another app", { aud: "client-2" }],
		["from another issuer", { iss: "https://evil.example" }],
		["about another issuer's subject", { sub_id: { format: "iss_sub", iss: "x", sub: PERSON } }],
		["naming nobody", { sub_id: undefined }],
		["naming an address", { sub_id: { format: "email", email: "ada@example.com" } }],
		["without an event", { events: {} }],
		["that expires, as a sign-in token does", { exp: epoch(600) }],
	])("%s is refused", async (_, changes) => {
		let response = await notify(changes);

		expect(response.status).toBe(400);
		expect(await response.json()).toMatchObject({ err: "invalid_request" });
		expect(await models.accountDeletions.listPending()).toEqual([]);
	});

	test("is refused when another key signed it, or when it is another kind of token", async () => {
		expect((await notify({}, await createTestProvider())).status).toBe(400);
		expect((await push(await provider.sign(claims()))).status).toBe(400);
		expect((await push("")).status).toBe(400);

		expect(await models.accountDeletions.listPending()).toEqual([]);
	});

	test("of another event is accepted and deletes nothing", async () => {
		let response = await notify({
			events: { "https://schemas.openid.net/secevent/risc/event-type/sessions-revoked": {} },
		});

		expect(response.status).toBe(202);
		expect(await models.accountDeletions.listPending()).toEqual([]);
	});

	test.each([undefined, ""])("is never checked against a missing client id", async (clientId) => {
		(env as { CLIENT_ID?: string }).CLIENT_ID = clientId;
		let response = await notify({ aud: "client-2" });
		(env as { CLIENT_ID?: string }).CLIENT_ID = TEST_CLIENT_ID;

		expect(response.status).toBe(503);
		expect(await models.accountDeletions.listPending()).toEqual([]);
	});
});
