/**
 * Tests Malfoid Puzzle's landing and privacy policy through the real renderer and
 * routes: each answers publicly at the URL the App Store listing names, in both languages, in
 * the game's game's document with one `h1`, sets no cookie, and links no store listing
 * until the listing is live.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRecordingCache } from "@sdxc/workers-cache";
import workersCache from "@sdxc/workers-cache/middleware";
import { createRouter } from "remix/router";
import { describe, expect, test } from "vitest";

import type { AppContext } from "~/app/initializers/router";

import { pageRenderer } from "~/app/test/renderer";
import { PUZZLE_APP_STORE, puzzleAppStoreUrl } from "~/config/malfoid-puzzle";
import { PUZZLE_COPY } from "~/resources/content/malfoid/puzzle";
import { puzzleMeta } from "~/resources/layouts/malfoid-puzzle";
import routes from "~/routes/web";

import landingPage from "./malfoid-puzzle";
import privacyPage, { markdownPage } from "./malfoid-puzzle-privacy";

/**
 * The static listing URLs; the support form, which needs the session and honeypot, is driven
 * through the whole router in its own Workers test.
 */
const LISTING_URLS = ["/apps/malfoid/puzzle", "/apps/malfoid/puzzle/privacy"] as const;

/** Fetches a page through a router carrying only what the controllers need. */
async function fetchPage(path: string, headers: Record<string, string> = {}): Promise<Response> {
	let router = createRouter<AppContext>({
		middleware: [workersCache({ cache: () => createRecordingCache() }), ...pageRenderer()],
	});
	router.map(routes.malfoidPuzzle.landing, landingPage);
	router.map(routes.malfoidPuzzle.privacy, privacyPage);
	router.map(routes.malfoidPuzzle.privacyMarkdown, markdownPage);

	return await router.fetch(new Request(new URL(path, "https://sergiodxa.com"), { headers }));
}

/** How many `h1` elements the markup opens. */
function headingCount(html: string): number {
	return html.match(/<h1[\s>]/g)?.length ?? 0;
}

describe("Malfoid Puzzle's listing URLs", () => {
	test.each(LISTING_URLS)("%s answers 200 in the game scope, with no cookie", async (path) => {
		let response = await fetchPage(path);
		let html = await response.text();

		expect(response.status).toBe(200);
		expect(response.headers.get("Set-Cookie")).toBeNull();
		expect(html).toMatch(/<html lang="en" class="system malfoid-puzzle/);
		expect(headingCount(html)).toBe(1);
		expect(html).toContain(`rel="canonical" href="https://sergiodxa.com${path}"`);
		expect(html).toContain(`hreflang="es" href="https://sergiodxa.com${path}?lang=es-AR"`);
	});

	test.each(LISTING_URLS)("%s answers in Argentine Spanish from Accept-Language", async (path) => {
		let response = await fetchPage(path, { "Accept-Language": "es-MX,es;q=0.9" });
		let html = await response.text();

		expect(response.headers.get("Content-Language")).toBe("es-AR");
		expect(html).toMatch(/<html lang="es-AR"/);
		expect(html).toContain(`rel="canonical" href="https://sergiodxa.com${path}?lang=es-AR"`);
	});
});

describe("GET /apps/malfoid/puzzle", () => {
	test("shows Coming soon and links no listing while the listing is not live", async () => {
		let html = await (await fetchPage("/apps/malfoid/puzzle")).text();

		expect(PUZZLE_APP_STORE).toEqual({ id: "6845785007", live: false });
		expect(puzzleAppStoreUrl()).toBeNull();
		expect(html).toContain('data-app-store="coming-soon"');
		expect(html).not.toContain("apps.apple.com");
		expect(html).not.toContain("apple-itunes-app");
		expect(html).not.toContain("application/ld+json");
		expect(html).toContain("Coming soon to the App Store.");
	});

	test("links the listing and adds the smart banner once it is live", () => {
		let listing = { id: "6845785007", live: true };
		let tags = puzzleMeta(
			"t",
			"d",
			"https://sergiodxa.com/apps/malfoid/puzzle",
			PUZZLE_COPY.en,
			listing,
		);

		expect(puzzleAppStoreUrl(listing)).toBe("https://apps.apple.com/app/id6845785007");
		expect(tags).toContainEqual({ name: "apple-itunes-app", content: "app-id=6845785007" });
	});

	test("loads the hero eagerly and every screenshot and illustration lazily, at web sizes", async () => {
		let html = await (await fetchPage("/apps/malfoid/puzzle")).text();
		let images = html.match(/<img [^>]*>/g) ?? [];
		let hero = images.find((image) => image.includes("/hero/"));

		expect(hero).toContain('loading="eager"');
		expect(hero).toContain('fetchpriority="high"');
		for (let image of images.filter((image) => /\/(screenshots|artwork)\//.test(image))) {
			expect(image).toContain('loading="lazy"');
			expect(image).toMatch(/width="\d+" height="\d+"/);
			expect(image).toMatch(/alt="[^"]+"/);
		}
		expect(html).not.toMatch(/artwork\/[^"]+\.jpg/);
	});

	test("shows the Spanish screenshots on the Spanish page", async () => {
		let html = await (await fetchPage("/apps/malfoid/puzzle?lang=es-AR")).text();

		expect(html).toContain("/apps/malfoid/puzzle/screenshots/es-AR/play-at-your-pace-800.webp");
		expect(html).not.toContain("/screenshots/en/");
	});

	test("describes the page off the site with the game's own social card", async () => {
		let html = await (await fetchPage("/apps/malfoid/puzzle")).text();

		expect(html).toContain(
			'property="og:image" content="https://sergiodxa.com/apps/malfoid/puzzle/branding/social-card.jpg"',
		);
		expect(html).toContain('property="og:site_name" content="Malfoid Puzzle"');
		expect(html).not.toContain("aggregateRating");
	});

	test("shares the privacy policy with a card of its own, in the page's language", async () => {
		let english = await (await fetchPage("/apps/malfoid/puzzle/privacy")).text();
		let spanish = await (await fetchPage("/apps/malfoid/puzzle/privacy?lang=es-AR")).text();

		expect(english).toContain(
			'property="og:image" content="https://sergiodxa.com/apps/malfoid/puzzle/branding/social-card-privacy.jpg"',
		);
		expect(spanish).toContain(
			'property="og:image" content="https://sergiodxa.com/apps/malfoid/puzzle/branding/social-card-privacy.es-AR.jpg"',
		);
		expect(spanish).toContain(
			"Política de privacidad de Malfoid Puzzle: el juego no recopila datos.",
		);
	});
});

describe("GET /apps/malfoid/puzzle/privacy", () => {
	test("renders the English policy, separating the app from the website and its form", async () => {
		let html = await (await fetchPage("/apps/malfoid/puzzle/privacy")).text();

		expect(html).toMatch(/<h1[^>]*>Malfoid Puzzle Privacy Policy<\/h1>/);
		expect(html).toContain("Data Not Collected");
		expect(html).toContain("This website");
		expect(html).toContain("Support requests through this website");
		expect(html).toContain("StopForumSpam");
	});

	test("renders the Spanish policy at ?lang=es-AR", async () => {
		let html = await (await fetchPage("/apps/malfoid/puzzle/privacy?lang=es-AR")).text();

		expect(html).toMatch(/<h1[^>]*>Política de privacidad de Malfoid Puzzle<\/h1>/);
		expect(html).toContain("Datos no recopilados");
	});

	test("serves the same policy as Markdown", async () => {
		let response = await fetchPage("/apps/malfoid/puzzle/privacy.md");

		expect(response.headers.get("Content-Type")).toContain("text/markdown");
		expect(await response.text()).toContain("## The app collects no data");
	});
});
