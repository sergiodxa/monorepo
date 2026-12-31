/**
 * Tests `POST /feeds/import`: the guard on it, the addresses it takes out of an uploaded
 * document and hands to the reader's own store, and the value each outcome travels back to
 * the settings page under. The controller renders nothing, so assertions are about the
 * redirect, and about the confetti the settings page throws when it is followed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { beforeEach, describe, expect, test, vi } from "vitest";

import type { UserStore } from "~/app/models/user-store";

import { FILE_FIELD } from "~/app/http/fields";
import { createTestRouter, ORIGIN, VIEWER } from "~/app/test/controller";
import { createUserStoreDouble } from "~/app/test/store";
import routes from "~/routes/web";

let store = createUserStoreDouble();

/** Answers with whatever the current test set up, so `beforeEach` can hand out a fresh one. */
let userStore = vi.fn(() => store);

vi.doMock("~/app/models/user-store", () => ({ userStore }));

let { default: importFeeds } = await import("./import");
let { default: settings } = await import("~/app/http/controllers/settings");

/** Where an import returns the reader to, before the outcome is appended to it. */
const SETTINGS_PATH = routes.settings.href();

/** A subscription list as another reader would have written it, folders and all. */
const OPML_DOCUMENT = `<?xml version="1.0" encoding="UTF-8"?>
<opml version="2.0">
	<head><title>Subscriptions</title></head>
	<body>
		<outline text="Example Blog" xmlUrl="https://example.com/feed.xml" htmlUrl="https://example.com"/>
		<outline text="Writing">
			<outline text="Another Blog" xmlUrl="https://another.example/feed.xml"/>
		</outline>
	</body>
</opml>`;

/**
 * The subscriptions {@link OPML_DOCUMENT} lists, in the order it lists them and under the
 * folders it filed them in.
 */
const FEED_ENTRIES = [
	{ feedUrl: "https://example.com/feed.xml", folder: null },
	{ feedUrl: "https://another.example/feed.xml", folder: "Writing" },
];

/** A document that is OPML and lists no subscription at all. */
const EMPTY_DOCUMENT = `<?xml version="1.0" encoding="UTF-8"?>
<opml version="2.0"><head><title>Subscriptions</title></head><body></body></opml>`;

/** What the store answers for a reader's first import, whole and with every feed followed. */
const FIRST_IMPORT: UserStore.ImportResult = {
	added: 2,
	alreadyFollowing: 0,
	failed: [],
	overLimit: 0,
	followedBefore: 0,
};

/**
 * An upload carrying `source`, named the way a browser names a chosen file.
 *
 * @param source - The bytes the file holds.
 */
function opmlFile(source: string) {
	return new File([source], "subscriptions.opml", { type: "text/x-opml" });
}

/**
 * Posts the import form as `viewer`, with `file` chosen in the upload field.
 *
 * The request is built here rather than through `fetchRoute`, which posts a URL-encoded
 * body: a file field reaches the parser only as multipart, which a `FormData` body is
 * what produces.
 *
 * @param viewer - Who the request is signed in as, or `null` for an anonymous one.
 * @param file - The chosen file, or omitted for a form submitted without one.
 */
function postImport(viewer: typeof VIEWER | null, file?: File) {
	let router = createTestRouter(viewer);
	router.map(routes.feeds.import, importFeeds);

	let body = new FormData();
	if (file) body.set(FILE_FIELD, file);

	return router.fetch(
		new Request(new URL(routes.feeds.import.href(), ORIGIN), { method: "POST", body }),
	);
}

beforeEach(() => {
	store = createUserStoreDouble();
	userStore.mockClear();
});

describe("POST /feeds/import", () => {
	test("redirects an anonymous visitor home", async () => {
		let response = await postImport(null, opmlFile(OPML_DOCUMENT));

		expect(response.status).toBe(303);
		expect(response.headers.get("location")).toBe(routes.home.href());
		expect(store.importFeeds).not.toHaveBeenCalled();
	});

	test("asks a form submitted without a file for one", async () => {
		let response = await postImport(VIEWER);

		expect(response.status).toBe(303);
		expect(response.headers.get("location")).toBe(`${SETTINGS_PATH}?imported=missing`);
		expect(store.importFeeds).not.toHaveBeenCalled();
	});

	test("reports a file that is not a subscription list", async () => {
		let response = await postImport(VIEWER, opmlFile("a plain sentence, not markup at all"));

		expect(response.status).toBe(303);
		expect(response.headers.get("location")).toBe(`${SETTINGS_PATH}?imported=unreadable`);
		expect(store.importFeeds).not.toHaveBeenCalled();
	});

	test("refuses an upload far larger than a subscription list, before reading it", async () => {
		let response = await postImport(VIEWER, opmlFile("x".repeat(1024 * 1024 + 1)));

		expect(response.headers.get("location")).toBe(`${SETTINGS_PATH}?imported=too-large`);
		expect(store.importFeeds).not.toHaveBeenCalled();
	});

	test("tells a document listing no feeds apart from one that could not be read", async () => {
		let response = await postImport(VIEWER, opmlFile(EMPTY_DOCUMENT));

		expect(response.status).toBe(303);
		expect(response.headers.get("location")).toBe(`${SETTINGS_PATH}?imported=empty`);
		expect(store.importFeeds).not.toHaveBeenCalled();
	});

	test("hands every address the document lists, and its folder, to the reader's own store", async () => {
		await postImport(VIEWER, opmlFile(OPML_DOCUMENT));

		expect(userStore).toHaveBeenCalledWith(VIEWER.id);
		expect(store.importFeeds).toHaveBeenCalledWith(FEED_ENTRIES);
	});

	test("reports what an import followed and what it already followed", async () => {
		store.importFeeds.mockResolvedValue({
			added: 2,
			alreadyFollowing: 1,
			failed: [],
			overLimit: 0,
		});

		let response = await postImport(VIEWER, opmlFile(OPML_DOCUMENT));

		expect(response.status).toBe(303);
		expect(response.headers.get("location")).toBe(
			`${SETTINGS_PATH}?imported=done&added=2&following=1&failed=0&overLimit=0`,
		);
	});

	test("counts the feeds it could not retrieve, and reports the import as done", async () => {
		store.importFeeds.mockResolvedValue({
			added: 47,
			alreadyFollowing: 0,
			failed: [
				"https://gone.example/feed.xml",
				"https://slow.example/feed.xml",
				"https://moved.example/feed.xml",
			],
			overLimit: 0,
		});

		let response = await postImport(VIEWER, opmlFile(OPML_DOCUMENT));

		expect(response.status).toBe(303);
		expect(response.headers.get("location")).toBe(
			`${SETTINGS_PATH}?imported=done&added=47&following=0&failed=3&overLimit=0`,
		);
	});
});

describe("the confetti a first import throws", () => {
	/**
	 * Imports a document the store answers `result` for, then opens the settings page it
	 * redirects to twice, carrying one browser's session through all three requests.
	 *
	 * @param result - What differs from a whole first import.
	 * @returns Whether each of the two views throws confetti.
	 */
	async function celebrations(result: Partial<UserStore.ImportResult> = {}) {
		store.importFeeds.mockResolvedValue({ ...FIRST_IMPORT, ...result });

		let router = createTestRouter(VIEWER);
		router.map(routes.feeds.import, importFeeds);
		router.map(routes.settings, settings);

		let body = new FormData();
		body.set(FILE_FIELD, opmlFile(OPML_DOCUMENT));
		let imported = await router.fetch(
			new Request(new URL(routes.feeds.import.href(), ORIGIN), { method: "POST", body }),
		);

		let landing = new URL(imported.headers.get("location") ?? "", ORIGIN);
		let cookie = imported.headers.get("set-cookie")?.split(";")[0] ?? "";

		let views: boolean[] = [];
		for (let _view of ["landing", "refresh"]) {
			let page = await router.fetch(new Request(landing, { headers: { cookie } }));
			let html = await page.text();
			expect(html).toContain("Followed");
			views.push(html.includes("@sdxc/confetti/ui"));
		}

		return { landing: views[0], refresh: views[1] };
	}

	test("fires on the page the import lands on, and stays quiet on a refresh", async () => {
		expect(await celebrations()).toEqual({ landing: true, refresh: false });
	});

	test("fires when a few feeds could not be retrieved", async () => {
		let views = await celebrations({ failed: ["https://gone.example/feed.xml"] });

		expect(views.landing).toBe(true);
	});

	test("stays quiet for a reader who already follows feeds", async () => {
		expect((await celebrations({ followedBefore: 3 })).landing).toBe(false);
	});

	test("stays quiet when the import added nothing", async () => {
		expect((await celebrations({ added: 0 })).landing).toBe(false);
	});

	test("stays quiet when the plan left feeds out", async () => {
		expect((await celebrations({ overLimit: 1 })).landing).toBe(false);
	});
});
