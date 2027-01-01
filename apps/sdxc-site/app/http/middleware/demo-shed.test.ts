/**
 * Tests that a burst of demo requests makes this isolate answer further demo requests with
 * 503, while the showcase pages and the rest of the site keep going, and that the demos open
 * again once the cooldown ends.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { beforeEach, describe, expect, test } from "vitest";

import {
	DEMO_SHED_COOLDOWN_MS,
	DEMO_SHED_LIMIT,
	DEMO_SHED_WINDOW_MS,
	isDemoPath,
	resetDemoShed,
	shedDemoRequest,
} from "./demo-shed";

/** A demo address the burst tests repeat. */
const DEMO_URL = "https://sdxc.dev/showcase/wayfern/demo";

beforeEach(() => {
	resetDemoShed();
});

describe("isDemoPath", () => {
	test("recognises a demo screen, its parts, its clips and a former demo address", () => {
		expect(isDemoPath("/showcase/wayfern/demo")).toBe(true);
		expect(isDemoPath("/showcase/delta/demo/delta/commit/abc")).toBe(true);
		expect(isDemoPath("/showcase/pulse/demo/frames/overview")).toBe(true);
		expect(isDemoPath("/showcase/media/clip.mp4")).toBe(true);
		expect(isDemoPath("/demo/apps/wayfern")).toBe(true);
	});

	test("leaves the showcase index, a case study and the rest of the site alone", () => {
		expect(isDemoPath("/showcase")).toBe(false);
		expect(isDemoPath("/showcase/wayfern")).toBe(false);
		expect(isDemoPath("/showcase/wayfern/demonstration")).toBe(false);
		expect(isDemoPath("/")).toBe(false);
		expect(isDemoPath("/docs")).toBe(false);
	});
});

describe("shedDemoRequest", () => {
	test("lets a demo request through while the isolate is under the burst limit", () => {
		let now = 1_000;
		for (let index = 0; index < DEMO_SHED_LIMIT; index += 1) {
			expect(shedDemoRequest(new Request(DEMO_URL), now)).toBeNull();
		}
	});

	test("answers the request past the burst limit with 503 and keeps shedding", async () => {
		let now = 1_000;
		for (let index = 0; index < DEMO_SHED_LIMIT; index += 1) {
			shedDemoRequest(new Request(DEMO_URL), now);
		}

		let refused = shedDemoRequest(new Request(DEMO_URL), now);
		expect(refused?.status).toBe(503);
		expect(refused?.headers.get("retry-after")).toBe(String(DEMO_SHED_COOLDOWN_MS / 1000));
		expect(refused?.headers.get("cache-control")).toBe("no-store");
		expect(await refused?.text()).toBe("Demos are temporarily unavailable.\n");

		let again = shedDemoRequest(new Request(DEMO_URL), now + 1_000);
		expect(again?.status).toBe(503);
		expect(again?.headers.get("retry-after")).toBe(String(DEMO_SHED_COOLDOWN_MS / 1000 - 1));
	});

	test("keeps serving the rest of the site while demos are shed", () => {
		let now = 1_000;
		for (let index = 0; index <= DEMO_SHED_LIMIT; index += 1) {
			shedDemoRequest(new Request(DEMO_URL), now);
		}

		expect(shedDemoRequest(new Request("https://sdxc.dev/showcase/wayfern"), now)).toBeNull();
		expect(shedDemoRequest(new Request("https://sdxc.dev/"), now)).toBeNull();
	});

	test("opens the demos again after the cooldown", () => {
		let now = 1_000;
		for (let index = 0; index <= DEMO_SHED_LIMIT; index += 1) {
			shedDemoRequest(new Request(DEMO_URL), now);
		}

		expect(shedDemoRequest(new Request(DEMO_URL), now + DEMO_SHED_COOLDOWN_MS)).toBeNull();
	});

	test("starts the count over when the window ends before the limit", () => {
		let now = 1_000;
		for (let index = 0; index < DEMO_SHED_LIMIT; index += 1) {
			expect(shedDemoRequest(new Request(DEMO_URL), now)).toBeNull();
		}

		expect(shedDemoRequest(new Request(DEMO_URL), now + DEMO_SHED_WINDOW_MS)).toBeNull();
	});
});
