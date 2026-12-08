/**
 * Covers how a manifest becomes the facts a package page and the landing copy state,
 * peers included: a package that asks for Remix's `@remix-run/*` modules as peers targets Remix
 * exactly as one that lists them as dependencies does.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { findPackage, readPackageFacts } from "~/app/services/packages";

describe("findPackage", () => {
	test("counts a package with @remix-run peers as written for Remix", () => {
		let entry = findPackage("http");

		expect(entry?.peers).toEqual(["@remix-run/fetch-router", "@remix-run/headers"]);
		expect(entry?.frameworkFree).toBe(false);
		expect(entry?.standalone).toBe(false);
	});

	test("leaves an optional peer out of what a project installs", () => {
		expect(findPackage("messaging")?.peers).not.toContain("@sdxc/web-push");
	});
});

describe("readPackageFacts", () => {
	test("counts every package with @remix-run peers among those targeting Remix", () => {
		expect(readPackageFacts().remixTargeted).toBeGreaterThan(50);
	});
});
