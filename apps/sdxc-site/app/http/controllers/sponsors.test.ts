/**
 * Tests the sponsors page through the real router, over a site cache that holds a
 * stored roster: the pitch always draws, and each list draws only when it names someone,
 * with current sponsors named and past ones listed by picture.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { MemoryCache } from "@sdxc/cache/memory";
import { beforeEach, describe, expect, test, vi } from "vitest";

import type { SponsorRoster } from "~/app/services/sponsors";

/** The cache every page reads the roster from, replaced per test. */
let cache = new MemoryCache();

vi.doMock("~/app/initializers/cache", () => ({ siteCache: () => cache }));

let { fetchApp } = await import("~/app/test/router");
let { SPONSORS_CACHE_KEY } = await import("~/app/services/sponsors");

/** A sponsor whose every field is derived from their login. */
function sponsor(login: string) {
	return {
		login,
		name: `${login} the sponsor`,
		avatarUrl: `https://avatars.example.test/${login}`,
		url: `https://github.com/${login}`,
	};
}

/** Stores `roster` where the pages read it. */
async function store(roster: SponsorRoster) {
	await cache.write(SPONSORS_CACHE_KEY, roster);
}

beforeEach(() => {
	cache = new MemoryCache();
});

describe("GET /sponsors", () => {
	test("makes the case and links GitHub Sponsors while no sponsor is known", async () => {
		let response = await fetchApp("/sponsors");
		let body = await response.text();

		expect(response.status).toBe(200);
		expect(body).toContain("Fund the work behind sdxc");
		expect(body).toContain('href="https://github.com/sponsors/sergiodxa"');
		expect(body).toContain('href="https://www.paypal.com/paypalme/sergiodxa/10USD"');
		expect(body).toContain('href="https://ko-fi.com/sergiodxa"');
		expect(body).not.toContain("<fine-print");
		expect(body).toContain("/frames/sponsor-roster");
		expect(body).toContain("/frames/past-sponsors");
		expect(body).toContain("Current sponsors");
		expect(body).toContain("Past sponsors");
		expect(body).not.toContain("Loading the current sponsors");
		expect(body).not.toContain("Loading past sponsors");
	});

	test("names current sponsors and lists past ones by picture", async () => {
		await store({ current: [sponsor("ada"), sponsor("alan")], past: [sponsor("grace")] });

		let current = await (await fetchApp("/frames/sponsor-roster")).text();
		let past = await (await fetchApp("/frames/past-sponsors")).text();

		expect(current).toContain("ada the sponsor");
		expect(current).toContain('href="https://github.com/alan"');
		expect(past).toContain('aria-label="grace the sponsor"');
		expect(past).toContain("https://avatars.example.test/grace");
	});

	test("says where a first sponsor will appear while nobody is listed", async () => {
		let body = await (await fetchApp("/frames/sponsor-roster")).text();

		expect(body).toContain("Public sponsorships are listed here as soon as someone makes one.");
	});

	test("points from the current list to the past one, which closes with the ways to join", async () => {
		await store({ current: [sponsor("ada")], past: [sponsor("grace"), sponsor("linus")] });

		let current = await (await fetchApp("/frames/sponsor-roster")).text();
		let past = await (await fetchApp("/frames/past-sponsors")).text();

		expect(current).toContain("And 2 past sponsors, below");
		expect(current).toContain('href="#past"');
		expect(past).toContain("2 people and teams have funded this work before.");
		expect(past).toContain('href="https://github.com/sponsors/sergiodxa"');
		expect(past).toContain('href="https://ko-fi.com/sergiodxa"');
	});

	test("leaves out the past list while every sponsor is current", async () => {
		await store({ current: [sponsor("ada")], past: [] });

		let current = await (await fetchApp("/frames/sponsor-roster")).text();
		let past = await (await fetchApp("/frames/past-sponsors")).text();

		expect(current).toContain("Current sponsors");
		expect(past).not.toContain("Past sponsors");
	});
});

describe("GET /", () => {
	test("names the current sponsors before the closing call, and none of the past ones", async () => {
		await store({ current: [sponsor("ada")], past: [sponsor("grace")] });

		let body = await (await fetchApp("/")).text();
		expect(body).toContain("/frames/sponsors");
		expect(body).toContain("People who fund this work");
		expect(body).not.toContain("Loading the people who fund this work");
		expect(body).not.toContain("ada the sponsor");

		let response = await fetchApp("/frames/sponsors");
		let frame = await response.text();
		expect(response.headers.get("Cache-Control")).toBe("public, max-age=3600");
		expect(frame).toContain("ada the sponsor");
		expect(frame).not.toContain("grace the sponsor");
	});

	test("closes up around the band while nobody sponsors the work", async () => {
		let frame = await (await fetchApp("/frames/sponsors")).text();

		expect(frame).not.toContain("People who fund this work");
	});
});

describe("GET /philosophy", () => {
	test("names the current sponsors and points at the sponsors page", async () => {
		await store({ current: [sponsor("ada")], past: [sponsor("grace")] });

		let body = await (await fetchApp("/philosophy")).text();
		let frame = await (await fetchApp("/frames/sponsors")).text();

		expect(body).toContain("/frames/sponsors");
		expect(frame).toContain("ada the sponsor");
		expect(frame).not.toContain("grace the sponsor");
		expect(frame).toContain('href="/sponsors"');
	});
});

describe("the footer", () => {
	test("names no sponsor, whoever funds the work", async () => {
		await store({ current: [sponsor("ada")], past: [] });

		let body = await (await fetchApp("/showcase")).text();
		let footer = body.slice(body.indexOf("<footer"));

		expect(footer).not.toContain("ada the sponsor");
		expect(footer).toContain('href="/sponsors"');
	});
});
