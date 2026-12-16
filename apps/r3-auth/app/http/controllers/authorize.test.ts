/**
 * Router-level tests of the authorization endpoint and the code it issues: the
 * full flow with and without PKCE, every `prompt` value, exact redirect-URI
 * matching, code replay and expiry, the three response modes, a narrowed scope,
 * and the parameterless self-redirect. A code issued with a challenge redeems
 * only with the matching verifier; a code issued plain redeems on its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Base64Url, password, sha256 } from "@sdxc/crypto";
import { isFailure, unwrap } from "@sdxc/result";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from "vitest";

import type { TestApp } from "~/app/test/http";
import type { Fixtures } from "~/app/test/seed";

import { createTestApp } from "~/app/test/http";
import { notesOf, withLog } from "~/app/test/logs";
import { pwnedPasswords, pwnedPasswordsUnavailable } from "~/app/test/pwned-passwords";
import {
	authorizeUrl,
	exchangeCode,
	ORIGIN,
	PASSWORD,
	REDIRECT_URI,
	seed,
	signIn,
	submitSignIn,
} from "~/app/test/seed";
import { AUTH_SERVER_CLIENT_ID, WELL_KNOWN } from "~/config/oidc";
import en from "~/resources/locales/en";
import routes from "~/routes/web";

/** The verifier a PKCE flow commits to, long enough to satisfy RFC 7636 §4.1. */
const CODE_VERIFIER = "a-verifier-long-enough-to-satisfy-rfc-7636-requirements";

let app: TestApp;
let fixtures: Fixtures;

/** Derives the `S256` challenge for a verifier, exactly as a client library would. */
async function challengeFor(verifier: string): Promise<string> {
	let digest = await sha256(verifier);
	if (isFailure(digest)) throw new Error("Could not derive the challenge");
	return Base64Url.encode(digest.data);
}

/** The address the registration tests sign up with, which no fixture holds. */
const NEW_EMAIL = "newcomer@example.com";

/** The password those tests register and then sign in with. */
const NEW_PASSWORD = "a-brand-new-password";

/** Posts the registration form for whichever authorization request is parked. */
async function register(fields: Record<string, string> = {}): Promise<Response> {
	return await app.fetch(
		new Request(`${ORIGIN}${routes.authorize.action.href()}`, {
			method: "POST",
			headers: { "content-type": "application/x-www-form-urlencoded" },
			redirect: "manual",
			body: new URLSearchParams({
				email: NEW_EMAIL,
				password: NEW_PASSWORD,
				name: "New Comer",
				username: "newcomer",
				...fields,
			}),
		}),
	);
}

/** Runs an authorization request and returns the `code` it redirected back with. */
async function codeFrom(extra: Record<string, string> = {}): Promise<string> {
	let response = await app.fetch(
		new Request(authorizeUrl(fixtures, extra), { redirect: "manual" }),
	);
	let location = response.headers.get("location");
	if (!location) throw new Error(`Expected a redirect, got ${response.status}`);

	let code = new URL(location).searchParams.get("code");
	if (!code) throw new Error("The authorization response carried no code");

	return code;
}

/** A password that passes every local rule and that the stand-in breach API reports. */
const BREACHED_PASSWORD = "breached-but-long";

let server = setupServer(pwnedPasswords([BREACHED_PASSWORD]));

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

beforeEach(async () => {
	app = await createTestApp();
	fixtures = await seed(app);
});

describe("GET /authorize", () => {
	test("issues a code by SSO for a signed-in subject, with state and iss", async () => {
		await signIn(app, fixtures);

		let response = await app.fetch(new Request(authorizeUrl(fixtures), { redirect: "manual" }));

		expect(response.status).toBe(303);

		let location = new URL(response.headers.get("location")!);
		expect(`${location.origin}${location.pathname}`).toBe(REDIRECT_URI);
		expect(location.searchParams.get("state")).toBe("state-123");
		expect(location.searchParams.get("iss")).toBe(WELL_KNOWN.issuer);
		expect(location.searchParams.get("code")).toBeTruthy();
	});

	/**
	 * An ordinary sign-in offers the provider button; the credential form belongs to a
	 * request that asked to create an account.
	 */
	test("renders the sign-in page when nobody is signed in", async () => {
		let response = await app.fetch(new Request(authorizeUrl(fixtures)));

		expect(response.status).toBe(200);
		expect(response.headers.get("content-type")).toContain("text/html");

		let body = await response.text();
		expect(body).toContain("Client App");
		expect(body).toContain('action="/auth/github"');
		expect(body).not.toContain('name="password"');
	});

	test("names the app and the site the person goes back to", async () => {
		let response = await app.fetch(new Request(authorizeUrl(fixtures)));
		let body = await response.text();

		expect(body).toContain("<title>Sign in to Client App</title>");
		expect(body).toContain("You will go back to client.example.com once you are signed in.");
	});

	test("names no other site when signing in to this server itself", async () => {
		let redirected = await app.fetch(
			new Request(`${ORIGIN}${routes.authorize.index.href()}`, { redirect: "manual" }),
		);

		let response = await app.fetch(new Request(redirected.headers.get("location")!));

		expect(response.status).toBe(200);
		expect(await response.text()).not.toContain("You will go back to");
	});

	/**
	 * The bare domain redirects here, so a monitor or crawler reaches this handler with
	 * no query and is answered with the self-redirect. Such a probe enumerates nothing,
	 * and the IP-keyed budget stays whole for whoever shares its egress.
	 */
	test("spends no budget on a probe carrying no authorization request", async () => {
		app = await createTestApp({ limits: { authorize: 1 } });
		fixtures = await seed(app);

		let bare = `${ORIGIN}${routes.authorize.index.href()}`;

		expect((await app.fetch(new Request(bare, { redirect: "manual" }))).status).toBe(303);
		expect((await app.fetch(new Request(bare, { redirect: "manual" }))).status).toBe(303);
		expect(
			(await app.fetch(new Request(bare, { method: "HEAD", redirect: "manual" }))).status,
		).toBe(303);

		let response = await app.fetch(new Request(authorizeUrl(fixtures), { redirect: "manual" }));

		expect(response.status).toBe(200);
	});

	/**
	 * Naming a client is what an enumeration does, so it spends the budget from the
	 * first attempt, ahead of the lookup that would answer it.
	 */
	test("still limits a caller enumerating client ids", async () => {
		app = await createTestApp({ limits: { authorize: 1 } });
		fixtures = await seed(app);

		let first = await app.fetch(new Request(authorizeUrl(fixtures), { redirect: "manual" }));
		expect(first.status).toBe(200);

		let second = await app.fetch(
			new Request(authorizeUrl(fixtures, { client_id: "11111111-1111-4111-8111-111111111111" }), {
				redirect: "manual",
			}),
		);

		expect(second.status).toBe(429);
	});

	test("refuses a redirect_uri that is not the registered one, character for character", async () => {
		let response = await app.fetch(
			new Request(authorizeUrl(fixtures, { redirect_uri: `${REDIRECT_URI}?x=1` })),
		);

		expect(response.status).toBe(404);

		let html = await response.text();
		expect(html).toContain("Client App");
		expect(html).toContain(`${REDIRECT_URI}?x=1`);
		expect(html).not.toContain(`href="${REDIRECT_URI}`);
	});

	test("refuses an unregistered client", async () => {
		let response = await app.fetch(
			new Request(authorizeUrl(fixtures, { client_id: "11111111-1111-4111-8111-111111111111" })),
		);

		expect(response.status).toBe(404);

		let html = await response.text();
		expect(html).toContain("This sign-in link does not work");
		expect(html).toContain("11111111-1111-4111-8111-111111111111");
	});

	test("prompt=none without a session redirects with login_required and no code", async () => {
		let response = await app.fetch(
			new Request(authorizeUrl(fixtures, { prompt: "none" }), { redirect: "manual" }),
		);

		expect(response.status).toBe(303);

		let location = new URL(response.headers.get("location")!);
		expect(location.searchParams.get("error")).toBe("login_required");
		expect(location.searchParams.get("error_description")).toBe("User is not authenticated");
		expect(location.searchParams.get("state")).toBe("state-123");
		expect(location.searchParams.get("iss")).toBe(WELL_KNOWN.issuer);
		expect(location.searchParams.get("code")).toBeNull();
	});

	test("prompt=none with a session performs SSO", async () => {
		await signIn(app, fixtures);
		expect(await codeFrom({ prompt: "none" })).toBeTruthy();
	});

	test("prompt=login skips SSO and asks for credentials again", async () => {
		await signIn(app, fixtures);

		let response = await app.fetch(new Request(authorizeUrl(fixtures, { prompt: "login" })));

		expect(response.status).toBe(200);
		expect(await response.text()).toContain('action="/auth/github"');
	});

	test("prompt=login and prompt=create together ask for credentials again", async () => {
		await signIn(app, fixtures);

		let response = await app.fetch(new Request(authorizeUrl(fixtures, { prompt: "login create" })));

		expect(response.status).toBe(200);
		expect(await response.text()).toContain('name="password"');
	});

	test("prompt=create renders the registration fields", async () => {
		let response = await app.fetch(new Request(authorizeUrl(fixtures, { prompt: "create" })));

		let body = await response.text();
		expect(body).toContain('name="name"');
		expect(body).toContain('name="username"');
		expect(body).toContain('name="email"');
		expect(body).toContain('name="password"');
	});

	test("marks the provider sign-in form as a document submission", async () => {
		let response = await app.fetch(new Request(authorizeUrl(fixtures)));
		let body = await response.text();

		let form = body.match(
			new RegExp(`<form[^>]*action="${routes.auth.provider.href({ provider: "github" })}"[^>]*>`),
		);
		expect(form?.[0]).toContain("data-rmx-document");
	});

	test("marks the credential sign-in form as a document submission", async () => {
		let response = await app.fetch(new Request(authorizeUrl(fixtures, { prompt: "create" })));
		let body = await response.text();

		let form = body.match(new RegExp(`<form[^>]*action="${routes.authorize.action.href()}"[^>]*>`));
		expect(form?.[0]).toContain("data-rmx-document");
	});

	test("prompt=consent and prompt=select_account still perform SSO", async () => {
		await signIn(app, fixtures);

		expect(await codeFrom({ prompt: "consent" })).toBeTruthy();
		expect(await codeFrom({ prompt: "select_account" })).toBeTruthy();
	});

	test("response_mode=form_post returns a self-submitting form instead of a redirect", async () => {
		await signIn(app, fixtures);

		let response = await app.fetch(
			new Request(authorizeUrl(fixtures, { response_mode: "form_post" })),
		);

		expect(response.status).toBe(200);
		expect(response.headers.get("cache-control")).toBe("no-store");
		expect(response.headers.get("pragma")).toBe("no-cache");

		let body = await response.text();
		expect(body).toContain(`action="${REDIRECT_URI}"`);
		expect(body).toContain('name="code"');
		expect(body).toMatch(new RegExp(`name="iss"[^>]*value="${WELL_KNOWN.issuer}"`));
		expect(body).toContain("document.forms[0].submit()");
	});

	test("response_mode=form_post admits its submit script by the response's CSP nonce", async () => {
		await signIn(app, fixtures);

		let response = await app.fetch(
			new Request(authorizeUrl(fixtures, { response_mode: "form_post" })),
		);

		let nonce = /<script nonce="([^"]+)">/.exec(await response.text())?.[1];
		expect(nonce).toBeDefined();
		expect(response.headers.get("content-security-policy-report-only")).toContain(
			`'nonce-${nonce}'`,
		);
	});

	test("response_mode=fragment puts the parameters in the hash, not the query", async () => {
		await signIn(app, fixtures);

		let response = await app.fetch(
			new Request(authorizeUrl(fixtures, { response_mode: "fragment" }), { redirect: "manual" }),
		);

		let location = new URL(response.headers.get("location")!);
		expect(location.search).toBe("");
		expect(new URLSearchParams(location.hash.slice(1)).get("code")).toBeTruthy();
		expect(new URLSearchParams(location.hash.slice(1)).get("iss")).toBe(WELL_KNOWN.issuer);
	});

	test("an unsupported code_challenge_method is an error redirect, not a silent downgrade", async () => {
		let response = await app.fetch(
			new Request(
				authorizeUrl(fixtures, { code_challenge: "abc", code_challenge_method: "S512" }),
				{
					redirect: "manual",
				},
			),
		);

		let location = new URL(response.headers.get("location")!);
		expect(location.searchParams.get("error")).toBe("invalid_request");
		expect(location.searchParams.get("code")).toBeNull();
	});

	test("a request with no OAuth parameters self-redirects with the server's own client", async () => {
		let response = await app.fetch(
			new Request(`${ORIGIN}${routes.authorize.index.href()}`, { redirect: "manual" }),
		);

		expect(response.status).toBe(303);

		let location = new URL(response.headers.get("location")!);
		expect(location.pathname).toBe(routes.authorize.index.href());
		expect(location.searchParams.get("response_type")).toBe("code");
		expect(location.searchParams.get("client_id")).toBe(AUTH_SERVER_CLIENT_ID);
		expect(location.searchParams.get("redirect_uri")).toBe(`${ORIGIN}/auth/callback`);
		expect(location.searchParams.get("state")).toBeTruthy();
	});

	test("a signed-in visitor with no OAuth parameters goes to their account", async () => {
		await signIn(app, fixtures);

		let response = await app.fetch(
			new Request(`${ORIGIN}${routes.authorize.index.href()}`, { redirect: "manual" }),
		);

		expect(response.status).toBe(303);
		expect(response.headers.get("location")).toBe(routes.account.sessions.index.href());
	});
});

describe("POST /authorize", () => {
	test("refuses a submission with no authorization request parked in the session", async () => {
		let response = await submitSignIn(app);

		expect(response.status).toBe(400);
		expect(await response.json()).toEqual({ message: "Invalid request" });
	});

	test("re-renders the page with the reason when the password is wrong", async () => {
		await app.fetch(new Request(authorizeUrl(fixtures)));

		let response = await app.fetch(
			new Request(`${ORIGIN}${routes.authorize.action.href()}`, {
				method: "POST",
				headers: { "content-type": "application/x-www-form-urlencoded" },
				body: new URLSearchParams({
					email: "jane@example.com",
					password: "not-the-password",
					name: "Jane Doe",
					username: "jane",
				}),
			}),
		);

		expect(response.status).toBe(200);
		expect(await response.text()).toContain(en.authorize.errors.accessDenied);
	});

	test("an existing subject signs in and is answered with a code", async () => {
		await app.fetch(new Request(authorizeUrl(fixtures)));

		let response = await submitSignIn(app);
		let location = new URL(response.headers.get("location")!);

		expect(response.status).toBe(303);
		expect(`${location.origin}${location.pathname}`).toBe(REDIRECT_URI);
		expect(location.searchParams.get("code")).toBeTruthy();
	});

	test("an unknown email registers the subject and is answered with a code", async () => {
		await app.fetch(new Request(authorizeUrl(fixtures, { prompt: "create" })));

		let response = await register();

		expect(response.status).toBe(303);
		expect(await app.models.subjects.findByEmail(NEW_EMAIL)).not.toBeNull();

		let location = new URL(response.headers.get("location")!);
		expect(`${location.origin}${location.pathname}`).toBe(REDIRECT_URI);
		expect(location.searchParams.get("code")).toBeTruthy();
	});

	/**
	 * Regression: the sign-in path admits only verified credentials, so registration
	 * stamps `verified_at` on the credential it writes and the account it just created
	 * can authenticate straight away.
	 */
	test("a freshly registered account signs in again with the same password", async () => {
		await app.fetch(new Request(authorizeUrl(fixtures, { prompt: "create" })));
		await register();

		await app.fetch(new Request(authorizeUrl(fixtures, { prompt: "login" })));
		let response = await register();

		expect(response.status).toBe(303);

		let location = new URL(response.headers.get("location")!);
		expect(location.searchParams.get("code")).toBeTruthy();
	});

	/**
	 * The page shows the locale copy, while the engine's own `missing_validation`
	 * description stays an internal diagnostic.
	 */
	test("signs a registered subject in from an address padded with spaces", async () => {
		await app.fetch(new Request(authorizeUrl(fixtures)));

		let response = await app.fetch(
			new Request(`${ORIGIN}${routes.authorize.action.href()}`, {
				method: "POST",
				headers: { "content-type": "application/x-www-form-urlencoded" },
				redirect: "manual",
				body: new URLSearchParams({
					email: "  jane@example.com ",
					password: PASSWORD,
					name: "Jane Doe",
					username: "jane",
				}),
			}),
		);

		expect(response.status).toBe(303);
		expect(new URL(response.headers.get("location")!).searchParams.get("code")).toBeTruthy();
	});

	/**
	 * Subjects are matched on the stored address exactly, so a registration keeps the
	 * address as typed: an account registered as `Jane.Doe@…` is still found by it.
	 */
	test("registers the address as typed, so the same keystrokes find it again", async () => {
		await app.fetch(new Request(authorizeUrl(fixtures, { prompt: "create" })));

		let response = await register({ email: " Newcomer@Example.com " });

		expect(response.status).toBe(303);
		expect(await app.models.subjects.findByEmail("Newcomer@Example.com")).not.toBeNull();
	});

	test("refuses to register an address with a trailing-dot domain", async () => {
		await app.fetch(new Request(authorizeUrl(fixtures, { prompt: "create" })));

		let response = await register({ email: `${NEW_EMAIL}.` });

		expect(response.status).toBe(400);
		expect(await app.models.subjects.findByEmail(`${NEW_EMAIL}.`)).toBeNull();
	});

	test("refuses to register a password shorter than eight characters, saying so", async () => {
		await app.fetch(new Request(authorizeUrl(fixtures, { prompt: "create" })));

		let response = await register({ password: "short" });

		expect(response.status).toBe(200);
		expect(await response.text()).toContain("Use at least 8 characters.");
		expect(await app.models.subjects.findByEmail(NEW_EMAIL)).toBeNull();
	});

	test("refuses to register a breached password, saying why", async () => {
		await app.fetch(new Request(authorizeUrl(fixtures, { prompt: "create" })));

		let response = await register({ password: BREACHED_PASSWORD });

		expect(response.status).toBe(200);
		expect(await response.text()).toContain(en.password.policy.breached);
		expect(await app.models.subjects.findByEmail(NEW_EMAIL)).toBeNull();
	});

	test("refuses to register a password containing the username", async () => {
		await app.fetch(new Request(authorizeUrl(fixtures, { prompt: "create" })));

		let response = await register({ password: "newcomer-forever" });

		expect(response.status).toBe(200);
		expect(await response.text()).toContain("contain your email address or username");
		expect(await app.models.subjects.findByEmail(NEW_EMAIL)).toBeNull();
	});

	test("registers when the breach lookup is down, since every local rule passed", async () => {
		server.use(pwnedPasswordsUnavailable());
		await app.fetch(new Request(authorizeUrl(fixtures, { prompt: "create" })));

		let response = await register();

		expect(response.status).toBe(303);
		expect(await app.models.subjects.findByEmail(NEW_EMAIL)).not.toBeNull();
	});

	test("refuses a registered subject whose credential was never verified", async () => {
		let subject = unwrap(
			await app.models.subjects.create({
				email_address: "github@example.com",
				display_name: "Git Hub",
				username: "githubber",
				avatar: "https://example.com/gh.png",
			}),
		);

		let hash = await password.hash("a-password-somebody-else-chose");
		if (isFailure(hash)) throw new Error("Could not hash the password");
		unwrap(
			await app.models.credentials.create({
				subject_id: subject.id,
				password_hash: hash.data,
				verified_at: null,
			}),
		);

		await app.fetch(new Request(authorizeUrl(fixtures)));

		let response = await app.fetch(
			new Request(`${ORIGIN}${routes.authorize.action.href()}`, {
				method: "POST",
				headers: { "content-type": "application/x-www-form-urlencoded" },
				body: new URLSearchParams({
					email: "github@example.com",
					password: "a-password-somebody-else-chose",
					name: "Git Hub",
					username: "githubber",
				}),
			}),
		);

		expect(response.status).toBe(200);

		let body = await response.text();
		expect(body).toContain(en.authorize.errors.missingValidation);
		expect(body).not.toContain("Verify your email address.");
	});
});

describe("the authorization code flow", () => {
	test("with PKCE: the code redeems with the matching verifier", async () => {
		await signIn(app, fixtures);

		let code = await codeFrom({
			code_challenge: await challengeFor(CODE_VERIFIER),
			code_challenge_method: "S256",
			scope: "openid offline_access",
		});

		let response = await exchangeCode(app, fixtures, { code, code_verifier: CODE_VERIFIER });

		expect(response.status).toBe(200);

		let tokens = (await response.json()) as Record<string, unknown>;
		expect(tokens.token_type).toBe("Bearer");
		expect(typeof tokens.access_token).toBe("string");
		expect(typeof tokens.id_token).toBe("string");
		expect(typeof tokens.refresh_token).toBe("string");
	});

	test("with PKCE: the code is refused without a verifier", async () => {
		await signIn(app, fixtures);

		let code = await codeFrom({
			code_challenge: await challengeFor(CODE_VERIFIER),
			code_challenge_method: "S256",
		});

		let response = await exchangeCode(app, fixtures, { code });

		expect(response.status).toBe(400);
		expect(await response.json()).toEqual({
			error: "invalid_request",
			error_description: "Missing code_verifier",
		});
	});

	test("with PKCE: the code is refused with the wrong verifier", async () => {
		await signIn(app, fixtures);

		let code = await codeFrom({
			code_challenge: await challengeFor(CODE_VERIFIER),
			code_challenge_method: "S256",
		});

		let response = await exchangeCode(app, fixtures, {
			code,
			code_verifier: "not-the-verifier-that-was-committed-to",
		});

		expect(response.status).toBe(400);
		expect(await response.json()).toMatchObject({ error: "invalid_grant" });
	});

	test("with PKCE: a plain challenge is honored when the client asks for it", async () => {
		await signIn(app, fixtures);

		let code = await codeFrom({
			code_challenge: CODE_VERIFIER,
			code_challenge_method: "plain",
		});

		expect((await exchangeCode(app, fixtures, { code })).status).toBe(400);
		expect(
			(await exchangeCode(app, fixtures, { code: await plainCode(), code_verifier: CODE_VERIFIER }))
				.status,
		).toBe(200);
	});

	/**
	 * The first request is parked with no session, so the challenge reaches the exchange
	 * only through the session; the verifier-less redemption two requests later failing
	 * is what proves it arrived.
	 */
	test("with PKCE: the challenge survives the sign-in round trip through the session", async () => {
		await app.fetch(
			new Request(
				authorizeUrl(fixtures, {
					code_challenge: await challengeFor(CODE_VERIFIER),
					code_challenge_method: "S256",
				}),
			),
		);

		let login = await submitSignIn(app);
		let code = new URL(login.headers.get("location")!).searchParams.get("code")!;

		expect((await exchangeCode(app, fixtures, { code })).status).toBe(400);
	});

	test("without PKCE: the code redeems with no verifier at all", async () => {
		await signIn(app, fixtures);

		let response = await exchangeCode(app, fixtures, { code: await codeFrom() });

		expect(response.status).toBe(200);
		expect(typeof ((await response.json()) as Record<string, unknown>).access_token).toBe("string");
	});

	test("a code is single-use: replaying it is invalid_grant", async () => {
		await signIn(app, fixtures);

		let code = await codeFrom();
		expect((await exchangeCode(app, fixtures, { code })).status).toBe(200);

		let replay = await exchangeCode(app, fixtures, { code });
		expect(replay.status).toBe(400);
		expect(await replay.json()).toMatchObject({ error: "invalid_grant" });
	});

	/** Expiry is the KV entry disappearing, which is what deleting the key models. */
	test("an expired code is invalid_grant", async () => {
		await signIn(app, fixtures);

		let code = await codeFrom();
		await app.kv.delete(`authz-code:${code}`);

		expect((await exchangeCode(app, fixtures, { code })).status).toBe(400);
	});

	/** RFC 6749 §4.1.3: naming another address the same client registered is still a mismatch. */
	test("a client signs in at any address it registered, each code bound to its own", async () => {
		let local = "http://localhost:3000/callback";
		unwrap(await app.models.clients.edit(fixtures.clientId, { additional_redirect_uris: [local] }));
		await signIn(app, fixtures);

		let crossed = await exchangeCode(app, fixtures, {
			code: await codeFrom({ redirect_uri: local }),
		});
		expect(crossed.status).toBe(400);
		expect(await crossed.json()).toMatchObject({ error: "invalid_grant" });

		let matched = await exchangeCode(app, fixtures, {
			code: await codeFrom({ redirect_uri: local }),
			redirect_uri: local,
		});
		expect(matched.status).toBe(200);
	});

	test("a code cannot be redeemed against a different redirect_uri", async () => {
		await signIn(app, fixtures);

		let response = await app.fetch(
			new Request(`${ORIGIN}${routes.oauth.token.href()}`, {
				method: "POST",
				headers: { "content-type": "application/x-www-form-urlencoded" },
				body: new URLSearchParams({
					grant_type: "authorization_code",
					code: await codeFrom(),
					redirect_uri: "https://evil.example.com/callback",
					client_id: fixtures.clientId,
					client_secret: fixtures.clientSecret,
				}),
			}),
		);

		expect(response.status).toBe(400);
	});
});

/** Issues a fresh `plain`-challenge code, since the previous one was just consumed. */
async function plainCode(): Promise<string> {
	return await codeFrom({ code_challenge: CODE_VERIFIER, code_challenge_method: "plain" });
}

describe("a scope this server does not support", () => {
	/**
	 * A narrowed request leaves a record naming what came off it, so a client asking for a
	 * capability this server never had is diagnosable here rather than only downstream,
	 * where it surfaces as the capability quietly missing.
	 */
	test("is recorded with the value that was dropped", async () => {
		let [, record] = await withLog(
			async () =>
				await app.fetch(
					new Request(authorizeUrl(fixtures, { scope: "openid nonsense" }), {
						redirect: "manual",
					}),
				),
		);

		expect(notesOf(record)).toContainEqual(
			expect.objectContaining({
				level: "info",
				name: "oidc.authorize.scope_ignored",
				ignored: "nonsense",
			}),
		);
	});
});
