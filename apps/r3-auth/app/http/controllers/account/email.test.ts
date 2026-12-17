/**
 * Router-level tests of changing the account's address: the code that makes the change, what is
 * refused and when it is said, the warning to the old address, and the link in it that brings
 * everything back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { MemoryBilling } from "@sdxc/billing/providers/memory";
import { unwrap } from "@sdxc/result";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import type { TestApp } from "~/app/test/http";
import type { Fixtures } from "~/app/test/seed";

import { EMAIL_UNDO_WINDOW } from "~/app/models/email-changes";
import { createTestApp } from "~/app/test/http";
import { postForm } from "~/app/test/passkeys";
import { authorizeUrl, EMAIL, ORIGIN, seed, signIn } from "~/app/test/seed";
import { enrolAuthenticator } from "~/app/test/two-step";
import en from "~/resources/locales/en";
import routes from "~/routes/web";

/** The address these tests move the account to. */
const NEW_EMAIL = "jane.new@example.com";

/** The page, and where its forms post. */
const PAGE = routes.account.email.index.href();

let app: TestApp;
let billing: MemoryBilling;
let fixtures: Fixtures;

beforeEach(async () => {
	billing = new MemoryBilling();
	app = await createTestApp({ billing });
	fixtures = await seed(app);
	await signIn(app, fixtures);
});

afterEach(() => void vi.useRealTimers());

/** Opens an address as the current browser, without following a redirect. */
async function open(path: string): Promise<Response> {
	return await app.fetch(new Request(new URL(path, ORIGIN), { redirect: "manual" }));
}

/** The subject as stored now. */
async function subject() {
	let row = await app.models.subjects.find(fixtures.subjectId);
	if (!row) throw new Error("The subject is gone");
	return row;
}

/** The code in the last message sent to an address. */
function codeSentTo(address: string): string {
	let message = app.mail.messages
		.filter(({ to }) => to.some(({ email }) => email === address))
		.at(-1);
	let code = message?.subject?.match(/\d{6}/)?.[0];
	if (!code) throw new Error(`No code was sent to ${address}`);
	return code;
}

/** Moves the account to an address, code and all. */
async function changeTo(address: string): Promise<Response> {
	await postForm(app, PAGE, { intent: "send", email: address });
	return await postForm(app, PAGE, { intent: "verify", code: codeSentTo(address) });
}

/** The path of the undo link in the last warning queued for an address. */
function undoLinkFor(address: string): string {
	let delivery = app.queued
		.filter((sent) => sent.email === "emailChanged" && JSON.stringify(sent).includes(address))
		.at(-1);
	if (!delivery) throw new Error(`No warning was sent to ${address}`);
	let url = new URL((delivery.props as { url: string }).url);
	return `${url.pathname}${url.search}`;
}

/** Follows an undo link and presses its button. */
async function undo(link: string): Promise<Response> {
	let { searchParams } = new URL(link, ORIGIN);
	return await postForm(
		app,
		routes.emailUndo.action.href(),
		Object.fromEntries(searchParams.entries()),
	);
}

describe("/account/email", () => {
	test("changes the address once the code sent to the new one is typed", async () => {
		await unwrap(billing.customers.create({ email: EMAIL, externalId: fixtures.subjectId }));

		let sent = await postForm(app, PAGE, { intent: "send", email: ` ${NEW_EMAIL.toUpperCase()}` });
		expect(sent.status).toBe(303);
		expect(await (await open(PAGE)).text()).toContain(en.changeEmail.code.submit);
		expect((await subject()).email_address).toBe(EMAIL);

		let done = await postForm(app, PAGE, { intent: "verify", code: codeSentTo(NEW_EMAIL) });
		expect(done.status).toBe(303);
		expect(await (await open(done.headers.get("location") ?? "")).text()).toContain(
			en.changeEmail.changed.warned,
		);
		expect((await subject()).email_address).toBe(NEW_EMAIL);

		let customer = await unwrap(billing.customers.find({ externalId: fixtures.subjectId }));
		expect(customer.email).toBe(NEW_EMAIL);
	});

	test("refuses a wrong code and changes nothing", async () => {
		await postForm(app, PAGE, { intent: "send", email: NEW_EMAIL });
		let wrong = codeSentTo(NEW_EMAIL) === "000000" ? "111111" : "000000";

		let response = await postForm(app, PAGE, { intent: "verify", code: wrong });

		expect(response.status).toBe(400);
		expect((await subject()).email_address).toBe(EMAIL);
	});

	test("refuses the current address and something that is not one", async () => {
		for (let [email, reason] of [
			[EMAIL.toUpperCase(), en.changeEmail.errors.same],
			["jane", en.changeEmail.errors.invalid],
		]) {
			let response = await postForm(app, PAGE, { intent: "send", email: email! });
			expect(response.status).toBe(400);
			expect(await response.text()).toContain(reason);
		}
		expect(app.queued.some(({ email }) => email === "changeEmailCode")).toBe(false);
	});

	test("says another account has the address only after the code proved it", async () => {
		await app.models.subjects.create({
			email_address: NEW_EMAIL,
			display_name: "Someone",
			username: "someone",
			avatar: "",
		});

		let sent = await postForm(app, PAGE, { intent: "send", email: NEW_EMAIL });
		expect(sent.status).toBe(303);

		let done = await postForm(app, PAGE, { intent: "verify", code: codeSentTo(NEW_EMAIL) });
		expect(done.status).toBe(400);
		expect(await done.text()).toContain(en.changeEmail.errors.taken);
		expect((await subject()).email_address).toBe(EMAIL);
	});

	test("starts over with another address", async () => {
		await postForm(app, PAGE, { intent: "send", email: NEW_EMAIL });
		await postForm(app, PAGE, { intent: "restart" });
		expect(await (await open(PAGE)).text()).toContain(en.changeEmail.send);
	});

	test("asks for a sign-in made minutes ago", async () => {
		await app.models.sessions
			.query()
			.where({ subject_id: fixtures.subjectId })
			.update({ authenticated_at: Date.now() - 60 * 60 * 1000 });

		let opened = await open(PAGE);
		expect(opened.status).toBe(303);
		expect(opened.headers.get("location")).toContain("max_age=");
		expect((await changeToWithoutCode()).headers.get("location")).toContain("max_age=");
		expect(app.queued.some(({ email }) => email === "changeEmailCode")).toBe(false);

		async function changeToWithoutCode() {
			return await postForm(app, PAGE, { intent: "send", email: NEW_EMAIL });
		}
	});

	test("asks for the second step of someone who has it on", async () => {
		await enrolAuthenticator(app, fixtures.subjectId);
		expect((await open(PAGE)).headers.get("location")).toContain("acr_values=");
	});

	test("gives an address nobody proved no say over the change", async () => {
		await app.models.subjects.update(fixtures.subjectId, { email_verified_at: null });

		await changeTo(NEW_EMAIL);

		expect((await subject()).email_address).toBe(NEW_EMAIL);
		expect(app.queued.some(({ email }) => email === "emailChanged")).toBe(false);
	});
});

describe("/email/undo", () => {
	test("brings the address back, signs everyone out and removes what was added since", async () => {
		await changeTo(NEW_EMAIL);
		await app.models.connections.create({
			provider: "github",
			external_id: "attacker",
			subject_id: fixtures.subjectId,
			account_name: "attacker",
			last_used_at: Date.now(),
		});
		let link = undoLinkFor(EMAIL);
		app.resetCookies();

		let asked = await open(link);
		expect(asked.status).toBe(200);
		expect(asked.headers.get("referrer-policy")).toBe("no-referrer");
		expect((await subject()).email_address).toBe(NEW_EMAIL);

		expect((await undo(link)).status).toBe(200);
		expect((await subject()).email_address).toBe(EMAIL);
		expect(await app.models.sessions.findBySubjectId(fixtures.subjectId)).toEqual([]);
		expect(await app.models.connections.findBySubjectId(fixtures.subjectId)).toEqual([]);

		expect((await undo(link)).status).toBe(400);
	});

	test("keeps the ways in the account had before", async () => {
		await app.models.connections.create({
			provider: "github",
			external_id: "jane",
			subject_id: fixtures.subjectId,
			account_name: "jane",
			last_used_at: Date.now(),
		});
		let long = Date.now() - 60_000;
		await app.models.connections.query().update({ created_at: long });
		await app.models.credentials.query().update({ updated_at: long });

		await changeTo(NEW_EMAIL);
		await undo(undoLinkFor(EMAIL));

		expect(await app.models.connections.findBySubjectId(fixtures.subjectId)).toHaveLength(1);
		expect(await app.models.credentials.findBySubjectId(fixtures.subjectId)).not.toBeNull();
	});

	test("works for the first address after a second change, and ends the second's link", async () => {
		await changeTo(NEW_EMAIL);
		await changeTo("third@example.com");
		let second = undoLinkFor(NEW_EMAIL);

		await undo(undoLinkFor(EMAIL));
		expect((await subject()).email_address).toBe(EMAIL);

		expect((await undo(second)).status).toBe(400);
		expect((await subject()).email_address).toBe(EMAIL);
	});

	test("ends with a change back to the first address", async () => {
		await changeTo(NEW_EMAIL);
		let link = undoLinkFor(EMAIL);
		await changeTo(EMAIL);

		expect((await undo(link)).status).toBe(400);
		expect(app.queued.filter(({ email }) => email === "emailChanged")).toHaveLength(1);
	});

	test("is over after seven days, and refuses a link made up for a change", async () => {
		await changeTo(NEW_EMAIL);
		let link = undoLinkFor(EMAIL);

		let forged = new URL(link, ORIGIN);
		forged.searchParams.set("token", "made-up");
		expect((await open(`${forged.pathname}${forged.search}`)).status).toBe(400);

		vi.useFakeTimers({ now: Date.now() + EMAIL_UNDO_WINDOW + 1000, toFake: ["Date"] });
		expect((await undo(link)).status).toBe(400);
		expect((await subject()).email_address).toBe(NEW_EMAIL);
	});

	test("keeps anyone from signing up with the address meanwhile", async () => {
		await changeTo(NEW_EMAIL);
		app.resetCookies();

		await app.fetch(new Request(authorizeUrl(fixtures)));
		await postForm(app, routes.emailCode.request.href(), { email: EMAIL });
		let response = await postForm(app, routes.emailCode.verify.action.href(), {
			code: codeSentTo(EMAIL),
		});

		expect(response.status).toBe(400);
		expect(await response.text()).toContain(en.authorize.errors.addressHeld);
		expect(await app.models.subjects.findByEmailIgnoringCase(EMAIL)).toBeNull();
	});
});
