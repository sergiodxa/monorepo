/**
 * Router-level tests of opening the billing page: whose it is, creating the customer that is
 * missing, keeping an unproved address away from somebody's invoices, and the platform being down.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { MemoryBilling } from "@sdxc/billing/providers/memory";
import { unwrap } from "@sdxc/result";
import { beforeEach, describe, expect, test } from "vitest";

import type { TestApp } from "~/app/test/http";
import type { Fixtures } from "~/app/test/seed";

import { createTestApp } from "~/app/test/http";
import { ORIGIN, seed, signIn } from "~/app/test/seed";
import routes from "~/routes/web";

let app: TestApp;
let billing: MemoryBilling;
let fixtures: Fixtures;

beforeEach(async () => {
	billing = new MemoryBilling();
	app = await createTestApp({ billing });
	fixtures = await seed(app);
});

/** Opens Billing as the current browser, unfollowed. */
async function open(): Promise<Response> {
	return await app.fetch(
		new Request(`${ORIGIN}${routes.account.billing.href()}`, { redirect: "manual" }),
	);
}

/** Sets whether the signed-in subject proved their address. */
async function verified(yes: boolean): Promise<void> {
	let email_verified_at = yes ? Date.now() : null;
	await app.models.subjects.update(fixtures.subjectId, { email_verified_at });
}

describe("GET /account/billing", () => {
	test("sends a browser with no session to sign in", async () => {
		let response = await open();

		expect(response.status).toBe(303);
		expect(response.headers.get("location")).toBe(routes.authorize.href());
	});

	test("opens the platform's page for the customer linked to the subject", async () => {
		let customer = await unwrap(
			billing.customers.create({ email: "paid-as@example.com", externalId: fixtures.subjectId }),
		);
		await signIn(app, fixtures);

		let response = await open();

		expect(response.status).toBe(303);
		expect(response.headers.get("location")).toContain(customer.id);
	});

	test("creates the customer sign-up could not", async () => {
		await signIn(app, fixtures);
		await verified(true);

		expect((await open()).status).toBe(303);
		let customer = await unwrap(billing.customers.find({ externalId: fixtures.subjectId }));
		expect(customer.email).toBe("jane@example.com");
	});

	test("asks for a confirmed address before opening a customer known only by it", async () => {
		await unwrap(
			billing.customers.create({ email: "jane@example.com", externalId: "an-older-account" }),
		);
		await signIn(app, fixtures);

		await verified(false);
		let refused = await open();
		expect(refused.status).toBe(403);
		expect(await refused.text()).toContain("Confirm your email address first");

		await verified(true);
		expect((await open()).status).toBe(303);
	});

	test("says so when the platform cannot be reached, and works once it can", async () => {
		await signIn(app, fixtures);
		await verified(true);

		billing.fail("portal");
		let response = await open();
		expect(response.status).toBe(502);
		expect(await response.text()).toContain("We could not open your billing page");

		billing.heal("portal");
		expect((await open()).status).toBe(303);
	});

	test("is linked from the account, as a full page load", async () => {
		await signIn(app, fixtures);

		let profile = await app.fetch(new Request(`${ORIGIN}${routes.account.profile.href()}`));

		expect(await profile.text()).toMatch(
			/<a(?=[^>]*href="\/account\/billing")(?=[^>]*data-rmx-document)/,
		);
	});
});
