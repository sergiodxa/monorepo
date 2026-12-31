/**
 * Tests that a filter is read back as a sentence that holds together for every action one can
 * take.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { renderToString } from "remix/component/server";
import { expect, test, vi } from "vitest";

import { STORY_INTL, STORY_LOCALE } from "~/app/test/stories";
import { STORY_RULES } from "~/app/test/story-settings";

vi.doMock("~/app/services/support/visited-viewer", () => ({
	getVisitedViewer: () => null,
	offers: () => true,
}));

let { default: RulesPage } = await import("~/resources/views/settings/rules");

test("reads each filter back as one sentence", async () => {
	let html = await renderToString(
		<RulesPage
			intl={STORY_INTL}
			locale={STORY_LOCALE}
			held={STORY_RULES}
			feeds={[]}
			entitled
			changesFilters
			changesPosts
			note={null}
			candidate={null}
			preview={null}
			entries={[]}
			returnTo="/rules"
		/>,
	);

	expect(html).toContain("When the title of a post contains “sponsored”, drop it.");
	expect(html).toContain("When the summary of a post contains “ferry”, flag it.");
	expect(html).toContain("barometer-corrections/”, mark it read.");
});
