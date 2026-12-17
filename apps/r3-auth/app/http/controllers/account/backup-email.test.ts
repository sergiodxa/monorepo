/**
 * Router-level tests of the backup address: adding and removing it, what it is kept from doing,
 * and getting back into an account with it, from the wait to the undo.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import type { TestApp } from "~/app/test/http";
import type { Fixtures } from "~/app/test/seed";

import { createTestApp } from "~/app/test/http";
import { runJob } from "~/app/test/jobs";
import { postForm } from "~/app/test/passkeys";
import { authorizeUrl, EMAIL, ORIGIN, seed, signIn } from "~/app/test/seed";
import { enrolAuthenticator } from "~/app/test/two-step";
import en from "~/resources/locales/en";
import routes from "~/routes/web";

/** The backup address these tests use. */
const BACKUP = "jane.backup@example.com";

/** Where the account keeps it, and where it gets its person back in. */
const PAGE = routes.account.backupEmail.index.href();
const RECOVER = routes.recover.index.href();

let app: TestApp;
let fixtures: Fixtures;

beforeEach(async () => {
	vi.useFakeTimers({ toFake: ["Date"], now: Date.now() });
	app = await createTestApp();
	fixtures = await seed(app);
	await signIn(app, fixtures);
});

afterEach(() => void vi.useRealTimers());

/** Moves the clock on by some days. */
function waitDays(days: number): void {
	vi.setSystemTime(Date.now() + days * 24 * 60 * 60 * 1000);
}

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

/** The account's backup address as stored now. */
async function backup() {
	return await app.models.backupEmails.findBySubjectId(fixtures.subjectId);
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

/** Proves an address on a page that mails a code to it, answering what the code led to. */
async function prove(page: string, address: string): Promise<Response> {
	await postForm(app, page, { intent: "send", email: address });
	return await postForm(app, page, { intent: "verify", code: codeSentTo(address) });
}

/** The last warning queued about a recovery, with the path of its stop link. */
function warning() {
	let sent = app.queued.filter(({ email }) => email === "recoveryRequested");
	let last = sent.at(-1);
	if (!last) throw new Error("No warning was sent");
	let url = new URL((last.props as { url: string }).url);
	return { count: sent.length, delivery: last, link: `${url.pathname}${url.search}` };
}

/** The fields of the undo link in the last warning to an earlier address. */
function undoFields(): Record<string, string> {
	let notice = app.queued.filter(({ email }) => email === "emailChanged").at(-1);
	if (!notice) throw new Error("The earlier address was not warned");
	let url = new URL((notice.props as { url: string }).url);
	return Object.fromEntries(url.searchParams.entries());
}

/** Adds the backup address, then comes back as a browser that is signed in to nothing. */
async function loseAccess(): Promise<void> {
	await prove(PAGE, BACKUP);
	app.resetCookies();
	waitDays(1);
}

describe("/account/backup-email", () => {
	test("adds an address once its code is typed, and tells the main one", async () => {
		expect((await prove(PAGE, BACKUP)).status).toBe(303);

		expect((await backup())?.address).toBe(BACKUP);
		expect(await (await open(PAGE)).text()).toContain(BACKUP);
		expect(await (await open(routes.account.profile.href())).text()).toContain(BACKUP);
		let notice = app.queued.find(({ email }) => email === "backupEmailChanged");
		expect(JSON.stringify(notice)).toContain(EMAIL);
		expect(notice?.props).toEqual({ address: BACKUP });
	});

	test("refuses the main address, and another account's only after its code", async () => {
		let same = await postForm(app, PAGE, { intent: "send", email: EMAIL.toUpperCase() });
		expect(same.status).toBe(400);
		expect(await same.text()).toContain(en.backupEmail.errors.same);

		await app.models.subjects.create({
			email_address: BACKUP,
			display_name: "Someone",
			username: "someone",
			avatar: "",
		});
		let taken = await prove(PAGE, BACKUP);
		expect(taken.status).toBe(400);
		expect(await taken.text()).toContain(en.backupEmail.errors.taken);
		expect(await backup()).toBeNull();
	});

	test("removes it and tells the main one", async () => {
		await prove(PAGE, BACKUP);
		await postForm(app, PAGE, { intent: "remove" });

		expect(await backup()).toBeNull();
		expect(app.queued.at(-1)?.props).toEqual({ address: null });
	});

	test("asks for a recent sign-in, and the second step of someone who has it on", async () => {
		await enrolAuthenticator(app, fixtures.subjectId);
		expect((await open(PAGE)).headers.get("location")).toContain("acr_values=");
		await app.models.sessions
			.query()
			.where({ subject_id: fixtures.subjectId })
			.update({ authenticated_at: Date.now() - 60 * 60 * 1000 });
		expect((await open(PAGE)).headers.get("location")).toContain("max_age=");
	});

	test("stops being the backup once it is the main address", async () => {
		await prove(PAGE, BACKUP);
		await prove(routes.account.email.index.href(), BACKUP);

		expect((await subject()).email_address).toBe(BACKUP);
		expect(await backup()).toBeNull();
	});
});

describe("signing in with a backup address", () => {
	test("makes no account and leads to recovery", async () => {
		await loseAccess();
		await open(authorizeUrl(fixtures));
		await postForm(app, routes.emailCode.request.href(), { email: BACKUP });
		let answer = await postForm(app, routes.emailCode.verify.action.href(), {
			code: codeSentTo(BACKUP),
		});

		let location = answer.headers.get("location") ?? "";
		expect(location).toContain(RECOVER);
		expect(await (await open(location)).text()).toContain(en.recover.fromSignIn);
		expect(await app.models.subjects.findByEmailIgnoringCase(BACKUP)).toBeNull();
	});
});

describe("/recover", () => {
	test("answers an address that is nobody's backup only once its code is typed", async () => {
		app.resetCookies();
		let sent = await postForm(app, RECOVER, { intent: "send", email: EMAIL });
		expect(sent.status).toBe(303);

		let answer = await postForm(app, RECOVER, { intent: "verify", code: codeSentTo(EMAIL) });
		expect(await answer.text()).toContain(en.recover.none.title);
		expect(app.queued.some(({ email }) => email === "recoveryRequested")).toBe(false);
	});

	test("waits 3 days, and asking again neither moves the date nor warns twice", async () => {
		await loseAccess();

		expect(await (await prove(RECOVER, BACKUP)).text()).toContain(en.recover.waiting.confirmed);
		let opensAt = (await backup())?.opens_at;
		expect(JSON.stringify(warning().delivery)).toContain(EMAIL);

		waitDays(2.9);
		expect(await (await prove(RECOVER, BACKUP)).text()).toContain(en.recover.waiting.confirmed);
		expect((await backup())?.opens_at).toBe(opensAt);
		expect(warning().count).toBe(1);
		expect((await subject()).email_address).toBe(EMAIL);
	});

	test("then makes the backup the main address and signs everyone out", async () => {
		await loseAccess();
		await prove(RECOVER, BACKUP);
		waitDays(3.1);

		let done = await prove(RECOVER, BACKUP);

		expect(await done.text()).toContain(en.recover.done.title);
		expect((await subject()).email_address).toBe(BACKUP);
		expect(await backup()).toBeNull();
		expect(await app.models.sessions.findBySubjectId(fixtures.subjectId)).toEqual([]);
		expect(app.queued.some(({ email }) => email === "emailChanged")).toBe(true);
	});

	test("leaves two-step sign-in on", async () => {
		await enrolAuthenticator(app, fixtures.subjectId);
		await app.models.backupEmails.save(fixtures.subjectId, BACKUP, Date.now());
		app.resetCookies();
		await prove(RECOVER, BACKUP);
		waitDays(3.1);
		await prove(RECOVER, BACKUP);

		expect(await app.models.authenticators.findBySubject(fixtures.subjectId)).not.toBeNull();
	});

	test("starts the wait over once nobody finished it in a week", async () => {
		await loseAccess();
		await prove(RECOVER, BACKUP);
		waitDays(10.1);

		expect(await (await prove(RECOVER, BACKUP)).text()).toContain(en.recover.waiting.confirmed);
		expect(warning().count).toBe(2);
		expect((await subject()).email_address).toBe(EMAIL);
	});

	test("can be undone by the earlier address, which drops what was added since", async () => {
		await loseAccess();
		await prove(RECOVER, BACKUP);
		waitDays(3.1);
		await prove(RECOVER, BACKUP);
		await app.models.backupEmails.save(fixtures.subjectId, "other@example.com", Date.now());

		await postForm(app, routes.emailUndo.action.href(), undoFields());

		expect((await subject()).email_address).toBe(EMAIL);
		expect(await backup()).toBeNull();
	});
});

describe("stopping a recovery", () => {
	test("works from the warning without signing in, once", async () => {
		await loseAccess();
		await prove(RECOVER, BACKUP);
		let { link } = warning();
		app.resetCookies();

		let asked = await open(link);
		expect(asked.headers.get("referrer-policy")).toBe("no-referrer");
		expect((await backup())?.opens_at).not.toBeNull();

		let fields = Object.fromEntries(new URL(link, ORIGIN).searchParams.entries());
		let stopped = await postForm(app, routes.recoverStop.action.href(), fields);
		expect(await stopped.text()).toContain(en.recoverStop.stopped.title);
		expect((await backup())?.opens_at).toBeNull();

		waitDays(0.1);
		await prove(RECOVER, BACKUP);
		expect((await postForm(app, routes.recoverStop.action.href(), fields)).status).toBe(400);
		expect((await backup())?.opens_at).not.toBeNull();
	});

	test("works from the account page", async () => {
		await prove(PAGE, BACKUP);
		let row = await backup();
		if (!row) throw new Error("No backup address");
		await app.models.backupEmails.startRecovery(row, Date.now());
		expect(await (await open(PAGE)).text()).toContain(en.backupEmail.recovering.stop);

		await postForm(app, PAGE, { intent: "stop" });

		expect((await backup())?.opens_at).toBeNull();
		expect((await backup())?.address).toBe(BACKUP);
	});

	test("is offered again every day until it opens", async () => {
		await loseAccess();
		await prove(RECOVER, BACKUP);
		let { default: handler } = await import("~/app/jobs/remind-recoveries");
		let reminders = () =>
			app.mail.messages.filter(
				({ subject: line }) => line === en.emails.recoveryRequested.reminderSubject,
			).length;

		await runJob(app, handler);
		expect(reminders()).toBe(0);
		waitDays(1);
		await runJob(app, handler);
		expect(reminders()).toBe(1);
		waitDays(3);
		await runJob(app, handler);
		expect(reminders()).toBe(1);
	});
});
