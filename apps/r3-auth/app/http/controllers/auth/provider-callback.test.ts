/**
 * Router-level tests of GitHub sign-in: the redirect that starts it, the first sign-in
 * that provisions a subject, connection and billing customer, the returning sign-in
 * that reuses them, the sign-in that completes when the billing mirror fails, the
 * rollback when the connection cannot be written, and the errors reported back to the
 * relying party. GitHub is intercepted with MSW, so the real provider requests run.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { MemoryBilling } from "@sdxc/billing/providers/memory";
import { unwrap } from "@sdxc/result";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { rawSql } from "remix/data-table";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";

import type { TestApp } from "~/app/test/http";
import type { Fixtures } from "~/app/test/seed";

import { createTestApp } from "~/app/test/http";
import { withLog } from "~/app/test/logs";
import { postForm, skipHeldSteps } from "~/app/test/passkeys";
import { pwnedPasswords } from "~/app/test/pwned-passwords";
import { authorizeUrl, ORIGIN, REDIRECT_URI, seed } from "~/app/test/seed";
import { requireTwoStep } from "~/app/test/two-step";
import { connections, subjects } from "~/database/schema";
import routes from "~/routes/web";

const TOKEN_ENDPOINT = "https://github.com/login/oauth/access_token";
const USER_ENDPOINT = "https://api.github.com/user";
const EMAILS_ENDPOINT = "https://api.github.com/user/emails";

const GITHUB_PROFILE = {
	id: 4242,
	node_id: "MDQ6VXNlcjQyNDI=",
	login: "octo-jane",
	name: "Octo Jane",
	email: "octo-jane@example.com",
	avatar_url: "https://avatars.example.com/octo-jane.png",
};

let server = setupServer();

interface GitHubEmailEntry {
	email: string;
	primary: boolean;
	verified: boolean;
}

const VERIFIED_EMAILS: GitHubEmailEntry[] = [
	{ email: GITHUB_PROFILE.email, primary: true, verified: true },
];

/**
 * Answers the token exchange, the profile fetch and the address list. The list is a
 * parameter because GitHub publishes there whether an address is verified, and what
 * this server records for a new subject follows from it.
 *
 * @param emails - The list, or `null` to answer the endpoint with a server error.
 */
function respondWithProfile(
	profile: Record<string, unknown> = GITHUB_PROFILE,
	emails: GitHubEmailEntry[] | null = VERIFIED_EMAILS,
) {
	server.use(
		http.post(TOKEN_ENDPOINT, () =>
			HttpResponse.json({ access_token: "gho_test", token_type: "bearer" }),
		),
		http.get(USER_ENDPOINT, () => HttpResponse.json(profile)),
		http.get(EMAILS_ENDPOINT, () =>
			emails === null ? new HttpResponse(null, { status: 500 }) : HttpResponse.json(emails),
		),
	);
}

/** A billing platform that is down, for the tests about a sign-in outliving a billing outage. */
function unavailableBilling() {
	return new MemoryBilling({ faults: { customers: "unknown" } });
}

/**
 * Makes every insert into `connections` fail, so the compensation that removes the
 * subject behind an unwritable connection runs against the real database. A trigger
 * keeps reads working, so the flow reaches the insert exactly the way a request does.
 */
async function refuseConnectionWrites(db: TestApp["db"]): Promise<void> {
	await db.exec(
		rawSql(
			"CREATE TRIGGER refuse_connection_insert BEFORE INSERT ON connections BEGIN SELECT RAISE(ABORT, 'connections is unavailable'); END",
		),
	);
}

let app: TestApp;
let fixtures: Fixtures;

/**
 * Parks an authorization request and starts the GitHub flow.
 *
 * @param extra - Parameters to add to the authorization request, such as `response_mode`.
 * @returns The `state` GitHub is expected to hand back on the callback.
 */
async function startFlow(extra: Record<string, string> = {}): Promise<string> {
	await app.fetch(new Request(authorizeUrl(fixtures, extra)));

	let response = await app.fetch(
		new Request(`${ORIGIN}${routes.auth.provider.href({ provider: "github" })}`, {
			method: "POST",
			redirect: "manual",
			headers: { "content-type": "application/x-www-form-urlencoded" },
			body: "",
		}),
	);

	let location = response.headers.get("location");
	if (!location) throw new Error(`Expected a redirect to GitHub, got ${response.status}`);

	let state = new URL(location).searchParams.get("state");
	if (!state) throw new Error("The provider redirect carried no state");

	return state;
}

async function finishFlow(params: Record<string, string>): Promise<Response> {
	let url = new URL(routes.auth.providerCallback.href({ provider: "github" }), ORIGIN);
	for (let [key, value] of Object.entries(params)) url.searchParams.set(key, value);

	return await skipHeldSteps(app, await app.fetch(new Request(url, { redirect: "manual" })));
}

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

beforeEach(async () => {
	app = await createTestApp();
	fixtures = await seed(app);
});

describe("POST /auth/:provider", () => {
	test("redirects to GitHub with the registered callback and a PKCE challenge", async () => {
		let response = await app.fetch(
			new Request(`${ORIGIN}${routes.auth.provider.href({ provider: "github" })}`, {
				method: "POST",
				redirect: "manual",
				headers: { "content-type": "application/x-www-form-urlencoded" },
				body: "",
			}),
		);

		let location = new URL(response.headers.get("location")!);

		expect(location.origin + location.pathname).toBe("https://github.com/login/oauth/authorize");
		expect(location.searchParams.get("client_id")).toBe("test-github-client-id");
		expect(location.searchParams.get("redirect_uri")).toBe(
			`${ORIGIN}${routes.auth.providerCallback.href({ provider: "github" })}`,
		);
		expect(location.searchParams.get("scope")).toBe("read:user user:email");
		expect(location.searchParams.get("state")).toBeTruthy();
		expect(location.searchParams.get("code_challenge_method")).toBe("S256");
	});

	test("sends an unknown provider back to the authorization endpoint", async () => {
		let response = await app.fetch(
			new Request(`${ORIGIN}${routes.auth.provider.href({ provider: "gitlab" })}`, {
				method: "POST",
				redirect: "manual",
				headers: { "content-type": "application/x-www-form-urlencoded" },
				body: "",
			}),
		);

		expect(response.status).toBe(303);
		expect(response.headers.get("location")).toBe(routes.authorize.href());
	});
});

describe("GET /auth/:provider/callback", () => {
	/**
	 * The connection is keyed by GitHub's node id, the identifier every connection this
	 * database already holds was written under.
	 */
	test("provisions the subject, the connection and the customer on a first sign-in", async () => {
		respondWithProfile();
		let state = await startFlow();

		let response = await finishFlow({ code: "gh-code", state });

		expect(response.status).toBe(303);

		let location = new URL(response.headers.get("location")!);
		expect(`${location.origin}${location.pathname}`).toBe(REDIRECT_URI);
		expect(location.searchParams.get("code")).toBeTruthy();
		expect(location.searchParams.get("state")).toBe("state-123");
		expect(location.searchParams.has("session_state")).toBe(false);

		let subject = await app.db.findOne(subjects, {
			where: { email_address: GITHUB_PROFILE.email },
		});
		expect(subject?.username).toBe(GITHUB_PROFILE.login);
		expect(subject?.display_name).toBe(GITHUB_PROFILE.name);
		expect(subject?.avatar).toBe(GITHUB_PROFILE.avatar_url);
		expect(subject?.email_verified_at).not.toBeNull();

		let connection = await app.db.findOne(connections, {
			where: { provider: "github", external_id: GITHUB_PROFILE.node_id },
		});
		expect(connection?.subject_id).toBe(subject!.id);
	});

	test("never asks for a name, since GitHub gave one", async () => {
		respondWithProfile();
		let callback = new URL(routes.auth.providerCallback.href({ provider: "github" }), ORIGIN);
		callback.searchParams.set("code", "gh-code");
		callback.searchParams.set("state", await startFlow());
		let offered = await app.fetch(new Request(callback, { redirect: "manual" }));
		expect(offered.headers.get("location")).toBe(routes.passkeyOffer.index.href());

		let response = await postForm(app, routes.passkeyOffer.action.href(), { intent: "skip" });

		expect(response.headers.get("location")).toContain(`${REDIRECT_URI}?`);
	});

	test("asks for a new account's GitHub picture to be copied, and leaves an existing one's", async () => {
		let { dispatcher } = await import("~/app/initializers/dispatcher");
		let { default: jobs } = await import("~/app/jobs");
		let enqueue = vi.spyOn(dispatcher, "enqueue").mockResolvedValue(undefined as never);
		let imports = () => enqueue.mock.calls.filter(([job]) => job === jobs.avatars.import);

		respondWithProfile();
		await finishFlow({ code: "gh-code", state: await startFlow({ prompt: "login" }) });
		let subject = await app.models.subjects.findByEmail(GITHUB_PROFILE.email);
		expect(imports().map(([, input]) => input)).toEqual([{ subjectId: subject!.id }]);

		await finishFlow({ code: "gh-code", state: await startFlow({ prompt: "login" }) });
		expect(imports()).toHaveLength(1);
		enqueue.mockRestore();
	});

	test("creates the account under a close username when GitHub's is taken, and asks", async () => {
		await app.models.subjects.update(fixtures.subjectId, { username: GITHUB_PROFILE.login });
		respondWithProfile({ ...GITHUB_PROFILE, name: null });
		let callback = new URL(routes.auth.providerCallback.href({ provider: "github" }), ORIGIN);
		callback.searchParams.set("code", "gh-code");
		callback.searchParams.set("state", await startFlow());
		await app.fetch(new Request(callback, { redirect: "manual" }));

		let response = await postForm(app, routes.passkeyOffer.action.href(), { intent: "skip" });

		expect(response.headers.get("location")).toBe(routes.onboarding.index.href());
		let subject = await app.models.subjects.findByEmail(GITHUB_PROFILE.email);
		expect(subject?.username).toMatch(/^octo-jane-[0-9a-f]{4}$/);
		expect(subject?.display_name).toBe(GITHUB_PROFILE.login);
	});

	describe("when GitHub does not verify the address", () => {
		let confirmHref = routes.connectConfirm.index.href();
		let unverified = [{ email: GITHUB_PROFILE.email, primary: true, verified: false }];

		/** Comes back from GitHub with an address it did not verify. */
		async function reachConfirm(emails: GitHubEmailEntry[] | null = unverified): Promise<Response> {
			respondWithProfile(GITHUB_PROFILE, emails);
			return await finishFlow({
				code: "gh-code",
				state: await startFlow({ prompt: "login" }),
			});
		}

		/** The codes mailed to confirm the address, oldest first. */
		function mailedCodes(): string[] {
			return app.mail.messages
				.filter((message) => message.subject.includes("is your code to continue"))
				.map((message) => message.subject.match(/[0-9]{6}/)![0]);
		}

		async function typeCode(code: string): Promise<Response> {
			return await skipHeldSteps(app, await postForm(app, confirmHref, { intent: "verify", code }));
		}

		afterEach(() => vi.useRealTimers());

		/** GitHub releases unverified addresses too, and anyone can type one there. */
		test.each([
			["reports it unverified", unverified],
			["does not list it", [{ email: "someone-else@example.com", primary: true, verified: true }]],
			["cannot be asked", null],
		])("asks for a code from the inbox first when GitHub %s", async (_case, emails) => {
			let response = await reachConfirm(emails);

			expect(response.headers.get("location")).toBe(confirmHref);
			expect(mailedCodes()).toHaveLength(1);
			expect(app.mail.messages.at(-1)?.to).toEqual([{ email: GITHUB_PROFILE.email }]);
			expect(await app.models.subjects.findByEmail(GITHUB_PROFILE.email)).toBeNull();
			expect(await app.db.count(connections)).toBe(0);
		});

		test("creates the account once the code is typed, asking for nothing else", async () => {
			await reachConfirm();

			let response = await typeCode(mailedCodes()[0]!);

			expect(response.headers.get("location")).toContain(`${REDIRECT_URI}?`);
			let subject = await app.models.subjects.findByEmail(GITHUB_PROFILE.email);
			expect(subject?.email_verified_at).not.toBeNull();
			expect(subject?.display_name).toBe(GITHUB_PROFILE.name);
			let [connection] = await app.models.connections.findBySubjectId(subject!.id);
			expect(connection?.account_name).toBe(GITHUB_PROFILE.login);
		});

		test("connects the account that already has the address", async () => {
			respondWithProfile({ ...GITHUB_PROFILE, email: "jane@example.com" }, [
				{ email: "jane@example.com", primary: true, verified: false },
			]);
			await finishFlow({ code: "gh-code", state: await startFlow({ prompt: "login" }) });

			let response = await typeCode(mailedCodes()[0]!);

			expect(response.headers.get("location")).toContain(`${REDIRECT_URI}?`);
			expect(await app.models.connections.findBySubjectId(fixtures.subjectId)).toHaveLength(1);
			expect(await app.db.count(subjects)).toBe(1);
		});

		test("connects nothing to an account with an authenticator, and still signs in", async () => {
			unwrap(
				await app.models.authenticators.create({
					subject_id: fixtures.subjectId,
					sealed_secret: "sealed",
					last_used_step: 0,
					last_used_at: 0,
				}),
			);
			respondWithProfile({ ...GITHUB_PROFILE, email: "jane@example.com" }, [
				{ email: "jane@example.com", primary: true, verified: false },
			]);
			await finishFlow({ code: "gh-code", state: await startFlow({ prompt: "login" }) });

			let response = await typeCode(mailedCodes()[0]!);

			expect(response.headers.get("location")).toContain(`${REDIRECT_URI}?`);
			expect(await app.db.count(connections)).toBe(0);
		});

		test("stays on the code when it is wrong, with the reason under the field", async () => {
			await reachConfirm();
			let code = mailedCodes()[0]!;

			let refused = await typeCode(code === "000000" ? "000001" : "000000");

			expect(refused.status).toBe(400);
			expect(await refused.text()).toMatch(/data-field-error/);
			expect(await app.db.count(connections)).toBe(0);
		});

		test("sends no second code while the first still works", async () => {
			await reachConfirm();
			await reachConfirm();
			await postForm(app, confirmHref, { intent: "send" });

			expect(mailedCodes()).toHaveLength(1);
			let page = await (await app.fetch(new Request(`${ORIGIN}${confirmHref}`))).text();
			expect(page).toContain("Type the 6-digit code we sent to");
			expect(page).not.toContain("Send a new code");
		});

		test("offers and sends another once the first expired", async () => {
			vi.useFakeTimers({ toFake: ["Date"] });
			await reachConfirm();
			vi.setSystemTime(Date.now() + 11 * 60_000);

			let page = await (await app.fetch(new Request(`${ORIGIN}${confirmHref}`))).text();
			expect(page).toContain("Send a new code");
			await postForm(app, confirmHref, { intent: "send" });

			expect(mailedCodes()).toHaveLength(2);
			expect((await typeCode(mailedCodes()[1]!)).headers.get("location")).toContain(REDIRECT_URI);
		});

		test("offers another once wrong codes used the first up", async () => {
			await reachConfirm();
			let code = mailedCodes()[0]!;
			let wrong = code === "000000" ? "000001" : "000000";
			let last: Response | undefined;
			for (let attempt = 0; attempt < 5; attempt++) last = await typeCode(wrong);

			expect(await last!.text()).toContain("Send a new code");
			expect((await typeCode(code)).status).not.toBe(303);
		});

		test("takes no code in a browser that did not come from GitHub", async () => {
			await reachConfirm();
			let code = mailedCodes()[0]!;
			app.resetCookies();
			await app.fetch(new Request(authorizeUrl(fixtures)));

			await typeCode(code);

			expect(await app.db.count(connections)).toBe(0);
		});

		test("refuses a GitHub account that gives no address", async () => {
			respondWithProfile({ ...GITHUB_PROFILE, email: null }, []);

			let response = await finishFlow({ code: "gh-code", state: await startFlow() });

			let location = new URL(response.headers.get("location")!);
			expect(location.searchParams.get("error")).toBe("access_denied");
		});
	});

	test("verifies an address GitHub reports under a different case", async () => {
		respondWithProfile(GITHUB_PROFILE, [
			{ email: GITHUB_PROFILE.email.toUpperCase(), primary: true, verified: true },
		]);

		await finishFlow({ code: "gh-code", state: await startFlow() });

		let subject = await app.db.findOne(subjects, {
			where: { email_address: GITHUB_PROFILE.email },
		});
		expect(subject?.email_verified_at).not.toBeNull();
	});

	test("sets only cookies no other site receives", async () => {
		respondWithProfile();
		let state = await startFlow();

		let response = await finishFlow({ code: "gh-code", state });
		let cookies = response.headers.getSetCookie();

		expect(cookies.some((value) => value.startsWith("op_browser_state="))).toBe(false);
		expect(cookies.some((value) => /SameSite=None/i.test(value))).toBe(false);
	});

	test("stops at the second step for an app that requires one", async () => {
		await requireTwoStep(app, fixtures);
		respondWithProfile();

		let response = await finishFlow({ code: "gh-code", state: await startFlow() });

		expect(response.headers.get("location")).toBe(routes.twoStep.index.href());
		expect(await app.models.sessions.query().count()).toBe(0);
	});

	test("reuses the subject on a returning sign-in instead of creating another", async () => {
		respondWithProfile();
		await finishFlow({ code: "gh-code", state: await startFlow() });

		let first = await app.db.findOne(subjects, {
			where: { email_address: GITHUB_PROFILE.email },
		});

		respondWithProfile();
		let response = await finishFlow({
			code: "gh-code-2",
			state: await startFlow({ prompt: "login" }),
		});

		expect(response.status).toBe(303);
		expect(await app.db.count(subjects, { where: { email_address: GITHUB_PROFILE.email } })).toBe(
			1,
		);
		expect(await app.db.count(connections)).toBe(1);

		let again = await app.db.findOne(subjects, {
			where: { email_address: GITHUB_PROFILE.email },
		});
		expect(again?.id).toBe(first!.id);
	});

	test("reports a declined authorization to the relying party as access_denied", async () => {
		let state = await startFlow();

		let response = await finishFlow({
			error: "access_denied",
			error_description: "The user denied the request",
			state,
		});

		expect(response.status).toBe(303);

		let location = new URL(response.headers.get("location")!);
		expect(`${location.origin}${location.pathname}`).toBe(REDIRECT_URI);
		expect(location.searchParams.get("error")).toBe("access_denied");
		expect(location.searchParams.get("error_description")).toBe("The user denied the request");
		expect(location.searchParams.get("state")).toBe("state-123");
		expect(location.searchParams.get("iss")).toBe("auth.sergiodxa.com");
		expect(location.searchParams.get("code")).toBeNull();
	});

	test("reports a mismatched state as server_error without leaking why", async () => {
		respondWithProfile();
		await startFlow();

		let response = await finishFlow({ code: "gh-code", state: "not-the-stored-state" });

		let location = new URL(response.headers.get("location")!);
		expect(location.searchParams.get("error")).toBe("server_error");
		expect(location.searchParams.get("error_description")).toBe(
			"GitHub sign-in could not be completed",
		);
	});

	describe("for an address that already has an account", () => {
		/** Signs in at GitHub as someone whose address is the seeded account's. */
		async function signInAsJane(): Promise<URL> {
			respondWithProfile({ ...GITHUB_PROFILE, email: "Jane@example.com" }, [
				{ email: "jane@example.com", primary: true, verified: true },
			]);
			let response = await finishFlow({
				code: "gh-code",
				state: await startFlow({ prompt: "login" }),
			});
			return new URL(response.headers.get("location")!);
		}

		async function unproveJane(): Promise<void> {
			unwrap(await app.models.subjects.update(fixtures.subjectId, { email_verified_at: null }));
		}

		test("connects GitHub to it when GitHub verified the address, and says so by email", async () => {
			let location = await signInAsJane();

			expect(location.searchParams.get("code")).toBeTruthy();
			let connected = await app.models.connections.findBySubjectId(fixtures.subjectId);
			expect(connected.map((row) => row.provider)).toEqual(["github"]);
			expect(await app.db.count(subjects)).toBe(1);
			expect(app.mail.messages.map((message) => message.subject)).toContain(
				"GitHub is connected to your account",
			);
		});

		test("connects it once, so a returning sign-in sends no second notice", async () => {
			await signInAsJane();
			app.mail.clear();

			expect((await signInAsJane()).searchParams.get("code")).toBeTruthy();

			expect(await app.db.count(connections)).toBe(1);
			expect(app.mail.messages.map((message) => message.subject)).not.toContain(
				"GitHub is connected to your account",
			);
		});

		test("marks an address nothing had proved before as verified", async () => {
			await unproveJane();

			expect((await signInAsJane()).searchParams.get("code")).toBeTruthy();

			let jane = await app.models.subjects.find(fixtures.subjectId);
			expect(jane?.email_verified_at).not.toBeNull();
		});

		test("marks it on a later sign-in, for an account connected before GitHub verified it", async () => {
			await signInAsJane();
			await unproveJane();

			await signInAsJane();

			let jane = await app.models.subjects.find(fixtures.subjectId);
			expect(jane?.email_verified_at).not.toBeNull();
		});

		/** Whoever connected the first one never proved the address, so GitHub's word is not enough. */
		test("asks for a code before entering an unproved account someone can already sign in to", async () => {
			await unproveJane();
			unwrap(
				await app.models.connections.create({
					provider: "github",
					external_id: "someone-else",
					subject_id: fixtures.subjectId,
				}),
			);

			respondWithProfile({ ...GITHUB_PROFILE, email: "jane@example.com" }, [
				{ email: "jane@example.com", primary: true, verified: true },
			]);
			let asked = await finishFlow({
				code: "gh-code",
				state: await startFlow({ prompt: "login" }),
			});
			expect(asked.headers.get("location")).toBe(routes.connectConfirm.index.href());
			expect(await app.db.count(connections)).toBe(1);

			let code = app.mail.messages.at(-1)!.subject.match(/[0-9]{6}/)![0];
			await postForm(app, routes.connectConfirm.action.href(), { intent: "verify", code });

			expect(await app.db.count(connections)).toBe(2);
			let jane = await app.models.subjects.find(fixtures.subjectId);
			expect(jane?.email_verified_at).not.toBeNull();
		});

		test("connects nothing to an account with an authenticator", async () => {
			unwrap(
				await app.models.authenticators.create({
					subject_id: fixtures.subjectId,
					sealed_secret: "sealed",
					last_used_step: 0,
					last_used_at: 0,
				}),
			);

			expect((await signInAsJane()).searchParams.get("code")).toBeTruthy();

			expect(await app.db.count(connections)).toBe(0);
		});
	});

	describe("adding a password after it", () => {
		let confirmHref = routes.passwordConfirm.index.href();
		let newPassword = { password: "a-brand-new-password" };

		/** Signs a new person in through GitHub, stopping at the offer. */
		async function reachOffer(): Promise<void> {
			server.use(pwnedPasswords());
			respondWithProfile();
			let url = new URL(routes.auth.providerCallback.href({ provider: "github" }), ORIGIN);
			url.searchParams.set("code", "gh-code");
			url.searchParams.set("state", await startFlow());
			let response = await app.fetch(new Request(url, { redirect: "manual" }));
			expect(response.headers.get("location")).toBe(routes.passkeyOffer.index.href());
		}

		async function savePassword(): Promise<Response> {
			return await postForm(app, routes.passwordOffer.action.href(), newPassword);
		}

		/** The password stored for the person who signed in, or `null`. */
		async function storedPassword() {
			let subject = await app.models.subjects.findByEmail(GITHUB_PROFILE.email);
			return await app.models.credentials.findBySubjectId(subject!.id);
		}

		test("asks for a code from the inbox first, and saves nothing without it", async () => {
			await reachOffer();

			let page = await app.fetch(
				new Request(`${ORIGIN}${routes.passwordOffer.index.href()}`, { redirect: "manual" }),
			);
			expect(page.headers.get("location")).toBe(confirmHref);
			expect((await savePassword()).headers.get("location")).toBe(confirmHref);
			expect(await storedPassword()).toBeNull();
		});

		test("saves it once the mailed code is typed back", async () => {
			await reachOffer();

			await postForm(app, confirmHref, { intent: "send" });
			let message = app.mail.messages.at(-1)!;
			expect(message.to).toEqual([{ email: GITHUB_PROFILE.email }]);
			let code = message.subject.match(/[0-9]{6}/)![0];
			let confirmed = await postForm(app, confirmHref, { intent: "verify", code });

			expect(confirmed.headers.get("location")).toBe(routes.passwordOffer.index.href());
			await savePassword();
			expect(await storedPassword()).not.toBeNull();
		});

		test("stays on the code when it is wrong", async () => {
			await reachOffer();
			await postForm(app, confirmHref, { intent: "send" });
			let code = app.mail.messages.at(-1)!.subject.match(/[0-9]{6}/)![0];
			let wrong = code === "000000" ? "000001" : "000000";

			let refused = await postForm(app, confirmHref, { intent: "verify", code: wrong });

			expect(refused.status).toBe(400);
			expect((await savePassword()).headers.get("location")).toBe(confirmHref);
			expect(await storedPassword()).toBeNull();
		});

		test("does not take a code mailed for signing in", async () => {
			await reachOffer();
			await postForm(app, routes.emailCode.request.href(), { email: GITHUB_PROFILE.email });
			let code = app.mail.messages.at(-1)!.subject.match(/[0-9]{6}/)![0];

			await postForm(app, confirmHref, { intent: "verify", code });

			expect((await savePassword()).headers.get("location")).toBe(confirmHref);
		});
	});

	test("creates the billing customer and links it to the subject on a first sign-in", async () => {
		respondWithProfile();
		await finishFlow({ code: "gh-code", state: await startFlow() });

		let subject = await app.db.findOne(subjects, {
			where: { email_address: GITHUB_PROFILE.email },
		});

		let customer = await unwrap(app.billing.customers.findByEmail(GITHUB_PROFILE.email));

		expect(customer.name).toBe(GITHUB_PROFILE.name);
		expect(customer.externalId).toBe(subject!.id);
	});

	/**
	 * Sign-up charges nothing, so an authentication outlives a billing outage and keeps
	 * the account it provisioned, leaving a retry with the provisioning already done.
	 */
	test("signs the person in when the billing mirror fails, keeping the subject and the connection", async () => {
		app = await createTestApp({ billing: unavailableBilling() });
		fixtures = await seed(app);

		respondWithProfile();
		let state = await startFlow();

		let response = await finishFlow({ code: "gh-code", state });

		let location = new URL(response.headers.get("location")!);
		expect(location.searchParams.get("error")).toBeNull();
		expect(location.searchParams.get("code")).toBeTruthy();

		let subject = await app.db.findOne(subjects, {
			where: { email_address: GITHUB_PROFILE.email },
		});
		expect(subject).not.toBeNull();

		let connection = await app.db.findOne(connections, {
			where: { provider: "github", external_id: GITHUB_PROFILE.node_id },
		});
		expect(connection?.subject_id).toBe(subject!.id);
	});

	/**
	 * The record is the one place an address could travel outside the database, so the
	 * failed mirror degrades it under the subject's id and nothing else.
	 */
	test("records the failed billing mirror by subject id and never by address", async () => {
		app = await createTestApp({ billing: unavailableBilling() });
		fixtures = await seed(app);

		respondWithProfile();
		let state = await startFlow();

		let [, record] = await withLog(async () => await finishFlow({ code: "gh-code", state }));

		let subject = await app.db.findOne(subjects, {
			where: { email_address: GITHUB_PROFILE.email },
		});

		let recorded = JSON.stringify(record);

		expect(record).toMatchObject({ outcome: "degraded", "subject.id": subject!.id });
		expect(recorded).toContain("auth.provider.customer_create_failed");
		expect(recorded).not.toContain(GITHUB_PROFILE.email);
	});

	/**
	 * A subject whose connection write failed still holds the address on the unique
	 * column, so removing it leaves that address free for the next attempt.
	 */
	test("deletes the subject when the connection cannot be written", async () => {
		await refuseConnectionWrites(app.db);

		respondWithProfile();
		let state = await startFlow();

		let response = await finishFlow({ code: "gh-code", state });

		let location = new URL(response.headers.get("location")!);
		expect(location.searchParams.get("error")).toBe("server_error");

		expect(await app.db.count(subjects, { where: { email_address: GITHUB_PROFILE.email } })).toBe(
			0,
		);
		expect(await app.db.count(connections)).toBe(0);
	});

	test("refuses a callback with no authorization request parked", async () => {
		let state = await startFlow();
		app.resetCookies();

		let response = await finishFlow({ code: "gh-code", state });

		expect(response.status).toBe(400);
	});

	test("refuses an unknown provider", async () => {
		let url = new URL(routes.auth.providerCallback.href({ provider: "gitlab" }), ORIGIN);
		url.searchParams.set("code", "whatever");

		let response = await app.fetch(new Request(url, { redirect: "manual" }));

		expect(response.status).toBe(400);
	});

	test("answers in form_post mode with escaped hidden fields and no caching", async () => {
		respondWithProfile();
		let state = await startFlow({
			response_mode: "form_post",
			state: '"><script>alert(1)</script>',
		});

		let response = await finishFlow({ code: "gh-code", state });

		expect(response.status).toBe(200);
		expect(response.headers.get("cache-control")).toBe("no-store");
		expect(response.headers.get("pragma")).toBe("no-cache");

		let body = await response.text();
		expect(body).toContain(`action="${REDIRECT_URI}"`);
		expect(body).toContain('name="code"');
		expect(body).toContain("<noscript>");
		expect(body).toContain("document.forms[0].submit()");
		expect(body).not.toContain("<script>alert(1)</script>");
		expect(body).toContain("&lt;script&gt;");
	});
});
