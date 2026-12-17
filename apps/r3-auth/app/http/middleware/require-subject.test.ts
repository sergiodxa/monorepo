/**
 * Router-level tests of the session guards. A stub page is mapped onto test-only URLs
 * and protected by the real middleware, exercising the redirects, the silent
 * access-token refresh, and the admin-area ability check through the whole chain while
 * observing only the guard's own behavior at each URL.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ok } from "@sdxc/http/response/json";
import { unwrap } from "@sdxc/result";
import { getContext } from "remix/middleware/async-context";
import { get, route } from "remix/routes";
import { beforeEach, describe, expect, test } from "vitest";

import type { TestApp } from "~/app/test/http";
import type { Fixtures } from "~/app/test/seed";

import { isAccessTokenExpiringSoon } from "~/app/services/access-token-claims";
import { createTestApp } from "~/app/test/http";
import { openSelfSession, ORIGIN, seed, signIn } from "~/app/test/seed";
import { AUTH_SERVER_CLIENT_ID } from "~/config/oidc";
import routes from "~/routes/web";

/**
 * A dynamic import loads these guards only after the test harness below installs the
 * `cloudflare:workers` bindings, so every service they reach binds to the harness's
 * own stubs from the start.
 */
let { default: requireSubject } = await import("~/app/http/middleware/require-subject");
let { requireAdminArea, subjectAccess } = await import("~/app/http/middleware/access");

/**
 * Dedicated routes for these tests isolate each test's observation to the guard's own
 * answer, while the request still travels through the app's real router and
 * middleware chain.
 */
const guarded = route({
	subject: get("/__test/require-subject"),
	admin: get("/__test/require-admin"),
});

let app: TestApp;
let fixtures: Fixtures;

/** Answers with the subject the guard resolved, so a test can assert who got through. */
function whoami() {
	return ok({ id: getContext().subject.id, role: getContext().subject.role });
}

beforeEach(async () => {
	app = await createTestApp();
	fixtures = await seed(app);

	app.router.map(guarded.subject, { middleware: [requireSubject], handler: whoami });
	app.router.map(guarded.admin, {
		middleware: [requireSubject, subjectAccess, requireAdminArea],
		handler: whoami,
	});
});

describe("requireSubject", () => {
	test("redirects an unauthenticated request to /authorize", async () => {
		let response = await app.fetch(
			new Request(`${ORIGIN}${guarded.subject.href()}`, { redirect: "manual" }),
		);

		expect(response.status).toBe(303);
		expect(response.headers.get("location")).toBe(routes.authorize.href());
	});

	test("lets a signed-in subject through and publishes them on the context", async () => {
		await signIn(app, fixtures);

		let response = await app.fetch(new Request(`${ORIGIN}${guarded.subject.href()}`));

		expect(response.status).toBe(200);
		expect(await response.json()).toEqual({ id: fixtures.subjectId, role: "user" });
	});

	test("signs the session out when its subject no longer exists", async () => {
		await signIn(app, fixtures);
		await app.models.subjects.delete(fixtures.subjectId);

		let response = await app.fetch(
			new Request(`${ORIGIN}${guarded.subject.href()}`, { redirect: "manual" }),
		);

		expect(response.status).toBe(303);
		expect(response.headers.get("location")).toBe(routes.authorize.href());
	});

	test("signs the session out when the refresh token no longer resolves", async () => {
		let refreshToken = await openSelfSession(app, fixtures);

		/**
		 * An access token already past its refresh threshold, paired with a session row
		 * that has been revoked, drives the guard through refresh, failure, and sign-out.
		 */
		await app.models.sessions.deleteByRefreshToken(refreshToken);
		await app.signIn(expiredAccessToken(fixtures.subjectId), refreshToken);

		let response = await app.fetch(
			new Request(`${ORIGIN}${guarded.subject.href()}`, { redirect: "manual" }),
		);

		expect(response.status).toBe(303);
		expect(response.headers.get("location")).toBe(routes.authorize.href());
	});

	/**
	 * The guard refreshes as this server's own client, so a refresh token issued to a
	 * relying party is refused like any token presented by a client it was not issued to.
	 */
	test("signs the session out when its refresh token belongs to another client", async () => {
		let tokens = await signIn(app, fixtures);
		await app.signIn(expiredAccessToken(fixtures.subjectId), tokens.refresh_token);

		let response = await app.fetch(
			new Request(`${ORIGIN}${guarded.subject.href()}`, { redirect: "manual" }),
		);

		expect(response.status).toBe(303);
		expect(response.headers.get("location")).toBe(routes.authorize.href());
	});

	test("refreshes an expiring access token and carries on", async () => {
		let refreshToken = await openSelfSession(app, fixtures);
		await app.signIn(expiredAccessToken(fixtures.subjectId), refreshToken);

		let response = await app.fetch(new Request(`${ORIGIN}${guarded.subject.href()}`));

		expect(response.status).toBe(200);
		expect(await response.json()).toEqual({ id: fixtures.subjectId, role: "user" });
	});

	test("refreshes with this client's newest secret, whichever it registered with", async () => {
		let refreshToken = await openSelfSession(app, fixtures);
		await app.signIn(expiredAccessToken(fixtures.subjectId), refreshToken);
		unwrap(await app.models.clientSecrets.issue(AUTH_SERVER_CLIENT_ID, "Second"));
		let first = (await app.models.clientSecrets.listByClient(AUTH_SERVER_CLIENT_ID)).at(-1)!;
		await app.models.clientSecrets.revoke(AUTH_SERVER_CLIENT_ID, first.id);

		let response = await app.fetch(new Request(`${ORIGIN}${guarded.subject.href()}`));

		expect(response.status).toBe(200);
	});

	test("the refresh writes a usable access token back, so the next request needs no other", async () => {
		let refreshToken = await openSelfSession(app, fixtures);
		await app.signIn(expiredAccessToken(fixtures.subjectId), refreshToken);

		expect((await app.fetch(new Request(`${ORIGIN}${guarded.subject.href()}`))).status).toBe(200);

		let { keys } = await app.kv.list({ prefix: "session:" });
		let stored = (await app.kv.get(keys[0]!.name)) ?? "";
		let token = /"accessToken",?:?"([^"]+)"/.exec(stored)?.[1] ?? "";
		expect(isAccessTokenExpiringSoon(token)).toBe(false);
	});

	test("refuses a session revoked since, however fresh its access token is", async () => {
		let tokens = await signIn(app, fixtures);
		await app.models.sessions.deleteByRefreshToken(tokens.refresh_token);

		let response = await app.fetch(
			new Request(`${ORIGIN}${guarded.subject.href()}`, { redirect: "manual" }),
		);

		expect(response.headers.get("location")).toBe(routes.authorize.href());
	});

	test("the refresh keeps the same refresh token and session row", async () => {
		let refreshToken = await openSelfSession(app, fixtures);
		await app.signIn(expiredAccessToken(fixtures.subjectId), refreshToken);
		let before = await app.models.sessions.findByRefreshToken(refreshToken);

		await app.fetch(new Request(`${ORIGIN}${guarded.subject.href()}`));

		/**
		 * The row the presented token resolves to stays in place and only its timestamp
		 * updates, since replacing it would silently break every client holding this
		 * refresh token.
		 */
		let after = await app.models.sessions.findByRefreshToken(refreshToken);
		expect(after?.id).toBe(before?.id);
		expect(after?.updated_at).toBeGreaterThanOrEqual(before?.updated_at ?? 0);
		expect(await app.models.sessions.findBySubjectId(fixtures.subjectId)).toHaveLength(1);
	});
});

describe("requireAdminArea", () => {
	test("redirects an unauthenticated request to /authorize", async () => {
		let response = await app.fetch(
			new Request(`${ORIGIN}${guarded.admin.href()}`, { redirect: "manual" }),
		);

		expect(response.status).toBe(303);
		expect(response.headers.get("location")).toBe(routes.authorize.href());
	});

	test("redirects a signed-in non-admin to their own account", async () => {
		await signIn(app, fixtures);

		let response = await app.fetch(
			new Request(`${ORIGIN}${guarded.admin.href()}`, { redirect: "manual" }),
		);

		expect(response.status).toBe(303);
		expect(response.headers.get("location")).toBe(routes.account.sessions.index.href());
	});

	test("lets an admin through", async () => {
		let { subjects } = await import("~/database/schema");
		await app.db.updateMany(subjects, { role: "admin" }, { where: { id: fixtures.subjectId } });

		await signIn(app, fixtures);

		let response = await app.fetch(new Request(`${ORIGIN}${guarded.admin.href()}`));

		expect(response.status).toBe(200);
		expect(await response.json()).toEqual({ id: fixtures.subjectId, role: "admin" });
	});
});

/**
 * An unsigned access token whose `exp` is already in the past.
 *
 * The guard trusts its own session's token as already verified, since it never left
 * the signed session record — a bare payload is what drives the "expiring soon" branch.
 */
function expiredAccessToken(subjectId: string): string {
	let payload = {
		sub: subjectId,
		exp: Math.floor(Date.now() / 1000) - 60,
		iat: Math.floor(Date.now() / 1000) - 3660,
		iss: "auth.sergiodxa.com",
		aud: "client",
	};

	let encode = (value: object) =>
		btoa(JSON.stringify(value)).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");

	return `${encode({ alg: "ES256", typ: "JWT" })}.${encode(payload)}.signature`;
}
