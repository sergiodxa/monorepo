/**
 * Two feature pages whole: one with product figures as a visitor sees it, one without them for a
 * teammate.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_T, MarketingPage } from "~/app/test/stories-public";
import { features } from "~/resources/content/marketing";
import FeatureView from "~/resources/views/marketing/feature";

export default {
	Monitors: () => (
		<MarketingPage>
			<FeatureView slug="monitors" content={features.monitors!} isSignedIn={false} t={STORY_T} />
		</MarketingPage>
	),
	"Cron jobs, signed in": () => (
		<MarketingPage signedIn>
			<FeatureView slug="cron-jobs" content={features["cron-jobs"]!} isSignedIn t={STORY_T} />
		</MarketingPage>
	),
} satisfies Stories;
