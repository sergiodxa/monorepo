/**
 * Stories for what an audience page says the product covers, in rows of three and of two.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { BandPage, STORY_T } from "~/app/test/stories-public";
import { audiences } from "~/resources/content/marketing";
import { buildSolutionPageChrome } from "~/resources/views/marketing/solution";
import SolutionCapabilities from "~/resources/views/marketing/solution/capabilities";

/** The labels the page gives the band. */
const CHROME = buildSolutionPageChrome(STORY_T);

export default {
	"Six capabilities": () => (
		<BandPage>
			<SolutionCapabilities
				features={audiences.agencies!.features}
				labels={{
					badge: CHROME.everythingBadge,
					title: CHROME.everythingTitle,
					description: CHROME.everythingDescription,
					learnMore: CHROME.learnMoreLabel,
				}}
			/>
		</BandPage>
	),
	"Four capabilities": () => (
		<BandPage>
			<SolutionCapabilities
				features={audiences.agencies!.features.slice(0, 4)}
				labels={{
					badge: CHROME.everythingBadge,
					title: CHROME.everythingTitle,
					description: CHROME.everythingDescription,
					learnMore: CHROME.learnMoreLabel,
				}}
			/>
		</BandPage>
	),
} satisfies Stories;
