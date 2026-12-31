/**
 * The free check's page whole, before a check and after one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import type { TrialProbeState } from "~/app/http/controllers/trial/session";

import { STORY_LOCALE, STORY_NOW } from "~/app/test/stories";
import { STORY_T, STORY_HONEYPOT, MarketingPage } from "~/app/test/stories-public";
import TrialCheckView from "~/resources/views/trial/check";

/** A check the site answered. */
const UP: TrialProbeState = {
	url: "https://shop.example.com/",
	status: "up",
	responseStatus: 200,
	responseTimeMs: 184,
	location: null,
	checkedAt: STORY_NOW,
};

/** What every state of the check is drawn with. */
const FORM = {
	honeypot: STORY_HONEYPOT,
	turnstileSiteKey: null,
	t: STORY_T,
	locale: STORY_LOCALE,
};

export default {
	"Empty form": () => (
		<MarketingPage>
			<TrialCheckView {...FORM} view={{}} />
		</MarketingPage>
	),
	"Site is up": () => (
		<MarketingPage>
			<TrialCheckView {...FORM} view={{ probe: UP }} />
		</MarketingPage>
	),
} satisfies Stories;
