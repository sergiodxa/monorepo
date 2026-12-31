/**
 * Tests the `/rules` controller: the guard on the page, the rules read back as sentences,
 * the preview a candidate in the query asks for, and what writing one reports back.
 *
 * Every assertion is against rendered English copy rather than a translation key, since a
 * key-name assertion passes for a page whose copy was never written.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createEngine } from "@sdxc/flags-engine";
import { EngineProvider } from "@sdxc/flags-engine/provider";
import { InMemoryFlagStore } from "@sdxc/flags-engine/store/memory";
import { beforeEach, describe, expect, test, vi } from "vitest";

import type { AppRouter } from "~/app/test/controller";
import type { UserStoreDouble } from "~/app/test/store";

import { FLAG_SET, flags } from "~/app/initializers/flags";
import { createTestRouter, fetchRoute, VIEWER } from "~/app/test/controller";
import { createUserStoreDouble, FREE_ENTITLEMENT } from "~/app/test/store";
import { storyItem } from "~/app/test/story-library";
import routes from "~/routes/web";

let store: UserStoreDouble = createUserStoreDouble();

vi.doMock("~/app/models/user-store", () => ({ userStore: () => store }));

let { default: rules } = await import("./manage");

/** A router with the rules controller mapped, signed in as `viewer` or as nobody. */
function createRouter(viewer: typeof VIEWER | null): AppRouter {
	let router = createTestRouter(viewer);
	router.map(routes.rules, rules);
	return router;
}

beforeEach(async () => {
	store = createUserStoreDouble();
	await flags.setProvider(
		new EngineProvider(createEngine({ store: new InMemoryFlagStore(FLAG_SET) })),
	);
});

describe("GET /rules", () => {
	test("sends an anonymous visitor home", async () => {
		let response = await fetchRoute(createRouter(null), routes.rules.index.href());

		expect(response.status).toBe(303);
		expect(store.listRules).not.toHaveBeenCalled();
	});

	test("says what a filter is, and what a filter on the summary actually reads", async () => {
		let html = await (await fetchRoute(createRouter(VIEWER), routes.rules.index.href())).text();

		expect(html).toContain("decides what happens to that post as it arrives");
		expect(html).toContain("which is the line under the title");
	});

	test("reads each rule back as the sentence it is, and says a rule has never matched", async () => {
		store.listRules = vi.fn(async () => [
			{
				id: "rule_1",
				feedId: null,
				field: "title" as const,
				value: "Sponsored",
				action: "drop" as const,
				matches: 0,
				lastMatchedAt: null,
			},
		]);

		let html = await (await fetchRoute(createRouter(VIEWER), routes.rules.index.href())).text();

		expect(html).toContain("When the title of a post contains");
		expect(html).toContain("Sponsored");
		expect(html).toContain("has never matched a post");
	});

	/** The switch is decided by the reader's object, which every path reaches. */
	test("sends a reader to the queue while their object says filters are switched off", async () => {
		store.entitlement = vi.fn(async () => ({
			...FREE_ENTITLEMENT,
			can: { ...FREE_ENTITLEMENT.can, rules: { write: false, apply: false } },
		}));

		let response = await fetchRoute(createRouter(VIEWER), routes.rules.index.href());

		expect(response.status).toBe(303);
		expect(response.headers.get("location")).toBe(routes.reading.index.href());
	});

	/** A phone hides the side nav here, so the folded one is how it reaches the other sections. */
	test("folds the settings nav for a phone, naming Filters as the section shown", async () => {
		let html = await (await fetchRoute(createRouter(VIEWER), routes.rules.index.href())).text();
		let phoneNav = html.match(/<nav[^>]*data-slot="settings-phone-nav"[\s\S]*?<\/nav>/)?.[0] ?? "";

		expect(phoneNav).toContain(`href="${routes.rules.index.href()}"`);
		expect(phoneNav).toContain(`href="${routes.settings.href()}#plan"`);
		expect(phoneNav).toMatch(/aria-current="page"[^>]*>(<[^>]+>)*Filters/);
	});

	test("tells a reader whose plan runs no rules that filters are a paid feature", async () => {
		let html = await (await fetchRoute(createRouter(VIEWER), routes.rules.index.href())).text();

		expect(html).toContain("Filters are part of a paid plan");
	});

	test("takes no preview until the reader has typed something to look for", async () => {
		await fetchRoute(createRouter(VIEWER), routes.rules.index.href());

		expect(store.previewRule).not.toHaveBeenCalled();
	});

	test("previews the candidate the query carries, and warns when it catches everything", async () => {
		store.previewRule = vi.fn(async () => ({
			ok: true,
			scanned: 2,
			matched: 2,
			items: [],
			feeds: [],
		}));

		let query = new URLSearchParams({ field: "title", value: "the", action: "drop" });
		let html = await (
			await fetchRoute(createRouter(VIEWER), `${routes.rules.index.href()}?${query}`)
		).text();

		expect(store.previewRule).toHaveBeenCalledWith({
			feedId: null,
			field: "title",
			value: "the",
			action: "drop",
		});

		expect(html).toContain("This matches every one of your newest posts");
	});

	test.each([true, false])("offers to save a previewed post while saving is on: %s", async (on) => {
		await flags.setProvider(
			new EngineProvider(
				createEngine({
					store: new InMemoryFlagStore({
						flags: {
							...FLAG_SET.flags,
							"saved-posts": { variants: { set: on }, defaultVariant: "set" },
						},
					}),
				}),
			),
		);
		store.previewRule = vi.fn(async () => ({
			ok: true,
			scanned: 2,
			matched: 1,
			items: [storyItem({ id: "item_ferry" })],
			feeds: [],
		}));

		let html = await (
			await fetchRoute(createRouter(VIEWER), `${routes.rules.index.href()}?value=ferry`)
		).text();

		expect(html).toContain(routes.items.read.href({ itemId: "item_ferry" }));
		expect(html.includes(routes.items.save.href({ itemId: "item_ferry" }))).toBe(on);
	});
});

describe("POST /rules", () => {
	test("writes what the form submitted and reports it on the page it returns to", async () => {
		store.createRule = vi.fn(async () => ({
			ok: true,
			rule: {
				id: "rule_1",
				feedId: null,
				field: "title" as const,
				value: "Sponsored",
				action: "drop" as const,
				matches: 0,
				lastMatchedAt: null,
			},
		}));

		let response = await fetchRoute(createRouter(VIEWER), routes.rules.action.href(), {
			field: "title",
			value: "Sponsored",
			action: "drop",
			feed: "",
		});

		expect(store.createRule).toHaveBeenCalledWith({
			feedId: null,
			field: "title",
			value: "Sponsored",
			action: "drop",
		});

		expect(response.status).toBe(303);
		expect(response.headers.get("location")).toBe(`${routes.rules.index.href()}?rule=created`);
	});

	test("carries a refusal back as the reason it was refused", async () => {
		store.createRule = vi.fn(async () => ({
			ok: false,
			reason: "rule-limit",
			limit: { limit: "rules", current: 50, allowed: 50, tier: "paid" },
		}));

		let response = await fetchRoute(createRouter(VIEWER), routes.rules.action.href(), {
			field: "title",
			value: "x",
			action: "drop",
			feed: "",
		});

		expect(response.headers.get("location")).toBe(`${routes.rules.index.href()}?rule=rule-limit`);
	});

	test("sends the reader to the queue when their object refuses a switched-off write", async () => {
		store.createRule = vi.fn(async () => ({ ok: false, reason: "switched-off" }));

		let response = await fetchRoute(createRouter(VIEWER), routes.rules.action.href(), {
			field: "title",
			value: "x",
			action: "drop",
			feed: "",
		});

		expect(response.status).toBe(303);
		expect(response.headers.get("location")).toBe(routes.reading.index.href());
	});
});
