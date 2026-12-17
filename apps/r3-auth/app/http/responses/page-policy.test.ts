/**
 * Router-level tests of the enforced Content Security Policy: what every page refuses, and
 * the one app, provider or picture host each kind of page is allowed beyond that.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CSP } from "@sdxc/security-headers";

import { unwrap } from "@sdxc/result";
import { parse } from "@sdxc/security-headers/csp";
import { beforeEach, describe, expect, test } from "vitest";

import type { TestApp } from "~/app/test/http";
import type { Fixtures } from "~/app/test/seed";

import { createTestApp } from "~/app/test/http";
import { postForm } from "~/app/test/passkeys";
import { authorizeUrl, ORIGIN, seed, signIn } from "~/app/test/seed";
import { passSecondStep } from "~/app/test/two-step";
import routes from "~/routes/web";

const CLIENT_ORIGIN = "https://client.example.com";
const GITHUB = "https://github.com";

let app: TestApp;
let fixtures: Fixtures;

beforeEach(async () => {
	app = await createTestApp();
	fixtures = await seed(app);
});

/** Opens an address as this browser, staying on whatever it answers. */
async function open(address: string): Promise<Response> {
	return await app.fetch(new Request(new URL(address, ORIGIN), { redirect: "manual" }));
}

/** The policy a response enforces, which must be the only one it names. */
function policyOf(response: Response): CSP.Directives {
	expect(response.headers.has("content-security-policy-report-only")).toBe(false);
	let policies = unwrap(parse(response.headers.get("content-security-policy") ?? ""));
	expect(policies).toHaveLength(1);
	return policies[0]!.directives;
}

/** Signs a new person up to the offer step. */
async function reachOffer(): Promise<void> {
	await open(authorizeUrl(fixtures));
	await postForm(app, routes.emailCode.request.href(), { email: "newcomer@example.com" });
	let code = app.mail.messages.at(-1)?.subject.match(/[0-9]{6}/)?.[0] ?? "";
	await postForm(app, routes.emailCode.verify.action.href(), { code });
}

describe("every page", () => {
	test("starts from nothing and blocks injected scripts, styles and forms", async () => {
		let policy = policyOf(await open(routes.password.forgot.index.href()));

		expect(policy).toMatchObject({
			defaultSrc: ["none"],
			formAction: ["self"],
			imgSrc: ["self", "data:"],
			frameAncestors: ["none"],
			frameSrc: ["none"],
			objectSrc: ["none"],
			baseUri: ["none"],
		});
		expect([...(policy.scriptSrc ?? []), ...(policy.styleSrc ?? [])]).not.toContain(
			"unsafe-inline",
		);
	});

	test("carries the nonce on every inline style and script, and no style attribute", async () => {
		await signIn(app, fixtures);
		await passSecondStep(app, fixtures.subjectId);
		await app.models.subjects.update(fixtures.subjectId, { role: "admin" });
		let { profile, profileEdit, sessions, grants, passkeys } = routes.account;
		let pages = [
			authorizeUrl(fixtures, { prompt: "login" }),
			routes.password.forgot.index.href(),
			profile.href(),
			profileEdit.index.href(),
			sessions.index.href(),
			grants.index.href(),
			passkeys.index.href(),
			routes.admin.dashboard.href(),
			routes.admin.clients.index.href(),
			routes.admin.clientNew.index.href(),
			routes.admin.client.index.href({ clientId: fixtures.clientId }),
			routes.admin.clientEdit.index.href({ clientId: fixtures.clientId }),
			routes.admin.subjects.href(),
			routes.admin.subject.index.href({ subjectId: fixtures.subjectId }),
			routes.admin.subjectEdit.index.href({ subjectId: fixtures.subjectId }),
		];

		for (let page of pages) {
			let response = await open(page);
			if (response.status !== 200) throw new Error(`${page} answered ${response.status}`);
			let nonce = /'nonce-([^']+)'/.exec(
				response.headers.get("content-security-policy") ?? "",
			)?.[1];
			let html = await response.text();
			let inline = [...html.matchAll(/<(?:style|script)\b([^>]*)>/g)]
				.map((match) => match[1] ?? "")
				.filter((attributes) => !/\ssrc=|type="application\/json"/.test(attributes));

			expect(inline.length, page).toBeGreaterThan(0);
			for (let attributes of inline) expect(attributes, page).toContain(`nonce="${nonce}"`);
			expect(html, page).not.toMatch(/<[a-z][^>]*\sstyle="/);
		}
	});
});

describe("a sign-in step", () => {
	test("may end at its own app or GitHub, and show that app's logo", async () => {
		await app.models.clients.update(fixtures.clientId, {
			logo_url: "https://cdn.example.net/logo.png",
		});

		let policy = policyOf(await open(authorizeUrl(fixtures)));

		expect(policy.formAction).toEqual(["self", CLIENT_ORIGIN, GITHUB]);
		expect(policy.imgSrc).toEqual(["self", "data:", "https://cdn.example.net"]);
	});

	test("needs no other source for a logo hosted here", async () => {
		await app.models.clients.update(fixtures.clientId, { logo_uploaded_at: 1 });

		let policy = policyOf(await open(authorizeUrl(fixtures)));

		expect(policy.imgSrc).toEqual(["self", "data:"]);
	});

	test("keeps its app and drops GitHub once the page no longer offers it", async () => {
		await reachOffer();
		for (let step of [routes.passkeyOffer, routes.passwordOffer]) {
			let policy = policyOf(await open(step.index.href()));
			expect(policy.formAction).toEqual(["self", CLIENT_ORIGIN]);
		}

		await postForm(app, routes.passkeyOffer.action.href(), { intent: "skip" });
		let policy = policyOf(await open(routes.onboarding.index.href()));
		expect(policy.formAction).toEqual(["self", CLIENT_ORIGIN]);
	});

	test("names a native app's scheme, which has no origin", async () => {
		await app.models.clients.update(fixtures.clientId, { redirect_uri: "notes.app://signed-in" });

		let policy = policyOf(
			await open(authorizeUrl(fixtures, { redirect_uri: "notes.app://signed-in" })),
		);

		expect(policy.formAction).toEqual(["self", "notes.app:", GITHUB]);
	});
});

test("a self-submitting response posts to its app and nowhere else", async () => {
	await signIn(app, fixtures);
	await passSecondStep(app, fixtures.subjectId);

	let policy = policyOf(await open(authorizeUrl(fixtures, { response_mode: "form_post" })));

	expect(policy.formAction).toEqual([CLIENT_ORIGIN]);
});

test("the signed-in areas show pictures from any secure host", async () => {
	await signIn(app, fixtures);
	await passSecondStep(app, fixtures.subjectId);

	let policy = policyOf(await open(routes.account.profile.href()));

	expect(policy.imgSrc).toEqual(["self", "data:", "https:"]);
	expect(policy.formAction).toEqual(["self"]);
});
