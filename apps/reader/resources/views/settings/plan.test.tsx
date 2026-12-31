/**
 * Tests what the plan section counts: one feed and one saved post are said in the singular, and
 * any other number in the plural, in both languages.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { renderToString } from "remix/component/server";
import { describe, expect, test } from "vitest";

import { STORY_INTL, STORY_INTL_ES } from "~/app/test/stories";
import { storyEntitlement } from "~/app/test/story-settings";
import PlanSection from "~/resources/views/settings/plan";

/** The section's text for a reader who follows `feeds` and saved `saved`. */
async function usage(intl: typeof STORY_INTL, feeds: number, saved: number): Promise<string> {
	let html = await renderToString(
		<PlanSection
			intl={intl}
			entitlement={storyEntitlement({ feeds, saved })}
			billingFailed={false}
		/>,
	);
	return html.replace(/<[^>]*>/g, "");
}

describe("what a reader holds", () => {
	test.each([
		[1, 1, "You follow 1 feed and have saved 1 post."],
		[1, 0, "You follow 1 feed and have saved 0 posts."],
		[3, 1, "You follow 3 feeds and have saved 1 post."],
		[42, 318, "You follow 42 feeds and have saved 318 posts."],
	])("counts %i feeds and %i posts", async (feeds, saved, sentence) => {
		expect(await usage(STORY_INTL, feeds, saved)).toContain(sentence);
	});

	test("counts one of each in Spanish", async () => {
		expect(await usage(STORY_INTL_ES, 1, 1)).toContain(
			"Sigues 1 feed y tienes 1 entrada guardada.",
		);
	});
});
