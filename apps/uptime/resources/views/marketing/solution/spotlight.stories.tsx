/**
 * Stories for the capability a page argues in full, beside each of the scenes that can show it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import type { MarketingContent } from "~/resources/content/marketing";

import { BandPage, STORY_T } from "~/app/test/stories-public";
import { audiences } from "~/resources/content/marketing";
import { buildSolutionPageChrome } from "~/resources/views/marketing/solution";
import SolutionSpotlight from "~/resources/views/marketing/solution/spotlight";

/** The labels the page gives the band. */
const CHROME = buildSolutionPageChrome(STORY_T);

/** One page's argument, which every scene stands beside. */
const SPOTLIGHT: MarketingContent.Spotlight = audiences.agencies!.spotlight!;

export default {
	Monitors: () => (
		<BandPage>
			<SolutionSpotlight spotlight={SPOTLIGHT} media={CHROME.scenes.monitors} />
		</BandPage>
	),
	"Alert emails": () => (
		<BandPage>
			<SolutionSpotlight spotlight={SPOTLIGHT} media={CHROME.scenes.alerts} />
		</BandPage>
	),
	"Status page": () => (
		<BandPage>
			<SolutionSpotlight spotlight={SPOTLIGHT} media={CHROME.scenes["status-page"]} />
		</BandPage>
	),
	"Alert channels": () => (
		<BandPage>
			<SolutionSpotlight spotlight={SPOTLIGHT} media={CHROME.scenes["alert-channels"]} />
		</BandPage>
	),
	Maintenance: () => (
		<BandPage>
			<SolutionSpotlight spotlight={SPOTLIGHT} media={CHROME.scenes.maintenance} />
		</BandPage>
	),
	"Flow runs": () => (
		<BandPage>
			<SolutionSpotlight spotlight={SPOTLIGHT} media={CHROME.scenes.flow} />
		</BandPage>
	),
} satisfies Stories;
