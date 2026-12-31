/**
 * Tests `GET /tags/:tag`: the paid-plan gate on it, a label the reader does not have, and
 * the posts kept under one they do. Labels are sold on a paid plan, so a free reader is
 * sent to their kept posts with the note that says so.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { beforeEach, describe, expect, test, vi } from "vitest";

import type { Viewer } from "~/app/http/middleware/auth";
import type { UserStore } from "~/app/models/user-store";
import type { AppRouter } from "~/app/test/controller";

import { createTestRouter, fetchRoute, VIEWER } from "~/app/test/controller";
import { restoreFlags, serveFlags } from "~/app/test/flags";
import { createUserStoreDouble, EMPTY_TIMELINE } from "~/app/test/store";
import { storyItem } from "~/app/test/story-library";
import routes from "~/routes/web";

let store = createUserStoreDouble();
vi.doMock("~/app/models/user-store", () => ({ userStore: () => store }));

let { default: show } = await import("./show");

/** The label under test, as `getTag()` answers it. */
const TAG: UserStore.Tag = { id: "01J0TAG000000000000000000A1", name: "Rust", slug: "rust" };

/** Dispatches a real `GET` to `path` as `viewer`, through the label controller alone. */
function get(path: string, viewer: Viewer | null = VIEWER): Promise<Response> {
	let router: AppRouter = createTestRouter(viewer);
	router.map(routes.tag, show);
	return fetchRoute(router, path);
}

/** The copy a reader sees, with the markup carrying it stripped out. */
function readsAs(html: string): string {
	return html.replace(/<[^>]*>/g, "");
}

beforeEach(async () => {
	store = createUserStoreDouble();
	store.getTag.mockResolvedValue(TAG);
	await restoreFlags();
});

describe("GET /tags/:tag", () => {
	test("sends an anonymous visitor home", async () => {
		let response = await get(routes.tag.href({ tag: TAG.id }), null);

		expect(response.status).toBe(303);
		expect(response.headers.get("Location")).toBe(routes.home.href());
	});

	test("shows a paid reader the posts kept under the label", async () => {
		let response = await get(routes.tag.href({ tag: TAG.id }));

		expect(response.status).toBe(200);
		expect(readsAs(await response.text())).toContain("Rust");
		expect(store.taggedQueue).toHaveBeenCalledWith(TAG.id, { cursor: null, limit: 25 });
	});

	test.each([
		["the page", "", true],
		["the page", "", false],
		["a piece of its list", "?frame=older", true],
		["a piece of its list", "?frame=older", false],
	])("lets %s save a post%s while saving is on: %s", async (_answer, query, on) => {
		await serveFlags({ "saved-posts": on });
		store.taggedQueue.mockResolvedValue({
			...EMPTY_TIMELINE,
			items: [storyItem({ id: "item_ferry" })],
		});

		let html = await (await get(`${routes.tag.href({ tag: TAG.id })}${query}`)).text();

		expect(html).toContain(routes.items.read.href({ itemId: "item_ferry" }));
		expect(html.includes(routes.items.save.href({ itemId: "item_ferry" }))).toBe(on);
	});

	test("says how many posts lose the label before deleting it, on this page or not", async () => {
		store.countTagged.mockResolvedValue(64);

		let response = await get(routes.tag.href({ tag: TAG.id }));

		expect(readsAs(await response.text())).toContain("64 posts stop carrying it");
	});

	/**
	 * A free reader's plan does not carry labels, so the list is refused before any label is
	 * read, and they land on their kept posts with the note a refused label action shows.
	 */
	test("sends a free reader to their kept posts with the paid-plan note", async () => {
		store.labelling.mockResolvedValue({ ok: false, reason: "not-entitled" });

		let response = await get(routes.tag.href({ tag: TAG.id }));

		expect(response.status).toBe(303);
		expect(response.headers.get("Location")).toBe(`${routes.saved.href()}?tag=not-entitled`);
		expect(store.getTag).not.toHaveBeenCalled();
		expect(store.taggedQueue).not.toHaveBeenCalled();
	});

	test("sends a reader to their kept posts plainly while labels are turned off", async () => {
		store.labelling.mockResolvedValue({ ok: false, reason: "switched-off" });

		let response = await get(routes.tag.href({ tag: TAG.id }));

		expect(response.status).toBe(303);
		expect(response.headers.get("Location")).toBe(routes.saved.href());
	});

	test("answers 404 for a label the reader does not have", async () => {
		store.getTag.mockResolvedValue(null);

		let response = await get(routes.tag.href({ tag: "missing" }));

		expect(response.status).toBe(404);
	});
});
