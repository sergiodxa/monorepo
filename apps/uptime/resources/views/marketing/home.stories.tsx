/**
 * The home page whole, as a visitor and a teammate see it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { estimateFromQuery } from "~/app/services/pricing-estimate";
import { STORY_INTL, STORY_LOCALE } from "~/app/test/stories";
import {
	STORY_T,
	STORY_HONEYPOT,
	MarketingPage,
	STORY_BILL_FRAME,
} from "~/app/test/stories-public";
import HomeView from "~/resources/views/marketing/home";

/** What the home page's controller reads for everyone. */
const PAGE = {
	intl: STORY_INTL,
	locale: STORY_LOCALE,
	figures: [
		{ value: "7", label: STORY_T("landing.trustIndicators.monitorTypes") },
		{ value: "9", label: STORY_T("landing.trustIndicators.globalRegions") },
		{ value: "90", label: STORY_T("landing.trustIndicators.daysDataRetention") },
		{ value: "1min", label: STORY_T("landing.trustIndicators.minCheckInterval") },
	],
	estimate: estimateFromQuery(new URLSearchParams("m=5")),
	honeypot: STORY_HONEYPOT,
	turnstileSiteKey: null,
};

export const frames = STORY_BILL_FRAME;

export default {
	Visitor: () => (
		<MarketingPage>
			<HomeView isSignedIn={false} {...PAGE} />
		</MarketingPage>
	),
	"Signed in": () => (
		<MarketingPage signedIn>
			<HomeView isSignedIn {...PAGE} />
		</MarketingPage>
	),
} satisfies Stories;
