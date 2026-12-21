/**
 * The route checks every demo app passes through the real router: each screen and in-app link
 * answers, a missing screen answers the app's 404, toasts and prefetches stay safe. One test file
 * per app calls it, so the apps' crawls spread across workers instead of queueing in one file.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { fetchApp } from "~/app/test/router";
import {
	DEMO_APP_TOAST_PARAM,
	demoAppActionHref,
	demoAppHref,
	findDemoApp,
} from "~/resources/views/demo-apps";

/**
 * How many links of one shape the crawl fetches: enough to cover every filter and tab, few
 * enough that a page of diffs, whose every line links to the comment form, stays quick.
 */
const LINKS_PER_SHAPE = 24;

/**
 * How many links one app's crawl fetches at most, shared round-robin across its link shapes so
 * every shape answers at least once. A search screen whose filters combine into hundreds of shapes
 * stays within the test's time limit on a slow runner.
 */
const LINKS_PER_APP = 400;

/**
 * Milliseconds one app's crawl may take. The largest renders over 300 pages, about 12 seconds
 * alone and a minute on a CI runner whose cores every other test file shares.
 */
const CRAWL_TIMEOUT_MS = 180_000;

/** The apps whose shell carries no workspace and user menus. */
const APPS_WITHOUT_ACCOUNT_MENUS = new Set([
	"bocado",
	"chorus",
	"hangwell",
	"murmur",
	"pinhole",
	"tuppence",
	"vesper",
	"wayfern",
]);

/** What a link asks of its page: its path and the names of its query parameters. */
function linkShape(path: string): string {
	let url = new URL(path, "http://localhost");
	let names = [...new Set(url.searchParams.keys())].sort().join("&");
	return `${url.pathname}?${names}`;
}

/**
 * Picks the links to fetch: the first link of every shape, then each shape's next one in turn,
 * until `budget` is spent; every shape is always included, even past the budget.
 */
function pickLinks(shapes: Iterable<Set<string>>, budget: number): string[] {
	let queues = [...shapes].map((shaped) => [...shaped]);
	let picked: string[] = [];
	for (let round = 0; round < LINKS_PER_SHAPE; round++) {
		for (let queue of queues) {
			let link = queue[round];
			if (link !== undefined && (round === 0 || picked.length < budget)) picked.push(link);
		}
	}
	return picked;
}

/** Counts the `<h1>` elements a rendered page holds. */
function countH1(body: string): number {
	return [...body.matchAll(/<h1[\s>]/g)].length;
}

/**
 * Registers the route checks for the demo app at `slug`. The app loads once, inside the first
 * test that reads it, so a file holds one app's work and nothing else.
 *
 * @example describeDemoAppRoutes("pulse")
 */
export function describeDemoAppRoutes(slug: string): void {
	let loaded: ReturnType<typeof findDemoApp> | undefined;
	let load = async () => {
		loaded ??= findDemoApp(slug);
		let app = await loaded;
		expect(app, `a demo app named ${slug}`).not.toBeNull();
		return app!;
	};

	describe(`GET /showcase/${slug}/demo`, () => {
		test("every screen answers with one h1 and stays out of search", async () => {
			let app = await load();
			expect(app.screens).toContain("");
			for (let screen of app.screens) {
				let response = await fetchApp(demoAppHref(slug)(screen));
				let body = await response.text();

				expect(response.status, screen).toBe(200);
				expect(body, screen).toMatch(/<meta name="robots" content="noindex, nofollow"/);
				expect(countH1(body), screen).toBe(1);
				expect(body, screen).not.toContain("[object Object]");
			}
		});

		test("every link inside the app answers", { timeout: CRAWL_TIMEOUT_MS }, async () => {
			let app = await load();
			let root = demoAppHref(slug)();
			let links = new Map<string, Set<string>>();
			for (let screen of app.screens) {
				let body = await (await fetchApp(demoAppHref(slug)(screen))).text();
				for (let [, href] of body.matchAll(/(?<![\w-])href="([^"#]+)/g)) {
					let path = href!.replaceAll("&amp;", "&");
					if (path === root || path.startsWith(`${root}/`) || path.startsWith(`${root}?`)) {
						let shaped = links.get(linkShape(path)) ?? new Set<string>();
						if (shaped.size < LINKS_PER_SHAPE) shaped.add(path);
						links.set(linkShape(path), shaped);
					}
				}
			}

			for (let link of pickLinks(links.values(), LINKS_PER_APP)) {
				expect((await fetchApp(link)).status, link).toBe(200);
			}
		});

		test("a missing screen answers the app's own 404", async () => {
			let response = await fetchApp(demoAppHref(slug)("no-such-screen/at-all"));
			let body = await response.text();

			expect(response.status).toBe(404);
			expect(countH1(body)).toBe(1);
			expect(body).toMatch(/<meta name="robots" content="noindex, nofollow"/);
		});

		test.skipIf(APPS_WITHOUT_ACCOUNT_MENUS.has(slug))(
			"the workspace and user rows open real menus, with Sign out back to the gallery",
			async () => {
				let body = await (await fetchApp(demoAppHref(slug)())).text();
				let targets = [...body.matchAll(/<button\b[^>]*aria-haspopup="menu"[^>]*>/g)].map(
					([tag]) => /commandfor="([^"]+)"/.exec(tag)?.[1],
				);

				expect(targets).toEqual([`${slug}-workspace-menu`, `${slug}-user-menu`]);
				for (let id of targets) expect(body).toContain(`id="${id}"`);
				expect(body).toMatch(/href="\/showcase\?kind=demo"[^>]*>Sign out</);
			},
		);

		test("prefetches only safe in-app pages, and its nav and rows on intent", async () => {
			let app = await load();
			let root = demoAppHref(slug)();
			let prefetched = 0;
			for (let screen of app.screens) {
				let body = await (await fetchApp(demoAppHref(slug)(screen))).text();
				for (let [tag] of body.matchAll(/<a\b[^>]*data-rmx-prefetch="[^"]+"[^>]*>/g)) {
					let href = /href="([^"]+)"/.exec(tag)?.[1] ?? "";
					expect(href, tag).toMatch(new RegExp(`^${root}(/|\\?|$)`));
					expect(href, tag).not.toContain("toast=");
					prefetched++;
				}
			}
			expect(prefetched).toBeGreaterThan(app.screens.length);
		});

		test("drops a one-time toast from every prefetched link on the page it greets", async () => {
			let app = await load();
			let key = Object.keys(app.toasts)[0]!;
			for (let screen of app.screens) {
				let separator = screen.includes("?") ? "&" : "?";
				let path = `${demoAppHref(slug)(screen)}${separator}${DEMO_APP_TOAST_PARAM}=${key}.1a2b3c4d`;
				let body = await (await fetchApp(path)).text();
				let carrying = [...body.matchAll(/<a\b[^>]*data-rmx-prefetch="[^"]+"[^>]*>/g)]
					.map(([tag]) => tag)
					.filter((tag) => tag.includes("toast="));
				expect(carrying, path).toEqual([]);
			}
		});

		test("varies by X-Remix-Target, and a name it owns no frame for still answers the screen", async () => {
			let page = await fetchApp(demoAppHref(slug)());
			let unknown = await fetchApp(demoAppHref(slug)(), {
				headers: { "X-Remix-Frame": "true", "X-Remix-Target": "no-such-frame" },
			});

			expect(page.headers.get("Vary")).toContain("X-Remix-Target");
			expect(unknown.headers.get("Vary")).toContain("X-Remix-Target");
			expect(await unknown.text()).toMatch(/^<!DOCTYPE html>/i);
		});

		test("shows a toast only when it names one", async () => {
			let app = await load();
			let [key, toast] = Object.entries(app.toasts)[0]!;
			let shown = await (
				await fetchApp(`${demoAppHref(slug)()}?${DEMO_APP_TOAST_PARAM}=${key}`)
			).text();
			let unknown = await (
				await fetchApp(`${demoAppHref(slug)()}?${DEMO_APP_TOAST_PARAM}=%3Cb%3Ehi%3C%2Fb%3E`)
			).text();

			expect(shown).toContain(toast.title!);
			expect(unknown).not.toContain("hi</b>");
			expect(unknown).not.toContain("&lt;b&gt;hi");
		});
	});

	describe(`POST /showcase/${slug}/demo(/*page)`, () => {
		test("rejects a post it cannot read", async () => {
			let response = await fetchApp(demoAppActionHref(slug)("no-such-form"), {
				method: "POST",
				body: new URLSearchParams(),
			});
			expect(response.status).toBe(400);
		});
	});
}
