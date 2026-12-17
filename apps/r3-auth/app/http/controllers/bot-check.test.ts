/**
 * Router-level tests of the Turnstile check on the signed-out forms that mail a typed address:
 * the first sign-in step, `/recover` and `/password/forgot`. A refusal keeps the address and
 * mails nothing, whoever it belongs to, and an outage at Cloudflare stops nobody.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { unwrap } from "@sdxc/result";
import { parse } from "@sdxc/security-headers/csp";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from "vitest";

import type { TestApp } from "~/app/test/http";
import type { Fixtures } from "~/app/test/seed";

import { needsDocumentLoad } from "~/app/services/document-load";
import { createTestApp } from "~/app/test/http";
import { postForm } from "~/app/test/passkeys";
import { authorizeUrl, EMAIL, ORIGIN, PASSWORD, seed, signIn } from "~/app/test/seed";
import {
	GOOD_TOKEN,
	OTHER_SITE_TOKEN,
	SPENT_TOKEN,
	TOKEN_FIELD,
	turnstile,
	turnstileRefusesSecret,
	turnstileUnavailable,
	UNPLACED_TOKEN,
} from "~/app/test/turnstile";
import en from "~/resources/locales/en";
import routes from "~/routes/web";

const NEW_ADDRESS = "newcomer@example.com";
const CHALLENGES = "https://challenges.cloudflare.com";

/** One form that mails a typed address, as a person reaches and sends it. */
interface CheckedForm {
	name: string;
	page: () => string;
	action: string;
	/** What the form posts beside the address and the token. */
	fields: Record<string, string>;
	/** The status an accepted submission answers with. */
	passes: number;
}

const FORMS: CheckedForm[] = [
	{
		name: "sign-in",
		page: () => authorizeUrl(fixtures, { prompt: "login" }),
		action: routes.emailCode.request.href(),
		fields: {},
		passes: 303,
	},
	{
		name: "recovery",
		page: () => `${ORIGIN}${routes.recover.index.href()}`,
		action: routes.recover.action.href(),
		fields: { intent: "send" },
		passes: 303,
	},
	{
		name: "password reset",
		page: () => `${ORIGIN}${routes.password.forgot.index.href()}`,
		action: routes.password.forgot.action.href(),
		fields: {},
		passes: 200,
	},
];

let server = setupServer();
let app: TestApp;
let fixtures: Fixtures;

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

beforeEach(async () => {
	app = await createTestApp({ botCheck: true });
	fixtures = await seed(app);
	server.use(turnstile());
});

/** Opens a page, keeping its cookies for the form on it. */
async function open(url: string): Promise<Response> {
	return await app.fetch(new Request(url, { redirect: "manual" }));
}

/** Gives an address on the first sign-in step, with the token when there is one. */
async function giveAddress(email: string, token?: string, fields: Record<string, string> = {}) {
	await open(authorizeUrl(fixtures, { prompt: "login" }));
	return await postForm(app, routes.emailCode.request.href(), {
		email,
		...fields,
		...(token ? { [TOKEN_FIELD]: token } : {}),
	});
}

describe.each(FORMS)("the $name form", ({ page, action, fields, passes }) => {
	test("shows the widget, and its policy admits the widget's frame and nothing else", async () => {
		let response = await open(page());
		let html = await response.text();
		let policy = unwrap(parse(response.headers.get("content-security-policy") ?? ""))[0]
			?.directives;
		let nonce = policy?.scriptSrc?.find((source) => source.startsWith("nonce-"))?.slice(6);

		expect(html).toContain('data-sitekey="test-site-key"');
		let script = html.match(/<script[^>]*src="https:\/\/challenges[^>]*>/)?.[0];
		expect(script).toContain(`nonce="${nonce}"`);
		expect(html).toContain("<noscript>");
		expect(policy?.frameSrc).toEqual([CHALLENGES]);
		expect(policy?.connectSrc).toEqual(["self"]);
	});

	test("has the browser load the page whole, so its policy applies", async () => {
		let response = await open(page());

		expect(needsDocumentLoad(response)).toBe(true);
	});

	test("goes on when Cloudflare accepts the token", async () => {
		await open(page());

		let response = await postForm(app, action, {
			...fields,
			email: EMAIL,
			[TOKEN_FIELD]: GOOD_TOKEN,
		});

		expect(response.status).toBe(passes);
	});

	test.each([
		["no token", undefined, en.botCheck.errors.missing],
		["a spent token", SPENT_TOKEN, en.botCheck.errors.refused],
		["a made-up token", "made-up", en.botCheck.errors.refused],
		["a token earned on another site", OTHER_SITE_TOKEN, en.botCheck.errors.refused],
		["a token from no site in particular", UNPLACED_TOKEN, en.botCheck.errors.refused],
		["a token longer than any real one", "x".repeat(2049), en.botCheck.errors.refused],
	])("comes back with the address after %s, and mails nothing", async (_, token, message) => {
		await open(page());

		for (let email of [EMAIL, NEW_ADDRESS]) {
			let response = await postForm(app, action, {
				...fields,
				email,
				...(token ? { [TOKEN_FIELD]: token } : {}),
			});
			let html = await response.text();

			expect(response.status).toBe(400);
			expect(html).toContain(`value="${email}"`);
			expect(html).toContain(message);
			expect(html).toContain("data-sitekey");
		}
		expect(app.mail.messages).toHaveLength(0);
	});

	test.each([
		["is down", turnstileUnavailable],
		["refuses the secret", turnstileRefusesSecret],
	])("goes on when Cloudflare %s", async (_, answer) => {
		server.use(answer());
		await open(page());

		let response = await postForm(app, action, {
			...fields,
			email: EMAIL,
			[TOKEN_FIELD]: "unchecked",
		});

		expect(response.status).toBe(passes);
	});
});

describe("sign-in", () => {
	test("answers an address with a password and one nobody has alike after a refusal", async () => {
		let known = await (await giveAddress(EMAIL)).text();
		app.resetCookies();
		let unknown = await (await giveAddress(NEW_ADDRESS)).text();

		/** The page without its address and the random values made for each response. */
		let comparable = (html: string, address: string) =>
			html
				.replaceAll(address, "ADDRESS")
				.replaceAll(/nonce="[^"]*"|[\w-]{40,}|\b[hs][0-9a-f]{8}\b/g, "");
		expect(comparable(known, EMAIL)).toBe(comparable(unknown, NEW_ADDRESS));
	});

	test("sends the token with the person's address, under this server's secret", async () => {
		let sent: FormData | undefined;
		server.use(turnstile((form) => (sent = form)));

		await open(authorizeUrl(fixtures, { prompt: "login" }));
		await app.fetch(
			new Request(`${ORIGIN}${routes.emailCode.request.href()}`, {
				method: "POST",
				headers: {
					"content-type": "application/x-www-form-urlencoded",
					"cf-connecting-ip": "203.0.113.7",
				},
				redirect: "manual",
				body: new URLSearchParams({ email: NEW_ADDRESS, [TOKEN_FIELD]: GOOD_TOKEN }),
			}),
		);

		expect(Object.fromEntries(sent ?? new FormData())).toEqual({
			secret: "test-secret-key",
			response: GOOD_TOKEN,
			remoteip: "203.0.113.7",
		});
	});

	test("asks for no second check to send another code to the same address", async () => {
		await giveAddress(NEW_ADDRESS, GOOD_TOKEN);

		let again = await postForm(app, routes.emailCode.request.href(), {
			email: NEW_ADDRESS,
			method: "code",
		});

		expect(again.status).toBe(303);
		expect(app.mail.messages).toHaveLength(2);
	});

	test("asks for no second check to get a code in place of the password", async () => {
		let step = await giveAddress(EMAIL, GOOD_TOKEN);
		expect(step.headers.get("location")).toBe(routes.passwordSignIn.index.href());

		let code = await postForm(app, routes.emailCode.request.href(), {
			email: EMAIL,
			method: "code",
		});

		expect(code.status).toBe(303);
		expect(app.mail.messages).toHaveLength(1);
	});

	test("checks again once the address is a different one", async () => {
		await giveAddress(NEW_ADDRESS, GOOD_TOKEN);

		let other = await postForm(app, routes.emailCode.request.href(), {
			email: "somebody-else@example.com",
			method: "code",
		});

		expect(other.status).toBe(400);
		expect(app.mail.messages).toHaveLength(1);
	});

	test("takes a password without a check of its own", async () => {
		await giveAddress(EMAIL, GOOD_TOKEN);

		let response = await postForm(app, routes.passwordSignIn.action.href(), {
			email: EMAIL,
			password: PASSWORD,
		});

		expect(response.status).toBe(303);
	});

	test("leaves the widget out of the later steps", async () => {
		await giveAddress(NEW_ADDRESS, GOOD_TOKEN);

		let html = await (await open(`${ORIGIN}${routes.emailCode.verify.index.href()}`)).text();

		expect(html).not.toContain("cf-turnstile");
	});

	test("starts GitHub sign-in without a check", async () => {
		await open(authorizeUrl(fixtures, { prompt: "login" }));

		let response = await postForm(app, routes.auth.provider.href({ provider: "github" }), {});

		expect(response.headers.get("location")).toContain("https://github.com/login/oauth/authorize");
	});
});

test("somebody signed in gets the link for their own address without a check", async () => {
	await signIn(app, fixtures);

	await postForm(app, routes.password.forgot.action.href(), { email: EMAIL });
	expect(app.mail.last?.subject).toBe(en.emails.resetPassword.subject);

	let other = await postForm(app, routes.password.forgot.action.href(), { email: NEW_ADDRESS });
	expect(other.status).toBe(400);
});

test("Cloudflare's test keys work on any host", async () => {
	app = await createTestApp({ botCheck: "1x0000000000000000000000000000000AA" });
	fixtures = await seed(app);

	let response = await giveAddress(NEW_ADDRESS, OTHER_SITE_TOKEN);

	expect(response.status).toBe(303);
	expect(app.mail.messages).toHaveLength(1);
});

test("without keys the forms have no widget and no check", async () => {
	app = await createTestApp();
	fixtures = await seed(app);

	let page = await (await open(authorizeUrl(fixtures, { prompt: "login" }))).text();
	let response = await postForm(app, routes.emailCode.request.href(), { email: NEW_ADDRESS });

	expect(page).not.toContain("cf-turnstile");
	expect(response.status).toBe(303);
	expect(app.mail.messages).toHaveLength(1);
});
