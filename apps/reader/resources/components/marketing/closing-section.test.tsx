/**
 * Tests what the band a public page ends with offers: the sign-in to a visitor, and the way back
 * to their queue to a reader who already signed in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { renderToString } from "remix/component/server";
import { expect, test } from "vitest";

import { STORY_T } from "~/app/test/stories";
import ClosingSection from "~/resources/components/marketing/closing-section";
import routes from "~/routes/web";

/** The band as `isSignedIn` leaves it. */
function band(isSignedIn: boolean): Promise<string> {
	return renderToString(
		<ClosingSection
			t={STORY_T}
			title={STORY_T("landing.closing.title")}
			action={STORY_T("landing.hero.cta")}
			isSignedIn={isSignedIn}
		/>,
	);
}

test("asks a visitor to sign in", async () => {
	expect(await band(false)).toContain(STORY_T("landing.hero.cta"));
});

test("leads a reader who signed in back to their queue", async () => {
	let html = await band(true);

	expect(html).toContain(`href="${routes.reading.index.href()}"`);
	expect(html).not.toContain(STORY_T("landing.hero.cta"));
	expect(html).not.toContain(STORY_T("landing.closing.description"));
});
