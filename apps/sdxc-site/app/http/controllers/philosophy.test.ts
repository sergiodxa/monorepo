/**
 * Tests for `GET /philosophy` and the site-wide blocks around it — the pages that argue for the
 * collection rather than document it. Both quote numbers, and a number typed into
 * prose is the failure these assertions are here to catch: each one is checked against
 * the manifests it is supposed to have been counted from.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { readPackageFacts } from "~/app/services/packages";
import { listShowcase } from "~/app/services/showcase";
import { fetchApp } from "~/app/test/router";

describe("GET /philosophy", () => {
	test("renders the seven pillars", async () => {
		let response = await fetchApp("/philosophy");
		let body = await response.text();

		expect(response.status).toBe(200);
		expect(body).toContain("1. Failure is a value");
		expect(body).toContain("2. The platform is the baseline");
		expect(body).toContain("3. Implement the spec");
		expect(body).toContain("4. One contract, adapters at the edge");
		expect(body).toContain("5. Own the core, depend at the rim");
		expect(body).toContain("6. Framework-free core, Remix where it helps");
		expect(body).toContain("7. Aim to be the fastest");
	});

	test("counts the collection rather than quoting a written-down number", async () => {
		let facts = readPackageFacts();
		let body = await (await fetchApp("/philosophy")).text();

		expect(body).toContain(`The other ${facts.remixTargeted} bind something to Remix`);
		expect(body).toContain(`${facts.standalone} of the`);
		expect(body).toContain(`${facts.frameworkFree} of\nthe ${facts.published}`);
		expect(body).toMatch(
			new RegExp(`<h1[^>]*>Seven habits, kept for ${facts.published} packages</h1>`),
		);
		expect(body).toContain(`Seven habits that recur across ${facts.published} packages`);
		expect(body).not.toContain("sixty");
		expect(body).not.toContain("$packageCount");
		expect(body).not.toContain("$remixCount");
		expect(body).not.toContain("$standaloneCount");
		expect(body).not.toContain("$frameworkFreeCount");
	});

	test("puts the platform first and Remix as an opt-in binding", async () => {
		let body = await (await fetchApp("/philosophy")).text();

		expect(body).toContain("Most of these packages are about the web platform, not a framework.");
		expect(body).toContain("the binding is an export you opt into");
		expect(body).not.toContain("no framework required");
	});

	test("tells the reader what was taken back, in its own words", async () => {
		let body = await (await fetchApp("/philosophy")).text();

		expect(body).toContain("What was tried and undone");
		expect(body).toContain("service container");

		/* The page argues from the decision itself, so a reader owes nothing to a record id. */
		expect(body).not.toContain("ADR-");
		expect(body).not.toContain("docs/adr");
	});
});

describe("the sponsors block", () => {
	test("holds the band on the stored page, and names nobody while the list cannot be read", async () => {
		for (let path of ["/philosophy", "/"]) {
			let body = await (await fetchApp(path)).text();

			expect(body).toContain("People who fund this work");
			expect(body).toContain("Sponsor this work");
			expect(body).toContain("/frames/sponsors");
			expect(body).not.toContain("Loading the people who fund this work");
		}

		let showcase = await (await fetchApp("/showcase")).text();
		expect(showcase).not.toContain("People who fund this work");
		expect(showcase).not.toContain("Sponsor this work");

		let frame = await (await fetchApp("/frames/sponsors")).text();
		expect(frame).not.toContain("People who fund this work");
	});
});

describe("the author's credit under a documentation page", () => {
	test("links the author, their X account and the sponsors page", async () => {
		for (let path of ["/docs", "/pkg", "/pkg/result"]) {
			let body = await (await fetchApp(path)).text();
			let start = body.indexOf("Written by");
			let note = body.slice(start, body.indexOf("</footer>", start));

			expect(note, path).toContain('href="https://sergiodxa.com"');
			expect(note, path).toContain('href="https://x.com/sergiodxa"');
			expect(note, path).toContain('href="/sponsors"');
		}
	});
});

describe("the footer's author column", () => {
	test("links the blog, X and the sponsors page while no sponsor is known", async () => {
		for (let path of ["/philosophy", "/showcase", "/"]) {
			let body = await (await fetchApp(path)).text();

			expect(body).toContain('href="https://sergiodxa.com"');
			expect(body).toContain('href="https://x.com/sergiodxa"');
			expect(body).toContain('href="/sponsors"');
		}
	});
});

describe("a package's used-by line", () => {
	test("names applications the showcase also lists", async () => {
		let body = await (await fetchApp("/pkg/result")).text();
		let titles = listShowcase().map((entry) => entry.title);

		expect(body).toContain("used by ");

		let tail = body.slice(body.indexOf("used by ") + "used by ".length);
		let named = tail.slice(0, tail.search(/<| · /));

		expect(named).not.toBe("");
		for (let name of named.split(", ")) expect(titles).toContain(name);
	});
});
