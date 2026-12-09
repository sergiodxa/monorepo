/**
 * Guards the hand-picked hero examples: each names a package with a site and holds exactly one
 * fenced block short enough to sit whole beside the pitch.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { listHeroExamples, readHeroExampleDocument } from "~/app/services/hero-example";
import { EXAMPLE_MAX_LINES, lineCount } from "~/app/services/package-readme";
import { findPackageSite } from "~/app/services/package-sites";

describe("hero examples", () => {
	test.each(listHeroExamples())("%s is one short fenced block for a package site", async (name) => {
		expect(findPackageSite(name)).not.toBeNull();

		let document = await readHeroExampleDocument(name);
		expect(document).not.toBeNull();
		expect(document!.children).toHaveLength(1);

		let [block] = document!.children;
		expect(block?.type).toBe("code");
		if (block?.type !== "code") return;
		expect(lineCount(block)).toBeLessThanOrEqual(EXAMPLE_MAX_LINES);
	});
});
