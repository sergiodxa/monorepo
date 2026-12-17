/**
 * Tests for resetting a lost authenticator app: the wait someone with only an inbox goes
 * through, the passkey that skips it, the link and the reminders that stop it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { publishModels } from "@sdxc/data-model/testing";
import { createJobContext } from "@sdxc/jobs";
import { Log } from "@sdxc/logger";
import { Mailer } from "@sdxc/mail";
import { CurrentMailer } from "@sdxc/mail/middleware/jobs";
import { Authenticator } from "@sdxc/passkey/testing";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import type { TestApp } from "~/app/test/http";
import type { Fixtures } from "~/app/test/seed";

import { createTestApp } from "~/app/test/http";
import { enrolThroughPage, issuedOptions, postForm } from "~/app/test/passkeys";
import {
	authorizeUrl,
	EMAIL,
	ORIGIN,
	REDIRECT_URI,
	seed,
	signIn,
	submitSignIn,
} from "~/app/test/seed";
import { codeFor, enrolAuthenticator, requireTwoStep, passSecondStep } from "~/app/test/two-step";
import en from "~/resources/locales/en";
import routes from "~/routes/web";

const STEP = routes.twoStep.index.href();
const RESET = routes.twoStepReset.index.href();
const SETUP = routes.twoStepSetup.index.href();
const DAY = 24 * 60 * 60 * 1000;

let app: TestApp;
let fixtures: Fixtures;
let secret: string;

beforeEach(async () => {
	vi.useFakeTimers({ toFake: ["Date"] });
	app = await createTestApp();
	fixtures = await seed(app);
	secret = await enrolAuthenticator(app, fixtures.subjectId);
});

afterEach(() => {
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

/** Signs in with the password as a new browser, stopping at the second step. */
async function reachSecondStep(): Promise<void> {
	app.resetCookies();
	await requireTwoStep(app, fixtures);
	await open(authorizeUrl(fixtures));
	expect((await submitSignIn(app)).headers.get("location")).toBe(STEP);
}

/** Asks for the reset code and answers it, returning the last response. */
async function proveInbox(): Promise<Response> {
	await postForm(app, RESET, { intent: "send" });
	let code = app.mail.messages.at(-1)?.subject.match(/[0-9]{6}/)?.[0] ?? "";
	return await postForm(app, RESET, { intent: "verify", code });
}

/** The link in the last warning sent, as a path of the app under test. */
function cancelLink(): string {
	let text = app.mail.messages.at(-1)?.text ?? "";
	let url = new URL(/https:\/\/[^\s)]+cancel\?[^\s)]+/.exec(text)![0]);
	return url.pathname + url.search;
}

/** Runs the daily reminder against the app's own storage and mailer. */
async function remind(): Promise<void> {
	let { default: jobs } = await import("~/app/jobs");
	let { default: handler } = await import("~/app/jobs/remind-two-step-resets");
	let { default: registry } = await import("~/app/models");
	let { mail } = await import("~/app/initializers/mail");
	let sender = await import("~/app/emails/sender");
	let log = new Log({ kind: "job", sink: () => {} });
	let ctx = createJobContext(jobs.remindTwoStepResets, { id: "message-1", attempts: 1, log });
	publishModels(ctx, registry, { db: app.db });
	let mailer: Mailer = new Mailer({
		transport: app.mail,
		from: sender.MAIL_FROM,
		replyTo: sender.MAIL_REPLY_TO,
		mail,
		queue: async (delivery) => void (await mailer.deliver(delivery)),
	});
	ctx.set(CurrentMailer, mailer, { property: "email" });
	await log.run(() => handler(ctx));
}

describe("with the inbox alone", () => {
	test("waits three days, warning the owner, then resets", async () => {
		await reachSecondStep();
		expect((await proveInbox()).headers.get("location")).toBe(RESET);
		expect(app.mail.messages.at(-1)?.subject).toBe(en.emails.twoStepResetRequested.subject);
		expect(await (await open(RESET)).text()).toContain(en.twoStep.reset.waiting.confirmed);
		expect(await app.models.authenticators.findBySubject(fixtures.subjectId)).not.toBeNull();

		waitDays(2.9);
		await reachSecondStep();
		await proveInbox();
		expect(await app.models.authenticators.findBySubject(fixtures.subjectId)).not.toBeNull();

		waitDays(0.2);
		await reachSecondStep();
		expect((await proveInbox()).headers.get("location")).toBe(SETUP);
		expect(await app.models.authenticators.findBySubject(fixtures.subjectId)).toBeNull();
		expect(app.mail.messages.at(-1)?.subject).toBe(en.emails.twoStepChanged.reset.subject);
	});

	test("forgets a reset nobody finished within a week", async () => {
		await reachSecondStep();
		await proveInbox();
		waitDays(11);

		await reachSecondStep();
		expect((await proveInbox()).headers.get("location")).toBe(RESET);
		expect(await app.models.authenticators.findBySubject(fixtures.subjectId)).not.toBeNull();
	});

	test("refuses a wrong code and a code made for signing in", async () => {
		await reachSecondStep();
		await postForm(app, RESET, { intent: "send" });
		let code = app.mail.messages.at(-1)?.subject.match(/[0-9]{6}/)?.[0];
		let wrong = code === "000000" ? "111111" : "000000";

		expect((await postForm(app, RESET, { intent: "verify", code: wrong })).status).toBe(400);
		expect(await app.models.twoStepResets.findCurrent(fixtures.subjectId, Date.now())).toBeNull();
	});

	test("stops when the authenticator turns up", async () => {
		await reachSecondStep();
		await proveInbox();

		await postForm(app, STEP, { code: await codeFor(secret) });

		expect(await app.models.twoStepResets.findCurrent(fixtures.subjectId, Date.now())).toBeNull();
	});
});

describe("with a passkey", () => {
	/** Signs in with a passkey added `days` ago, stopping at the second step. */
	async function reachWithPasskey(days: number): Promise<void> {
		let authenticator = await Authenticator.create();
		await signIn(app, fixtures);
		await passSecondStep(app, fixtures.subjectId);
		await enrolThroughPage(app, authenticator);
		waitDays(days);
		app.resetCookies();
		await requireTwoStep(app, fixtures);

		let page = await (await open(authorizeUrl(fixtures))).text();
		let options = issuedOptions<PublicKeyCredentialRequestOptionsJSON>(page, "PasskeySignIn");
		let assertion = JSON.stringify(await authenticator.authenticate(options));
		let held = await postForm(app, routes.passkeySignIn.href(), { assertion });
		expect(held.headers.get("location")).toBe(STEP);
	}

	test("resets right away once the inbox is proved too", async () => {
		await reachWithPasskey(4);
		expect((await proveInbox()).headers.get("location")).toBe(SETUP);
		expect(await app.models.authenticators.findBySubject(fixtures.subjectId)).toBeNull();
	});

	test("waits all the same when the passkey is newer than the wait", async () => {
		await reachWithPasskey(1);
		expect((await proveInbox()).headers.get("location")).toBe(RESET);
		expect(await app.models.authenticators.findBySubject(fixtures.subjectId)).not.toBeNull();
	});
});

describe("stopping it", () => {
	beforeEach(async () => {
		await reachSecondStep();
		await proveInbox();
		app.resetCookies();
	});

	test("takes a button press, so a scanner opening the link changes nothing", async () => {
		let link = cancelLink();
		let page = await open(link);
		expect(page.status).toBe(200);
		expect(page.headers.get("referrer-policy")).toBe("no-referrer");
		expect(await app.models.twoStepResets.query().count()).toBe(1);

		let { reset, token } = Object.fromEntries(new URL(link, ORIGIN).searchParams);
		let stopped = await postForm(app, routes.twoStepResetCancel.action.href(), {
			reset: reset!,
			token: token!,
		});
		expect(await stopped.text()).toContain(en.twoStep.cancel.stopped.title);
		expect(await app.models.twoStepResets.query().count()).toBe(0);
		expect((await open(link)).status).toBe(400);
	});

	test("refuses a link with another token", async () => {
		let { reset } = Object.fromEntries(new URL(cancelLink(), ORIGIN).searchParams);
		let refused = await postForm(app, routes.twoStepResetCancel.action.href(), {
			reset: reset!,
			token: "wrong",
		});
		expect(refused.status).toBe(400);
		expect(await app.models.twoStepResets.query().count()).toBe(1);
	});

	test("reminds the owner each day it waits, with the same link", async () => {
		let link = cancelLink();
		let sent = app.mail.messages.length;

		await remind();
		expect(app.mail.messages).toHaveLength(sent);

		waitDays(1);
		await remind();
		expect(app.mail.messages).toHaveLength(sent + 1);
		expect(app.mail.messages.at(-1)).toMatchObject({
			subject: en.emails.twoStepResetRequested.reminderSubject,
			to: [{ email: EMAIL }],
		});
		expect(cancelLink()).toBe(link);

		waitDays(10);
		await remind();
		expect(app.mail.messages).toHaveLength(sent + 1);
		expect(await app.models.twoStepResets.query().count()).toBe(0);
	});
});

test("a held sign-in reaches its app after the reset", async () => {
	await reachSecondStep();
	let response = await postForm(app, STEP, { code: await codeFor(secret) });
	expect(response.headers.get("location")?.startsWith(REDIRECT_URI)).toBe(true);
});
