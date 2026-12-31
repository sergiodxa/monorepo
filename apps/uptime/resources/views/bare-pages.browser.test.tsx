/**
 * Lays the pages that stand on their own, with no header or shell around them, out in a real
 * browser: each keeps its message in a centered box that stays off the edges of the window on a
 * phone and stops at a readable width on a desktop.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "remix/component";
import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { afterEach, describe, expect, test } from "vitest";
import { page } from "vitest/browser";

import LogoutView from "~/resources/views/auth/logout";
import RefusedView from "~/resources/views/auth/refused";
import NotFoundView from "~/resources/views/not-found";
import VisitRefusedView from "~/resources/views/visit-refused";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";

/** Every bare page, with a message long enough to fill a phone's width. */
const PAGES: [string, () => RemixNode][] = [
	["logout", () => <LogoutView title="Are you sure you want to logout?" cta="Logout" />],
	[
		"refused",
		() => (
			<RefusedView
				title="Invite unavailable"
				message="This invite was sent to another address. Sign in with that one to accept it."
				homeLabel="Back home"
			/>
		),
	],
	[
		"not found",
		() => (
			<NotFoundView
				title="Page Not Found"
				description="The page you're looking for doesn't exist or may have moved."
				goBackHomeLabel="Go back home"
			/>
		),
	],
	[
		"visit refused",
		() => (
			<VisitRefusedView
				title="Not part of this visit"
				description="Ada Example did not allow this for the support visit."
				backLabel="Go back"
			/>
		),
	],
];

let mounted: RenderResult | undefined;

afterEach(async () => {
	mounted?.cleanup();
	mounted = undefined;
	await page.viewport(414, 896);
});

/** Mounts a page in a window `width` pixels wide and measures the box its message is in. */
async function boxAt(width: number, view: () => RemixNode): Promise<DOMRect> {
	await page.viewport(width, 800);
	mounted = render(view());
	let box = mounted.$("main > div");
	if (!box) throw new Error("No box");
	return box.getBoundingClientRect();
}

describe.each(PAGES)("the %s page", (_, view) => {
	test("keeps its box off the edges of a phone", async () => {
		let box = await boxAt(390, view);

		expect(box.left).toBeGreaterThanOrEqual(16);
		expect(box.right).toBeLessThanOrEqual(374);
		expect(box.top).toBeGreaterThanOrEqual(16);
	});

	test("centers its box at a readable width on a desktop", async () => {
		let box = await boxAt(1280, view);

		expect(box.width).toBeLessThanOrEqual(512);
		expect(Math.abs(box.left + box.width / 2 - 640)).toBeLessThan(1);
	});
});
