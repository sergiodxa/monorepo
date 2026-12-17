/**
 * Test-only harness for driving the whole app over HTTP: in-memory Cloudflare bindings, a
 * migrated database, the services production runs on handed to the real router, and a
 * cookie-keeping client that exercises a multi-step flow the way a browser would.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Billing } from "@sdxc/billing";
import type { QueuedEmail, Transport } from "@sdxc/mail";
import type { MediaSafety } from "@sdxc/media-safety";
import type { Database } from "remix/data-table";

import { MemoryBilling } from "@sdxc/billing/providers/memory";
import { createKVNamespace, createR2Bucket, createRateLimit } from "@sdxc/cloudflare-mocks";
import { createJobContext } from "@sdxc/jobs";
import { Mailer } from "@sdxc/mail";
import { MemoryTransport } from "@sdxc/mail/memory";
import { CurrentMailer } from "@sdxc/mail/middleware/jobs";
import { wrap } from "@sdxc/result";
import { KVSessionStorage } from "@sdxc/session-storage-kv";
import { createRecordingCache } from "@sdxc/workers-cache";
import { createCookie } from "remix/cookie";
import { vi } from "vitest";

import type { AuthModels } from "~/app/models";

/** Requests a limiter allows per window when a test does not ask for a smaller budget. */
const DEFAULT_RATE_LIMIT = 1000;

/** Secret every app instance signs its session cookie with under test. */
const COOKIE_SECRET = "test-cookie-secret";

/** Cookie name, KV prefix and TTL the session middleware uses, mirrored for direct writes. */
const SESSION_COOKIE_NAME = "auth:session";
const SESSION_PREFIX = "session:";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30;

/** The five limiter budgets, by the name {@link RateLimiters} exposes each one under. */
export interface RateLimitBudgets {
	token?: number;
	introspect?: number;
	revoke?: number;
	authorize?: number;
	login?: number;
	username?: number;
}

/** How a test wants its app instance configured. */
export interface TestAppOptions {
	/** Per-limiter budgets, so a test can drive one limiter to its threshold. */
	limits?: RateLimitBudgets;
	/**
	 * The billing platform provisioning bills against. Defaults to an empty in-memory
	 * one, so tests unrelated to billing run entirely offline; pass a failing platform
	 * to exercise an outage, or read the default back to assert on provisioning.
	 */
	billing?: Billing;
	/** What pictures are checked with. The check is off by default, as it is without credentials. */
	mediaSafety?: MediaSafety;
	/**
	 * Whether the Turnstile keys are set, which turns the bot check on. It is off by default, as
	 * it is without keys; a test that turns it on answers for Cloudflare with `app/test/turnstile`.
	 * A string turns it on with that secret key.
	 */
	botCheck?: boolean | string;
	/**
	 * Transport every mailer in this instance delivers through. Defaults to a recording
	 * one, so a test reads what the app actually sent; pass a transport that fails to
	 * exercise a send path's behaviour when delivery is refused.
	 */
	mailTransport?: Transport;
	/**
	 * Where `ctx.email.queue()` hands a delivery. Defaults to one that records it on
	 * {@link TestApp.queued} and runs the `email` job; pass one that throws to exercise a
	 * queue that refuses the delivery.
	 */
	mailQueue?: (delivery: QueuedEmail) => Promise<void>;
}

/**
 * Secrets read from `env` at call time, given values no real provider would accept, and the
 * version metadata the health report reads its `releaseId` from.
 */
const TEST_ENV = {
	GITHUB_CLIENT_ID: "test-github-client-id",
	GITHUB_CLIENT_SECRET: "test-github-client-secret",
	POLAR_ACCESS_TOKEN_LOCAL: "test-polar-access-token",
	TWO_STEP_SECRET: "test-two-step-secret-of-enough-length",
	CF_VERSION_METADATA: { id: "test-version-id", tag: "", timestamp: "" },
};

/** The two Turnstile keys an instance with the bot check on has. */
const TURNSTILE_ENV = {
	TURNSTILE_SITE_KEY: "test-site-key",
	TURNSTILE_SECRET_KEY: "test-secret-key",
};

/**
 * Stand-in for the platform's `waitUntil`: the work is already running by the time it is
 * handed over, so this only has to keep a rejection from becoming an unhandled one. A
 * test asserting on a background write yields to the event loop once before reading.
 */
function waitUntil(promise: Promise<unknown>): void {
	void promise.catch(() => {});
}

/**
 * The bindings every app instance shares, as one object that outlives them all. Every module
 * reads `env.KV`/`env.R2` off it live, so `createTestApp` swaps those two properties in
 * place to give each instance fresh storage that already-loaded modules see.
 */
let bindings: Record<string, unknown> = {
	...TEST_ENV,
	KV: createKVNamespace(),
	R2: createR2Bucket(),
	AVATARS: createR2Bucket(),
};

/** Cloudflare's cache, as a recording every app instance shares: a test reads what was cleared. */
export const edgeCache = createRecordingCache();

vi.doMock("cloudflare:workers", () => ({ cache: edgeCache, env: bindings, waitUntil }));

/**
 * The application modules, imported lazily so the `cloudflare:workers` mock above is already
 * installed before any of them captures `env`. Loaded once and cached, so a test file's
 * `beforeEach` always finds a settled import with bindings initialized.
 */
async function loadModules() {
	modules ??= Promise.all([
		import("~/app/initializers/router"),
		import("~/app/services/rate-limiters"),
		import("~/app/test/models"),
		import("~/app/initializers/mail"),
		import("~/app/emails/sender"),
		import("~/app/jobs"),
		import("~/app/jobs/email"),
	]).then(([app, rateLimiters, testModels, mail, sender, jobs, emailJob]) => ({
		createWebRouter: app.createWebRouter,
		RateLimiters: rateLimiters.default,
		createTestModels: testModels.createTestModels,
		mail: mail.mail,
		sender,
		jobs: jobs.default,
		emailJob: emailJob.default,
	}));

	return await modules;
}

/** Cached result of {@link loadModules}, so every instance shares one module graph. */
let modules:
	| Promise<{
			createWebRouter: (typeof import("~/app/initializers/router"))["createWebRouter"];
			RateLimiters: (typeof import("~/app/services/rate-limiters"))["default"];
			createTestModels: (typeof import("~/app/test/models"))["createTestModels"];
			mail: (typeof import("~/app/initializers/mail"))["mail"];
			sender: typeof import("~/app/emails/sender");
			jobs: (typeof import("~/app/jobs"))["default"];
			emailJob: (typeof import("~/app/jobs/email"))["default"];
	  }>
	| undefined;

/** One isolated app instance: its router, its storage, and a cookie-keeping client. */
export interface TestApp {
	/**
	 * The app's router, exposed so a test can map an extra route onto it and exercise guards
	 * before the pages they protect exist: a stub action mapped here still passes through the
	 * whole global middleware chain — the real session, logging and rendering path.
	 */
	router: ReturnType<Awaited<ReturnType<typeof loadModules>>["createWebRouter"]>;
	/** The migrated in-memory database the app publishes as `ctx.db` and binds `ctx.models` to. */
	db: Database;
	/** The app's models bound to {@link TestApp.db}, for seeding and asserting through the model layer. */
	models: AuthModels;
	/** The KV namespace backing sessions and authorization codes. */
	kv: ReturnType<typeof createKVNamespace>;
	/** The bucket the signing keys are generated into on first use. */
	r2: ReturnType<typeof createR2Bucket>;
	/** The bucket profile pictures are stored in, one object per account. */
	avatars: ReturnType<typeof createR2Bucket>;
	/** The billing platform this instance bills against, so a test reads back what it provisioned. */
	billing: Billing;
	/**
	 * The recording transport this instance's mail is delivered through, so a test asserts
	 * on the messages the app actually produced. Stays empty when a test option supplies a
	 * different transport.
	 */
	mail: MemoryTransport;
	/**
	 * Every delivery `ctx.email.queue()` handed the `email` job, in order. Each one is also run
	 * through the real job handler at once, so {@link TestApp.mail} holds what the job sent.
	 */
	queued: QueuedEmail[];
	/**
	 * Sends a request through the router, carrying cookies from previous responses so a
	 * session survives across calls.
	 */
	fetch(request: Request): Promise<Response>;
	/** Discards stored cookies, which is how a test starts as a different visitor. */
	resetCookies(): void;
	/**
	 * Puts a token pair into a real browser session and hands the client the signed cookie
	 * naming it, writing through the same storage and secret the app itself uses, so what a
	 * test sets up is what the session middleware reads back.
	 */
	signIn(accessToken: string, refreshToken: string): Promise<void>;
}

/**
 * Runs `work` against a bucket that refuses every read, reaching the answers this server
 * gives for signing keys it cannot load. Held keys are dropped on entry and on exit, and the
 * service module is imported inside to stay below the `cloudflare:workers` mock.
 *
 * @param app - The instance whose bucket refuses the reads.
 * @param work - The requests to run while the keys are unreadable.
 * @returns Whatever `work` returned.
 */
export async function withUnreadableSigningKeys<T>(
	app: TestApp,
	work: () => Promise<T>,
): Promise<T> {
	let { invalidateSigningKeys } = await import("~/app/services/signing-keys");

	let bucket = app.r2 as unknown as Record<string, unknown>;
	let stored = { get: bucket.get, list: bucket.list, put: bucket.put };
	let refuse = () => Promise.reject(new Error("The bucket is unavailable"));

	bucket.get = refuse;
	bucket.list = refuse;
	bucket.put = refuse;
	invalidateSigningKeys();

	try {
		return await work();
	} finally {
		Object.assign(bucket, stored);
		invalidateSigningKeys();
	}
}

/**
 * Builds an app instance with fresh KV and R2 bindings, kept in a local reference so it
 * keeps its own storage once a later call points the shared bindings elsewhere, and hands
 * the router its database, limiters and transport so a test drives the real middleware ch
 */
export async function createTestApp(options: TestAppOptions = {}): Promise<TestApp> {
	let { createWebRouter, RateLimiters, createTestModels, mail, sender, jobs, emailJob } =
		await loadModules();

	let appKv = createKVNamespace();
	let appR2 = createR2Bucket();
	let avatars = createR2Bucket();

	bindings.KV = appKv;
	bindings.R2 = appR2;
	bindings.AVATARS = avatars;
	for (let [name, value] of Object.entries(TURNSTILE_ENV)) {
		bindings[name] = options.botCheck ? value : "";
	}
	if (typeof options.botCheck === "string") bindings.TURNSTILE_SECRET_KEY = options.botCheck;

	let { db, models } = createTestModels();

	let recorder = new MemoryTransport();
	let mailTransport: Transport = options.mailTransport ?? recorder;

	let queued: QueuedEmail[] = [];

	/**
	 * Stands in for the queue: records the delivery, then runs the `email` job on it with a
	 * mailer over this instance's transport. The job's retry or give-up stays the job's, as on
	 * a real queue, so a refused delivery never reaches the request that enqueued it.
	 */
	async function mailQueue(delivery: QueuedEmail): Promise<void> {
		queued.push(delivery);
		let ctx = createJobContext(jobs.email, {
			id: `email-${queued.length}`,
			attempts: 1,
			input: delivery,
		});
		let mailer = new Mailer({
			transport: mailTransport,
			from: sender.MAIL_FROM,
			replyTo: sender.MAIL_REPLY_TO,
			mail,
		});
		ctx.set(CurrentMailer, mailer, { property: "email" });
		await wrap(async () => await emailJob(ctx));
	}

	let limiters = new RateLimiters({
		token: createRateLimit({ limit: options.limits?.token ?? DEFAULT_RATE_LIMIT }),
		introspect: createRateLimit({ limit: options.limits?.introspect ?? DEFAULT_RATE_LIMIT }),
		revoke: createRateLimit({ limit: options.limits?.revoke ?? DEFAULT_RATE_LIMIT }),
		authorize: createRateLimit({ limit: options.limits?.authorize ?? DEFAULT_RATE_LIMIT }),
		login: createRateLimit({ limit: options.limits?.login ?? DEFAULT_RATE_LIMIT }),
		username: createRateLimit({ limit: options.limits?.username ?? DEFAULT_RATE_LIMIT }),
	});

	let billing = options.billing ?? new MemoryBilling();

	let router = createWebRouter({
		kv: appKv,
		cookieSecret: COOKIE_SECRET,
		secure: false,
		billing,
		db,
		limiters,
		mediaSafety: options.mediaSafety,
		mailTransport,
		mailQueue: options.mailQueue ?? mailQueue,
	});
	let cookies = new Map<string, string>();

	return {
		router,
		db,
		models,
		kv: appKv,
		r2: appR2,
		avatars,
		billing,
		mail: recorder,
		queued,
		resetCookies() {
			cookies.clear();
		},
		async signIn(accessToken, refreshToken) {
			let storage = new KVSessionStorage(appKv, {
				ttlSeconds: SESSION_TTL_SECONDS,
				prefix: SESSION_PREFIX,
			});

			let session = await storage.read(null);
			session.set("accessToken", accessToken);
			session.set("refreshToken", refreshToken);

			let id = await storage.save(session);
			if (!id) throw new Error("The session was not persisted");

			let serialized = await createCookie(SESSION_COOKIE_NAME, {
				secrets: [COOKIE_SECRET],
			}).serialize(JSON.stringify({ value: id, expires: Date.now() + SESSION_TTL_SECONDS * 1000 }));

			let pair = serialized.split(";")[0]!;
			let separator = pair.indexOf("=");
			cookies.set(pair.slice(0, separator), pair.slice(separator + 1));
		},
		async fetch(request) {
			if (cookies.size > 0 && !request.headers.has("cookie")) {
				request.headers.set(
					"cookie",
					[...cookies].map(([name, value]) => `${name}=${value}`).join("; "),
				);
			}

			let response = await router.fetch(request);

			for (let header of response.headers.getSetCookie()) {
				let pair = header.split(";")[0];
				if (!pair) continue;
				let separator = pair.indexOf("=");
				if (separator < 0) continue;
				cookies.set(pair.slice(0, separator), pair.slice(separator + 1));
			}

			return response;
		},
	};
}
