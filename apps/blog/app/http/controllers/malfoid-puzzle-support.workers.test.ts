/**
 * Drives Malfoid Puzzle's support page through the real router inside workerd, against the
 * local session KV and rate-limit binding, with mail captured by a memory transport: the page
 * in both languages, a delivered request and its confirmation, validation, delivery failure
 * and the honeypot. Each request's spam filter is the test's own, so no reputation service is
 * ever called.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { NormalizedMessage, SentMessage, Transport } from "@sdxc/mail";
import type { Result } from "@sdxc/result";
import type { SpamFilter } from "@sdxc/spam";

import { MailError } from "@sdxc/mail";
import { MemoryTransport } from "@sdxc/mail/memory";
import { failure } from "@sdxc/result";
import { createSpamFilter } from "@sdxc/spam";
import { env } from "cloudflare:test";
import { describe, expect, test } from "vitest";

import { createWebRouter } from "~/app/initializers/router";
import { MALFOID_PUZZLE_SENDER } from "~/app/services/support-desk";

const ORIGIN = "https://blog.test";
const PATH = "/apps/malfoid/puzzle/support";
const INBOX = "support-inbox@example.com";

/** A transport whose provider refuses every message, as a rejected send does. */
class RejectingTransport implements Transport {
	async send(_message: NormalizedMessage): Promise<Result<SentMessage, MailError>> {
		return failure(new MailError("rejected"));
	}
}

/** A full `App.Env` over the real bindings, with the secrets a local run cannot read. */
function environment(overrides: Partial<App.Env> = {}): App.Env {
	return {
		IS_PROD: false,
		CLIENT_ID: "test",
		CLIENT_SECRET: "test",
		COOKIE_SESSION_SECRET: "test",
		AUTH: env.AUTH,
		REDIRECTS: env.REDIRECTS,
		CACHE: env.CACHE,
		MCP_RATE_LIMITER: undefined,
		SUPPORT_INBOX: INBOX,
		SUPPORT_RATE_LIMITER: env.SUPPORT_RATE_LIMITER,
		waitUntil: () => {},
		...overrides,
	};
}

/** A client address of its own per call, so one test never spends another's budget. */
function uniqueAddress() {
	let bytes = crypto.getRandomValues(new Uint8Array(2));
	return `10.${bytes[0]}.${bytes[1]}.${Math.floor(Math.random() * 250) + 1}`;
}

/** The honeypot fields a rendered form carries, read from its HTML as a browser would post them. */
function honeypotFields(html: string) {
	let token = html.match(/<input type="hidden" name="(hp-token)" value="([^"]+)"/);
	let trap = html.match(/<input type="text" id="(hp_[a-z]+)"/);
	if (!token?.[1] || !token[2] || !trap?.[1])
		throw new Error("the page rendered no honeypot fields");
	return { tokenField: token[1], token: token[2], trapField: trap[1] };
}

/** The honeypot fields of a freshly loaded support page. */
async function issuedFields() {
	return honeypotFields(await (await load()).text());
}

/**
 * A valid submission carrying the honeypot fields of a freshly loaded page, with any field
 * replaced and the trap set to `trap`.
 */
async function submission(fields: Record<string, string> = {}, trap = "") {
	let honeypot = await issuedFields();
	return new URLSearchParams({
		name: "Ada Lovelace",
		email: "ada@example.com",
		topic: "Bug report",
		platform: "iPhone",
		osVersion: "iOS 26.1",
		appVersion: "1.0",
		message:
			"Save says it can't add the picture.\n\nSteps: solve a puzzle, open the gallery, tap Save.",
		[honeypot.tokenField]: honeypot.token,
		[honeypot.trapField]: trap,
		...fields,
	});
}

interface SubmitOptions {
	transport?: Transport;
	/** @default a filter with no checks, so every valid request is ham */
	spamFilter?: SpamFilter;
	env?: Partial<App.Env>;
	address?: string;
	headers?: Record<string, string>;
}

/** Posts the form the way a same-origin browser does. */
function submit(body: URLSearchParams, options: SubmitOptions = {}) {
	let app = createWebRouter(environment(options.env), {
		mailTransport: options.transport,
		spamFilter: options.spamFilter ?? createSpamFilter({ checks: [] }),
	});
	return app.fetch(
		new Request(new URL(PATH, ORIGIN), {
			method: "POST",
			redirect: "manual",
			headers: {
				"content-type": "application/x-www-form-urlencoded",
				"sec-fetch-site": "same-origin",
				"cf-connecting-ip": options.address ?? uniqueAddress(),
				...options.headers,
			},
			body,
		}),
	);
}

/** Loads the page, carrying a session cookie when one is given, and any further headers. */
function load(cookie?: string, headers: Record<string, string> = {}) {
	let app = createWebRouter(environment());
	return app.fetch(
		new Request(new URL(PATH, ORIGIN), { headers: { ...(cookie ? { cookie } : {}), ...headers } }),
	);
}

describe("GET /apps/malfoid/puzzle/support", () => {
	test("renders the answers, then the support form posting to the same address", async () => {
		let response = await load();
		let html = await response.text();

		expect(response.status).toBe(200);
		expect(html).toMatch(/<html lang="en" class="system malfoid-puzzle/);
		expect(html).toContain('id="how-to-play"');
		expect(html).toContain('action="/apps/malfoid/puzzle/support"');
		expect(html).toContain("Send support request");
		expect(html).toContain('href="/apps/malfoid/puzzle/privacy"');
		expect(html).not.toContain("mailto:");
		expect(html.indexOf('id="how-to-play"')).toBeLessThan(
			html.indexOf('action="/apps/malfoid/puzzle/support"'),
		);
	});

	test("offers the game's topics and only the iPhone among devices", async () => {
		let html = await (await load()).text();

		expect(html).toContain('<option value="Saving or sharing"');
		expect(html).toContain('<option value="Gallery or records"');
		expect(html).toContain('<option value="iPhone"');
		expect(html).not.toContain('<option value="iPad"');
	});

	test("renders the honeypot trap", async () => {
		let html = await (await load()).text();

		expect(() => honeypotFields(html)).not.toThrow();
	});
});

describe("/apps/malfoid/puzzle/support in Spanish", () => {
	test("renders the form with voseo for a Spanish reader, posting the same values", async () => {
		let response = await load(undefined, { "accept-language": "es-MX" });
		let html = await response.text();

		expect(response.headers.get("content-language")).toBe("es-AR");
		expect(html).toMatch(/<html lang="es-AR"/);
		expect(html).toContain("Elegí un tema");
		expect(html).toContain('<option value="Saving or sharing"');
		expect(html).toContain("Guardar o compartir");
		expect(html).toContain('href="/apps/malfoid/puzzle/privacy?lang=es-AR"');
		expect(html).toContain(
			'property="og:image" content="https://sergiodxa.com/apps/malfoid/puzzle/branding/social-card-support.es-AR.jpg"',
		);
	});

	test("reports invalid fields in Spanish and keeps ?lang= on the confirmation", async () => {
		let invalid = await submit(await submission({ email: "" }), {
			headers: { "accept-language": "es-AR" },
		});
		expect(invalid.status).toBe(400);
		expect(await invalid.text()).toContain("Escribí tu email para que pueda responderte.");

		let transport = new MemoryTransport();
		let sent = await submit(await submission(), {
			transport,
			headers: { "accept-language": "es-AR" },
		});
		expect(sent.status).toBe(303);
		expect(sent.headers.get("location")).toBe(`${PATH}?lang=es-AR`);
	});
});

describe("POST /apps/malfoid/puzzle/support", () => {
	test("mails the request from the game's sender, replying to the visitor, then confirms once", async () => {
		let transport = new MemoryTransport();
		let response = await submit(await submission(), { transport });

		expect(response.status).toBe(303);
		expect(response.headers.get("location")).toBe(PATH);

		let message = transport.last;
		expect(transport.messages).toHaveLength(1);
		expect(message?.to).toEqual([{ email: INBOX }]);
		expect(message?.from).toEqual(MALFOID_PUZZLE_SENDER);
		expect(message?.replyTo).toEqual([{ email: "ada@example.com", name: "Ada Lovelace" }]);
		expect(message?.subject).toBe("[Malfoid Puzzle] Bug report on iPhone");
		expect(message?.text).toContain("Steps: solve a puzzle");

		let cookie = response.headers.get("set-cookie")?.split(";")[0];
		expect(cookie).toBeDefined();

		let confirmation = await (await load(cookie)).text();
		expect(confirmation).toContain("Your support request has been sent.");
		expect(confirmation).not.toContain('name="message"');
	});

	test("rejects invalid fields, keeping the values and sending nothing", async () => {
		let transport = new MemoryTransport();
		let response = await submit(
			await submission({ email: "not-an-email", topic: "Refund", message: "Help me please now" }),
			{ transport },
		);
		let html = await response.text();

		expect(response.status).toBe(400);
		expect(transport.messages).toHaveLength(0);
		expect(html).toContain("Enter a valid email address, like name@example.com.");
		expect(html).toContain("Choose a topic.");
		expect(html).toContain('value="not-an-email"');
	});

	test("refuses a device the game does not run on", async () => {
		let transport = new MemoryTransport();
		let response = await submit(await submission({ platform: "iPad" }), { transport });

		expect(response.status).toBe(400);
		expect(await response.text()).toContain("Choose the device you're using.");
		expect(transport.messages).toHaveLength(0);
	});

	test("reports a rejected delivery as an error and preserves the message", async () => {
		let response = await submit(await submission(), { transport: new RejectingTransport() });
		let html = await response.text();

		expect(response.status).toBe(503);
		expect(html).toContain("I couldn't send your request.");
		expect(html).toContain("Steps: solve a puzzle");
	});

	test("answers a filled honeypot like a success without sending", async () => {
		let transport = new MemoryTransport();
		let response = await submit(await submission({}, "https://spam.example"), { transport });

		expect(response.status).toBe(303);
		expect(transport.messages).toHaveLength(0);
	});
});
