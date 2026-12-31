/**
 * Tests what a token's row says about when it stops answering: a date ahead for one in force, and
 * only the day it ended for one that lapsed or was revoked.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { renderToString } from "remix/component/server";
import { expect, test } from "vitest";

import { STORY_INTL, STORY_LOCALE } from "~/app/test/stories";
import { STORY_NOW } from "~/app/test/story-clock";
import { STORY_ENDPOINT, STORY_TOKENS } from "~/app/test/story-settings";
import TokensSection from "~/resources/views/settings/tokens";

test("names an expiry only for the tokens that still answer", async () => {
	let html = await renderToString(
		<TokensSection
			intl={STORY_INTL}
			locale={STORY_LOCALE}
			now={STORY_NOW}
			tokens={STORY_TOKENS}
			entitled
			endpoint={STORY_ENDPOINT}
			note={null}
		/>,
	);
	let text = html.replace(/<[^>]*>/g, "\n");

	expect(text).toContain("Read and write · Last used 50 minutes ago · Expires Feb 26, 2027");
	expect(text).toMatch(/^Read only · Expired Nov 10$/m);
	expect(text).toMatch(/^Read and write · Revoked Nov 21$/m);
});
