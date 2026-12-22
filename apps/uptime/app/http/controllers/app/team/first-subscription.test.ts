/**
 * Tests for an owner's first subscription across the requests it spans: the checkout that
 * leaves the note, the dashboard it returns to, and the status route polled in between. One
 * router and one session cookie stand for one browser, so a replay is a second real request.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Checkout } from "@sdxc/billing";
import type { RemixNode } from "remix/component";
import type { Database } from "remix/data-table";
import type { Middleware, RequestContext, RequestHandler } from "remix/router";

import { attribution } from "@sdxc/attribution/middleware";
import billing from "@sdxc/billing/middleware";
import { database } from "@sdxc/database-middleware";
import { createTranslator } from "@sdxc/i18n";
import { log } from "@sdxc/logger/middleware";
import { unwrap } from "@sdxc/result";
import { generateUUID } from "@sdxc/uuid/v4";
import { renderToStream } from "remix/component/server";
import { createCookie } from "remix/cookie";
import { asyncContext } from "remix/middleware/async-context";
import { Auth } from "remix/middleware/auth";
import { renderWith } from "remix/middleware/render";
import { session } from "remix/middleware/session";
import { createRouter } from "remix/router";
import { createMemorySessionStorage } from "remix/session-storage/memory";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import type { Viewer } from "~/app/http/middleware/auth";
import type { SelectMembership, SelectTeam } from "~/database/schema";

import { teamAccess } from "~/app/http/middleware/access";
import models from "~/app/http/middleware/models";
import {
	createActiveSubscription,
	createRevokedSubscription,
	createTestBilling,
} from "~/app/test/billing";
import { createTestDatabase } from "~/app/test/db";
import { testAssets } from "~/app/test/document-assets";
import { memberships, teams } from "~/database/schema";
import en from "~/resources/locales/en";
import routes from "~/routes/web";

import checkout from "./checkout";
import dashboard from "./dashboard";
import subscriptionStatus from "./subscription-status";

vi.spyOn(console, "info").mockImplementation(() => {});

/** The toast the celebration shows on the fixture's team. */
const MESSAGE = "Monitoring is on for Acme.";

let { intl } = createTranslator({
	resources: { en },
	supportedLanguages: ["en"],
	fallbackLanguage: "en",
})();

let db: Database;
let team: SelectTeam;

beforeEach(async () => {
	db = createTestDatabase().db;
	team = await db.create(
		teams,
		{ id: generateUUID(), owner_id: "owner-1", name: "Acme", slug: "acme", logo: null },
		{ touch: true, returnRow: true },
	);
});

afterEach(() => {
	vi.useRealTimers();
});

function createHtmlRenderer(ctx: RequestContext) {
	return async function render(node: RemixNode, init?: ResponseInit) {
		let stream = renderToStream(node, {
			frameSrc: ctx.request.url,
			resolveFrame: async () => "",
		});
		let headers = new Headers(init?.headers);
		headers.set("content-type", "text/html; charset=utf-8");
		return new Response(stream, { ...init, headers });
	};
}

/** Signs the request in as `membership`'s person. */
function signedIn(membership: SelectMembership): Middleware {
	return (ctx, next) => {
		ctx.team = team;
		ctx.teams = [team];
		ctx.membership = membership;
		ctx.locale = "en";
		ctx.intl = intl;
		ctx.set(Auth, {
			ok: true,
			identity: {
				id: membership.subject_id,
				name: "Viewer",
				email: "viewer@example.com",
				avatar: "",
			} satisfies Viewer,
			method: "test",
		});
		return teamAccess(ctx, next);
	};
}

/** One browser signed in as `subjectId`, keeping its session cookie between requests. */
async function browser(subjectId = "owner-1") {
	let membership = await db.create(
		memberships,
		{ id: generateUUID(), subject_id: subjectId, team_id: team.id, role: "admin" },
		{ touch: true, returnRow: true },
	);
	let platform = createTestBilling();
	await unwrap(platform.customers.create({ email: "o@example.com", externalId: "owner-1" }));

	let router = createRouter({
		middleware: [
			asyncContext(),
			database(db),
			models(),
			session(
				createCookie("uptime:session", { path: "/", secrets: ["test-secret"] }),
				createMemorySessionStorage(),
			),
			log() as Middleware,
			billing({ provider: platform }),
			attribution({ store: "session" }),
			testAssets(),
			renderWith(createHtmlRenderer) as Middleware,
		],
	});
	for (let [route, action] of [
		[routes.app.team.checkout, checkout],
		[routes.app.team.dashboard.index, dashboard],
		[routes.app.team.subscriptionStatus, subscriptionStatus],
	] as const) {
		router.map(route, {
			middleware: [signedIn(membership)],
			handler: (action as unknown as { handler: RequestHandler<any> }).handler,
		});
	}

	let cookie = "";

	/** Requests a page the way the browser would, without following a redirect. */
	async function visitPage(href: string): Promise<Response> {
		let response = await router.fetch(
			new Request(new URL(href, "https://uptime.test"), { headers: { Cookie: cookie } }),
		);
		let set = response.headers.getSetCookie().find((value) => value.startsWith("uptime:session"));
		if (set) cookie = set.split(";")[0]!;
		return response;
	}

	return {
		visitPage,

		/** Opens billing and answers where the hosted page would send the owner back to. */
		async openBilling(): Promise<string> {
			let response = await visitPage(routes.app.team.checkout.href({ team: team.slug }));
			expect(response.status).toBe(303);
			let { checkouts } = platform.native as { checkouts: Map<string, Checkout> };
			let opened = [...checkouts.values()].at(-1);
			return String(opened?.providerData.returnTo);
		},

		/** Opens a dashboard address and answers what it does about the first subscription. */
		async dashboard(href: string) {
			let response = await visitPage(href);
			let body = await response.text();
			return {
				location: response.headers.get("Location"),
				phase: /"phase":"(waiting|confirmed)"/.exec(body)?.[1] ?? null,
				toast: body.includes(MESSAGE),
			};
		},
	};
}

/** What the plain address answers every visit the celebration has nothing to do with. */
const PLAIN = "/app/acme/dashboard";

/** What a marked address that earns nothing answers. */
const SENT_TO_PLAIN = { location: PLAIN, phase: null, toast: false };

/** A visit that celebrates. */
const CELEBRATED = { location: null, phase: "confirmed", toast: true };

describe("an owner's first subscription", () => {
	test("is celebrated on the return from checkout", async () => {
		let owner = await browser();
		let back = await owner.openBilling();
		await createActiveSubscription(db, "owner-1");

		expect(await owner.dashboard(back)).toEqual(CELEBRATED);
	});

	test("is celebrated once, however often the address is opened again", async () => {
		let owner = await browser();
		let back = await owner.openBilling();
		await createActiveSubscription(db, "owner-1");
		await owner.dashboard(back);

		expect(await owner.dashboard(back)).toEqual(SENT_TO_PLAIN);
		expect(await owner.dashboard(back)).toEqual(SENT_TO_PLAIN);
		expect(await owner.dashboard(PLAIN)).toEqual({ location: null, phase: null, toast: false });
	});

	test("waits for a webhook that has not landed, then celebrates", async () => {
		let owner = await browser();
		let back = await owner.openBilling();
		let status = routes.app.team.subscriptionStatus.href({ team: team.slug });

		expect(await owner.dashboard(back)).toEqual({ location: null, phase: "waiting", toast: false });
		expect(await (await owner.visitPage(status)).json()).toEqual({ active: false });

		await createActiveSubscription(db, "owner-1");
		expect(await (await owner.visitPage(status)).json()).toEqual({ active: true });
		expect(await owner.dashboard(back)).toEqual(CELEBRATED);
		expect(await owner.dashboard(back)).toEqual(SENT_TO_PLAIN);
	});

	test("stays quiet at a marked address no checkout led to", async () => {
		let owner = await browser();
		await createActiveSubscription(db, "owner-1");

		expect(await owner.dashboard(`${PLAIN}?checkout=done`)).toEqual(SENT_TO_PLAIN);
	});

	test("keeps the rest of the query when it drops the mark", async () => {
		let owner = await browser();

		let { location } = await owner.dashboard(`${PLAIN}?tab=dns&checkout=done`);
		expect(location).toBe(`${PLAIN}?tab=dns`);
	});

	test("stays quiet for an owner back from the portal", async () => {
		let owner = await browser();
		await createActiveSubscription(db, "owner-1");
		await owner.openBilling();

		expect(await owner.dashboard(PLAIN)).toEqual({ location: null, phase: null, toast: false });
		expect(await owner.dashboard(`${PLAIN}?checkout=done`)).toEqual(SENT_TO_PLAIN);
	});

	test("stays quiet for an owner who subscribes again after a cancellation", async () => {
		let owner = await browser();
		await createRevokedSubscription(db, "owner-1");
		let back = await owner.openBilling();
		await createActiveSubscription(db, "owner-1");

		expect(await owner.dashboard(back)).toEqual(SENT_TO_PLAIN);
	});

	test("stays quiet for a member who opens the owner's address", async () => {
		let owner = await browser();
		let back = await owner.openBilling();
		await createActiveSubscription(db, "owner-1");
		let member = await browser("member-2");

		expect(await member.dashboard(back)).toEqual(SENT_TO_PLAIN);
		expect(await owner.dashboard(back)).toEqual(CELEBRATED);
	});

	test("forgets a checkout opened more than a day ago", async () => {
		vi.useFakeTimers({ toFake: ["Date"] });
		let owner = await browser();
		let back = await owner.openBilling();
		await createActiveSubscription(db, "owner-1");
		vi.setSystemTime(Date.now() + 25 * 60 * 60 * 1000);

		expect(await owner.dashboard(back)).toEqual(SENT_TO_PLAIN);
	});
});

describe("the subscription status route", () => {
	test("answers a member with a 404", async () => {
		await createActiveSubscription(db, "owner-1");
		let member = await browser("member-2");

		let response = await member.visitPage(
			routes.app.team.subscriptionStatus.href({ team: team.slug }),
		);
		expect(response.status).toBe(404);
	});
});
