/**
 * Tests for where each former address now lives: the package reference under `/api`, the old
 * `/docs/packages` tree and the guides that moved onto a package's site, each mapped to one
 * page under `/pkg` with its `.md` twin and query string kept.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { legacyTarget, movedGuide } from "~/app/services/legacy-urls";

describe("legacyTarget", () => {
	test.each([
		["/api", "/pkg"],
		["/api/result", "/pkg/result"],
		["/api/result.md", "/pkg/result.md"],
		["/api/u/p", "/pkg/u/utilities/p"],
		["/api/ui/badge", "/pkg/ui/components/badge"],
		["/api/ui/badge.md", "/pkg/ui/components/badge.md"],
		["/api/ui/theming", "/pkg/ui/guides/theming"],
		["/api/ui/landing-foundations", "/pkg/ui/guides/landing-foundations"],
		["/api/ui/mixins/hotkey", "/pkg/ui/mixins/hotkey"],
		["/api/icons", "/pkg/icons/gallery"],
		["/api/icons/heart", "/pkg/icons/gallery?q=heart"],
		["/docs/packages", "/pkg"],
		["/docs/packages/result", "/pkg/result"],
		["/docs/packages/u/p", "/pkg/u/utilities/p"],
		["/docs/desktop-apps/first-app", "/pkg/desktop/guides/first-app"],
		["/docs/macos-apis/clipboard", "/pkg/desktop/guides/macos/clipboard"],
		["/docs/sdxc/deploy.md", "/pkg/kit/guides/deploy.md"],
		["/docs/visual-novels/first-novel", "/pkg/novel/guides/first-novel"],
		["/docs/building-remix-apps/visual-novels", "/pkg/novel/guides/first-novel"],
		["/docs/content-and-feeds/markdown-pipeline", "/pkg/markdown/guides/pipeline"],
		["/docs/content-and-feeds/youtube-embeds", "/pkg/markdown/guides/youtube-embeds"],
		["/docs/content-and-feeds/pixel-art", "/pkg/pixel-art/guides/drawing"],
		["/docs/content-and-feeds/game-sprites", "/pkg/pixel-art/guides/game-sprites"],
		["/docs/content-and-feeds/pixel-art-format.md", "/pkg/pixel-art/guides/json-format.md"],
	])("sends %s to %s", (from, to) => {
		expect(legacyTarget(from, "")).toBe(to);
	});

	test("keeps the query string, beside the icon a gallery link filters to", () => {
		expect(legacyTarget("/api/result", "?tab=bun")).toBe("/pkg/result?tab=bun");
		expect(legacyTarget("/api/icons/heart", "?size=32")).toBe("/pkg/icons/gallery?size=32&q=heart");
	});

	test("leaves an address that never moved alone", () => {
		expect(legacyTarget("/docs/getting-started/what-these-are", "")).toBeNull();
		expect(legacyTarget("/docs/content-and-feeds/markdown-ebooks", "")).toBeNull();
		expect(legacyTarget("/showcase", "")).toBeNull();
	});
});

describe("movedGuide", () => {
	test("names the site and slug a moved guide answers on", () => {
		expect(movedGuide("macos-apis/ai")).toEqual({ site: "desktop", slug: "macos/ai" });
		expect(movedGuide("getting-started/what-these-are")).toBeNull();
	});
});
