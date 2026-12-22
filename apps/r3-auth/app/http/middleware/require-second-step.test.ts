/**
 * Tests for the pages kept behind the second step: what a browser signed in with one step
 * gets there, the way through the authenticator and back, and who is let in without one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { unwrap } from "@sdxc/result";
import { beforeEach, expect, test } from "vitest";

import type { TestApp } from "~/app/test/http";
import type { Fixtures } from "~/app/test/seed";

import { createTestApp } from "~/app/test/http";
import { postForm } from "~/app/test/passkeys";
import { ORIGIN, seed, signIn } from "~/app/test/seed";
import { codeFor, enrolAuthenticator } from "~/app/test/two-step";
import { MFA_CONTEXT } from "~/config/oidc";
import routes from "~/routes/web";

const STEP_UP = routes.authorize.href(null, { searchParams: { acr_values: MFA_CONTEXT } });

let app: TestApp;
let fixtures: Fixtures;

beforeEach(async () => {
	app = await createTestApp();
	fixtures = await seed(app);
});

/** Where a page sends the browser, or `null` when it renders. */
async function target(path: string): Promise<string | null> {
	let url = new URL(path, ORIGIN);
	let response = await app.fetch(new Request(url, { redirect: "manual" }));
	let location = response.headers.get("location");
	return location?.startsWith(ORIGIN) ? location.slice(ORIGIN.length) : location;
}

/** Follows redirects from a page until one renders or `stop` is reached. */
async function follow(start: string, stop?: string): Promise<string> {
	let path = start;
	for (let hop = 0; hop < 8; hop++) {
		if (path === stop) return path;
		let next = await target(path);
		if (next === null) return path;
		path = next;
	}
	throw new Error("The redirects never settled");
}

test("the admin area asks an admin for the second step, then opens the page they wanted", async () => {
	unwrap(await app.models.subjects.update(fixtures.subjectId, { role: "admin" }));
	let secret = await enrolAuthenticator(app, fixtures.subjectId);
	await signIn(app, fixtures);
	let wanted = routes.admin.clients.index.href();

	expect(await target(wanted)).toBe(STEP_UP);
	let step = routes.twoStep.index.href();
	expect(await follow(STEP_UP, step)).toBe(step);

	let passed = await postForm(app, step, { code: await codeFor(secret) });
	expect(await follow(passed.headers.get("location")!.replace(ORIGIN, ""))).toBe(wanted);
});

test("every admin page and form asks for the second step", async () => {
	unwrap(await app.models.subjects.update(fixtures.subjectId, { role: "admin" }));
	await signIn(app, fixtures);
	let params = { clientId: fixtures.clientId, subjectId: fixtures.subjectId, visitId: "any" };
	let {
		dashboard,
		subjects,
		supportVisit,
		audit,
		auditVisit,
		clientAudit,
		subjectAudit,
		...forms
	} = routes.admin;
	let lists = [dashboard, subjects, audit, auditVisit, clientAudit, subjectAudit];

	for (let page of [...lists, ...Object.values(forms).map((form) => form.index)]) {
		let path = page.href(params);
		expect([path, await target(path)]).toEqual([path, STEP_UP]);
	}
	expect(await target(supportVisit.href({ requestId: "any" }))).toBe(`${STEP_UP}&max_age=540`);
	for (let { action } of Object.values(forms)) {
		let path = action.href(params);
		let refused = await postForm(app, path, {});
		expect([path, refused.headers.get("location")]).toEqual([path, STEP_UP]);
	}
});

test("changing an app from one step alone changes nothing", async () => {
	unwrap(await app.models.subjects.update(fixtures.subjectId, { role: "admin" }));
	await signIn(app, fixtures);

	let refused = await postForm(
		app,
		routes.admin.client.action.href({ clientId: fixtures.clientId }),
		{
			intent: "delete",
		},
	);

	expect(refused.headers.get("location")).toBe(STEP_UP);
	expect(await app.models.clients.find(fixtures.clientId)).not.toBeNull();
});

test("passkeys ask for it once the account has an authenticator", async () => {
	await signIn(app, fixtures);
	let passkeys = routes.account.passkeys.index.href();
	expect(await target(passkeys)).toBeNull();

	await enrolAuthenticator(app, fixtures.subjectId);
	expect(await target(passkeys)).toBe(STEP_UP);
});
