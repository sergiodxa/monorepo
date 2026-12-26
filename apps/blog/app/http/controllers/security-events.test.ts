/**
 * The account-deletion notice: a genuine one forgets the person, keeping an author's posts, and
 * every notice that cannot be proven changes nothing. MSW serves the provider's keys, and each
 * notice is really signed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Database } from "remix/data-table";

import { createKVNamespace } from "@sdxc/cloudflare-mocks";
import { models } from "@sdxc/data-model/router";
import { database } from "@sdxc/database-middleware";
import { JWK, JWT } from "@sdxc/jwt";
import { createLogger } from "@sdxc/logger";
import { log } from "@sdxc/logger/middleware";
import { unwrap } from "@sdxc/result";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { asyncContext } from "remix/middleware/async-context";
import { createRouter } from "remix/router";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from "vitest";

import type { AppContext } from "~/app/initializers/router";

import createEnvMiddleware from "~/app/http/middleware/env";
import registry from "~/app/models";
import { testDatabase } from "~/app/test/database";
import { bindModels } from "~/app/test/models";
import routes from "~/routes/web";

import securityEvents from "./security-events";

const ISSUER = "auth.sergiodxa.com";
const CLIENT_ID = "blog-client";
const PERSON = "person-1";
const PURGED = "https://schemas.openid.net/secevent/risc/event-type/account-purged";
const KEYS_URL = `https://${ISSUER}/.well-known/jwks.json`;

let key: JWK.KeyPair;
let db: Database;
let server = setupServer(http.get(KEYS_URL, () => HttpResponse.json(JWK.toJSON([key]))));

beforeAll(async () => {
	key = await JWK.importKeyPair(await JWK.generateKeyPair(JWK.Algorithm.ES256));
	server.listen({ onUnhandledRequest: "error" });
});
beforeEach(async () => {
	db = await testDatabase();
});
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

/** Signs a genuine notice about {@link PERSON}, with a test's changes over its claims. */
function sign(changes: Record<string, unknown> = {}, typ = "secevent+jwt", signer = key) {
	return new JWT({
		iat: Math.floor(Date.now() / 1000),
		iss: ISSUER,
		aud: CLIENT_ID,
		jti: "notice-1",
		sub_id: { format: "iss_sub", iss: ISSUER, sub: PERSON },
		events: { [PURGED]: {} },
		...changes,
	}).signWith(signer.private, { alg: JWK.Algorithm.ES256, header: { typ, kid: signer.id } });
}

/** Posts a notice as the provider's server does, with no cookie and no origin. */
function push(body: string): Promise<Response> {
	let router = createRouter<AppContext>({
		middleware: [
			createEnvMiddleware({
				IS_PROD: false,
				CLIENT_ID,
				CLIENT_SECRET: "s3cr3t",
				COOKIE_SESSION_SECRET: "cookie-secret",
				AUTH: createKVNamespace(),
				REDIRECTS: createKVNamespace(),
				CACHE: createKVNamespace(),
				MCP_RATE_LIMITER: undefined,
				waitUntil: () => undefined,
			}),
			log(createLogger({ service: "blog", sink: () => undefined })),
			asyncContext(),
			database(db),
			models(registry, (ctx) => ({ db: ctx.db })),
		],
	});
	router.map(routes.securityEvents, securityEvents);
	return router.fetch(
		new Request(new URL(routes.securityEvents.href(), "https://blog.test"), {
			method: "POST",
			headers: { "Content-Type": "application/secevent+jwt" },
			body,
		}),
	);
}

/** Creates the account the notices are about. */
async function createPerson(role: "admin" | "guest", subjectId = PERSON) {
	return unwrap(
		await bindModels(db).users.create({
			subject_id: subjectId,
			role,
			email: `${subjectId}@example.com`,
			avatar: "https://example.com/ada.png",
			username: subjectId,
			display_name: "Ada",
		}),
	);
}

describe("an account-deletion notice", () => {
	/** First in the file, since the provider's keys stay cached from the first time they load. */
	test("is asked for again while the provider's keys cannot be read", async () => {
		server.use(http.get(KEYS_URL, () => HttpResponse.json(null, { status: 500 })));
		await createPerson("guest");

		expect((await push(await sign())).status).toBe(503);
		expect(await bindModels(db).users.findBySubjectId(PERSON)).not.toBeNull();
	});

	test("deletes a reader's account and nobody else's, however often it is sent", async () => {
		let reader = await createPerson("guest");
		let other = await createPerson("guest", "person-2");

		expect((await push(await sign())).status).toBe(202);
		expect((await push(await sign())).status).toBe(202);

		expect(await bindModels(db).users.find(reader.id)).toBeNull();
		expect(await bindModels(db).users.find(other.id)).not.toBeNull();
	});

	test.each(["admin" as const, "guest" as const])(
		"keeps the posts of an author who is %s, with nothing personal left",
		async (role) => {
			let author = await createPerson(role);
			let post = unwrap(await bindModels(db).posts.create({ author_id: author.id, type: "like" }));

			expect((await push(await sign())).status).toBe(202);

			expect(await bindModels(db).posts.find(post.id)).not.toBeNull();
			let left = await bindModels(db).users.find(author.id);
			expect(left).toMatchObject({
				subject_id: null,
				role: "guest",
				avatar: "",
				display_name: "Deleted account",
				email: `deleted-${author.id}@deleted.invalid`,
				username: `deleted-${author.id}`,
			});
		},
	);

	test.each([
		["for another app", { aud: "client-2" }],
		["from another issuer", { iss: "https://evil.example" }],
		["about another issuer's subject", { sub_id: { format: "iss_sub", iss: "x", sub: PERSON } }],
		["naming nobody", { sub_id: undefined }],
		["without an event", { events: {} }],
	])("%s is refused", async (_, changes) => {
		await createPerson("guest");

		expect((await push(await sign(changes))).status).toBe(400);
		expect(await bindModels(db).users.findBySubjectId(PERSON)).not.toBeNull();
	});

	test("is refused when another key signed it, when it is another kind of token, or empty", async () => {
		await createPerson("guest");
		let stranger = await JWK.importKeyPair(await JWK.generateKeyPair(JWK.Algorithm.ES256));

		expect((await push(await sign({}, "secevent+jwt", stranger))).status).toBe(400);
		expect((await push(await sign({}, "JWT"))).status).toBe(400);
		expect((await push("")).status).toBe(400);
		expect(await bindModels(db).users.findBySubjectId(PERSON)).not.toBeNull();
	});

	test("of another event is accepted and deletes nothing", async () => {
		await createPerson("guest");
		let events = { "https://schemas.openid.net/secevent/risc/event-type/sessions-revoked": {} };

		expect((await push(await sign({ events }))).status).toBe(202);
		expect(await bindModels(db).users.findBySubjectId(PERSON)).not.toBeNull();
	});
});
