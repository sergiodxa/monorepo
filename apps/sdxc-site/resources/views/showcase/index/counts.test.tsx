/**
 * The showcase's numbers read as sentences whether there is one of a thing or many.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "remix/component";

import { renderToString } from "remix/component/server";
import { describe, expect, test } from "vitest";

import { STORY_SHOWCASE_COUNTS, STORY_SHOWCASE_ITEMS } from "~/app/test/showcase-stories";
import CaseStudyBuiltWith from "~/resources/views/showcase/case-study/built-with";
import ShowcaseHero from "~/resources/views/showcase/index/hero";
import ShowcaseProduction from "~/resources/views/showcase/index/production";

/** The text a reader sees, with the comments the renderer sets between two texts removed. */
async function textOf(node: RemixNode): Promise<string> {
	let html = await renderToString(node);
	return html.replaceAll(/<!--.*?-->/g, "").replaceAll(/\s+/g, " ");
}

/** The sentence under the showcase's title. */
function sentence(numbers: { apps: number; landings: number; live: number }): Promise<string> {
	return textOf(<ShowcaseHero filter="all" counts={STORY_SHOWCASE_COUNTS} {...numbers} />);
}

describe("showcase counts", () => {
	test("one of each is written in the singular", async () => {
		expect(await sentence({ apps: 2, live: 1, landings: 0 })).toContain(
			"1 application runs in production on these packages (1 more application is source only), and",
		);
		expect(await sentence({ apps: 2, live: 2, landings: 1 })).toContain(
			"2 applications and 1 product landing run in production",
		);
		expect(
			await textOf(
				<ShowcaseProduction
					items={STORY_SHOWCASE_ITEMS.slice(0, 1)}
					packageCounts={new Map([["uptime", 1]])}
				/>,
			),
		).toContain(">1 package<");
		expect(
			await textOf(<CaseStudyBuiltWith usage={{ packages: ["@sdxc/result"], components: [] }} />),
		).toContain("1 @sdxc/* package<");
	});

	test("several of each are counted", async () => {
		expect(await sentence({ apps: 7, live: 5, landings: 3 })).toContain(
			"5 applications and 3 product landings run in production on these packages (2 more applications are source only), and",
		);
	});
});
