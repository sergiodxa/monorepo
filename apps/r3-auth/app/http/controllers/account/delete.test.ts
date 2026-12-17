/**
 * Tests of deleting an account: what the page says goes, what stops it, the week someone has to
 * keep it by signing in, the erasure after that, and the signed event each app gets.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { MemoryBilling } from "@sdxc/billing/providers/memory";
import { JWT } from "@sdxc/jwt";
import { isFailure, unwrap } from "@sdxc/result";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";

import type { TestApp } from "~/app/test/http";
import type { Fixtures } from "~/app/test/seed";

import { createTestApp } from "~/app/test/http";
import { runJob } from "~/app/test/jobs";
import { postForm } from "~/app/test/passkeys";
import {
	authorizeUrl,
	EMAIL,
	ORIGIN,
	REDIRECT_URI,
	seed,
	signIn,
	submitSignIn,
} from "~/app/test/seed";
import { passSecondStep } from "~/app/test/two-step";
import en from "~/resources/locales/en";
import routes from "~/routes/web";

const PAGE = routes.account.delete.index.href();
const KEEP = routes.keepAccount.index.href();
const EVENTS = "https://client.example.com/security-events";
const DEFAULT_EVENTS = new URL("/.well-known/security-events", REDIRECT_URI).href;
const DAY = 24 * 60 * 60 * 1000;

const SERVER = setupServer();

let app: TestApp;
let billing: MemoryBilling;
let fixtures: Fixtures;

beforeAll(() => SERVER.listen({ onUnhandledRequest: "error" }));
afterAll(() => SERVER.close());

beforeEach(async () => {
	vi.useFakeTimers({ toFake: ["Date"] });
	billing = new MemoryBilling({ catalog: { pro: { amount: 1000, interval: "month" } } });
	app = await createTestApp({ billing });
	fixtures = await seed(app);
	await signIn(app, fixtures);
});

afterEach(() => {
	SERVER.resetHandlers();
	vi.useRealTimers();
});

/** Lets days pass. */
function waitDays(days: number): void {
	vi.setSystemTime(Date.now() + days * DAY);
}

/** Opens an address as the current browser, unfollowed. */
async function open(address: string): Promise<Response> {
	return await app.fetch(new Request(new URL(address, ORIGIN), { redirect: "manual" }));
}

async function subject() {
	return await app.models.subjects.find(fixtures.subjectId);
}

/** Gives the app an address to learn of deletions at. */
async function hearEvents(): Promise<void> {
	unwrap(await app.models.clients.edit(fixtures.clientId, { security_events_uri: EVENTS }));
}

/** Signs in with the password as a new browser, answering where it was sent. */
async function signInAgain(): Promise<string | null> {
	app.resetCookies();
	waitDays(0.1);
	await open(authorizeUrl(fixtures));
	return (await submitSignIn(app)).headers.get("location");
}

/** Runs the daily erasure against the app's own storage and mailer. */
async function runErasure(): Promise<void> {
	let { default: handler } = await import("~/app/jobs/accounts/erase");
	await runJob(app, handler);
}

/** Delivers the one notice waiting, as the job does. */
async function deliver() {
	let { deliverSecurityEvent } = await import("~/app/services/security-events");
	let [notice] = await app.models.securityEvents.query().all();
	if (!notice) throw new Error("No notice is waiting");
	return { notice, outcome: await deliverSecurityEvent(app.models, notice.id) };
}

describe("/account/delete", () => {
	test("lists each app and whether it is asked to delete what it has", async () => {
		let untold = await (await open(PAGE)).text();
		expect(untold).toContain("Client App");
		expect(untold).toContain(en.deleteAccount.apps.untold);
		expect(untold).not.toContain(en.deleteAccount.own.invoices);

		await hearEvents();
		expect(await (await open(PAGE)).text()).toContain(en.deleteAccount.apps.told);
	});

	test.each([
		[400, "told"],
		[404, "untold"],
		[200, "untold"],
		[302, "untold"],
	] as const)("takes a %i from the app's default address as %s", async (status, said) => {
		let sent: string[] = [];
		SERVER.use(
			http.post(DEFAULT_EVENTS, async ({ request }) => {
				sent.push(await request.text());
				return new HttpResponse(null, { status, headers: { Location: "/login" } });
			}),
		);

		expect(await (await open(PAGE)).text()).toContain(en.deleteAccount.apps[said]);
		expect(sent).toEqual([""]);
	});

	test("starts a week's wait, signs out everywhere and says so by email", async () => {
		let response = await postForm(app, PAGE, {});

		expect(response.status).toBe(200);
		expect(await response.text()).toContain(en.deleteAccount.requested.title);
		expect((await subject())?.deletes_at).toBe(Date.now() + 7 * DAY);
		expect(await app.models.sessions.findDevices(fixtures.subjectId)).toHaveLength(0);
		expect(app.mail.messages.at(-1)?.subject).toBe(en.emails.deletionRequested.subject);
		expect((await open(PAGE)).headers.get("location")).toContain("/authorize");
	});

	test("asks for the sign-in again once it is a while old", async () => {
		waitDays(0.5);
		let response = await postForm(app, PAGE, {});

		expect(response.status).toBe(303);
		expect((await subject())?.deletes_at).toBeNull();
	});

	describe("with a plan that renews", () => {
		/** Buys a month for someone, answering the plan's id. */
		async function buy(email: string, externalId: string): Promise<string> {
			let customer = await unwrap(billing.customers.create({ email, externalId }));
			let checkout = await unwrap(
				billing.checkouts.create({ product: "pro", customer: { id: customer.id } }),
			);
			await unwrap(billing.checkouts.finish(checkout.id));
			let plans = await unwrap(billing.subscriptions.list({ customer: { id: customer.id } }));
			return plans.items[0]!.id;
		}

		test("cancels it from the page, and only then deletes", async () => {
			let planId = await buy(EMAIL, fixtures.subjectId);

			let page = await (await open(PAGE)).text();
			expect(page).toContain(en.deleteAccount.plan.title);
			expect(page).toContain("$10 a month");
			expect(page).not.toContain(en.deleteAccount.submit);
			expect((await postForm(app, PAGE, {})).status).toBe(409);
			expect((await subject())?.deletes_at).toBeNull();

			let canceled = await postForm(app, PAGE, { intent: "cancel-plan", planId });
			expect(canceled.status).toBe(303);
			expect(await unwrap(billing.subscriptions.find(planId))).toMatchObject({
				status: "active",
				cancelAtPeriodEnd: true,
			});

			let after = await (await open(PAGE)).text();
			expect(after).toContain("Ends on ");
			expect(after).toContain(en.deleteAccount.plans.ended);
			expect(after).not.toContain(en.deleteAccount.plan.title);
			expect(after).toContain(en.deleteAccount.submit);
			expect((await subject())?.deletes_at).toBeNull();
		});

		test("never cancels someone else's", async () => {
			await buy(EMAIL, fixtures.subjectId);
			let planId = await buy("other@example.com", "someone-else");

			await postForm(app, PAGE, { intent: "cancel-plan", planId });

			expect((await unwrap(billing.subscriptions.find(planId))).cancelAtPeriodEnd).toBe(false);
		});

		test("says when billing refused, and keeps the account", async () => {
			let planId = await buy(EMAIL, fixtures.subjectId);
			billing.fail("subscriptions.cancel");

			let response = await postForm(app, PAGE, { intent: "cancel-plan", planId });
			let html = await response.text();

			expect(response.status).toBe(502);
			expect(html).toContain(en.deleteAccount.plans.failed.title);
			expect(html).not.toContain(en.deleteAccount.submit);
		});
	});

	test("does not delete while billing cannot answer", async () => {
		billing.fail("customers");

		let response = await postForm(app, PAGE, {});

		expect(response.status).toBe(409);
		expect(await response.text()).toContain(en.deleteAccount.unknownPlan.title);
		expect((await subject())?.deletes_at).toBeNull();
	});
});

describe("signing in during the wait", () => {
	beforeEach(async () => void (await postForm(app, PAGE, {})));

	test("asks whether to keep the account, and keeping it goes on to the app", async () => {
		expect(await signInAgain()).toBe(KEEP);
		expect(await (await open(KEEP)).text()).toContain(en.keepAccount.keep);
		expect(await app.models.sessions.findDevices(fixtures.subjectId)).toHaveLength(0);

		let kept = await postForm(app, KEEP, { intent: "keep" });

		expect(kept.headers.get("location")).toContain(REDIRECT_URI);
		expect((await subject())?.deletes_at).toBeNull();
		waitDays(8);
		await runErasure();
		expect(await subject()).not.toBeNull();
	});

	test("leaving it as planned signs nobody in and changes nothing", async () => {
		await signInAgain();
		let left = await postForm(app, KEEP, { intent: "leave" });

		expect(await left.text()).toContain(en.keepAccount.left.title);
		expect((await subject())?.deletes_at).not.toBeNull();
		expect(await app.models.sessions.findDevices(fixtures.subjectId)).toHaveLength(0);
		expect((await postForm(app, KEEP, { intent: "keep" })).headers.get("location")).not.toContain(
			REDIRECT_URI,
		);
		expect((await subject())?.deletes_at).not.toBeNull();
	});
});

describe("once the wait is over", () => {
	test("erases the account, and only then", async () => {
		await postForm(app, PAGE, {});
		waitDays(6.9);
		await runErasure();
		expect(await subject()).not.toBeNull();

		waitDays(0.2);
		await runErasure();

		expect(await subject()).toBeNull();
		expect(await app.models.grants.findBySubjectId(fixtures.subjectId)).toHaveLength(0);
		expect(await app.models.securityEvents.query().count()).toBe(1);
		expect(app.mail.messages.at(-1)?.subject).toBe(en.emails.accountDeleted.subject);
	});

	test("sends each app a signed event until it accepts it", async () => {
		await hearEvents();
		await postForm(app, PAGE, {});
		waitDays(8);
		await runErasure();

		let received: { type: string | null; token: string }[] = [];
		SERVER.use(
			http.post(EVENTS, async ({ request }) => {
				received.push({ type: request.headers.get("content-type"), token: await request.text() });
				return new HttpResponse(null, { status: received.length === 1 ? 503 : 202 });
			}),
		);

		let { notice, outcome } = await deliver();
		expect(isFailure(outcome)).toBe(true);
		expect((await app.models.securityEvents.find(notice.id))?.attempts).toBe(1);

		expect(unwrap((await deliver()).outcome)).toBe("delivered");
		expect(await app.models.securityEvents.query().count()).toBe(0);

		let { payload } = JWT.decode(received[1]!.token);
		let header: unknown = JSON.parse(atob(received[1]!.token.split(".")[0]!));
		expect(header).toMatchObject({ typ: "secevent+jwt" });
		expect(received[1]!.type).toBe("application/secevent+jwt");
		expect(payload).toMatchObject({
			aud: fixtures.clientId,
			jti: notice.id,
			sub_id: { format: "iss_sub", sub: fixtures.subjectId },
			events: { "https://schemas.openid.net/secevent/risc/event-type/account-purged": {} },
		});
		expect(payload).not.toHaveProperty("sub");
		expect(payload).not.toHaveProperty("exp");
	});

	test.each([
		[202, "delivered"],
		[404, "dropped"],
	] as const)("is done with a default address that answers %i", async (status, outcome) => {
		await postForm(app, PAGE, {});
		waitDays(8);
		await runErasure();
		SERVER.use(http.post(DEFAULT_EVENTS, () => new HttpResponse(null, { status })));

		expect(unwrap((await deliver()).outcome)).toBe(outcome);
		expect(await app.models.securityEvents.query().count()).toBe(0);
	});

	test("keeps trying for 30 days and then gives up", async () => {
		await hearEvents();
		await postForm(app, PAGE, {});
		waitDays(8);
		await runErasure();

		waitDays(29);
		await runErasure();
		expect(await app.models.securityEvents.query().count()).toBe(1);

		waitDays(2);
		await runErasure();
		expect(await app.models.securityEvents.query().count()).toBe(0);
	});

	test("an administrator deleting the account tells its apps too", async () => {
		await hearEvents();
		let other = unwrap(
			await app.models.subjects.create({
				email_address: "other@example.com",
				display_name: "Other",
				username: "other",
				avatar: "",
			}),
		);
		unwrap(await app.models.grants.findOrCreate(other.id, fixtures.clientId));
		unwrap(await app.models.subjects.update(fixtures.subjectId, { role: "admin" }));
		await passSecondStep(app, fixtures.subjectId);

		await postForm(app, routes.admin.subject.action.href({ subjectId: other.id }), {
			intent: "delete",
		});

		expect(await app.models.subjects.find(other.id)).toBeNull();
		expect(await app.models.securityEvents.query().where({ subject_id: other.id }).count()).toBe(1);
	});
});
