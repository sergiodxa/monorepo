/**
 * A comparison page whole, as a visitor sees it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_LOCALE } from "~/app/test/stories";
import { STORY_T, MarketingPage } from "~/app/test/stories-public";
import { comparisons } from "~/resources/content/marketing";
import ComparisonView from "~/resources/views/marketing/comparison";

export default {
	UptimeRobot: () => (
		<MarketingPage>
			<ComparisonView
				slug="uptimerobot"
				content={comparisons.uptimerobot!}
				isSignedIn={false}
				t={STORY_T}
				locale={STORY_LOCALE}
			/>
		</MarketingPage>
	),
} satisfies Stories;
