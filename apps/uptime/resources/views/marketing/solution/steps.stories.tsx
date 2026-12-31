/**
 * Stories for how an audience gets started, on both grounds.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { BandPage, STORY_T } from "~/app/test/stories-public";
import { audiences } from "~/resources/content/marketing";
import { buildSolutionPageChrome } from "~/resources/views/marketing/solution";
import SolutionSteps from "~/resources/views/marketing/solution/steps";

/** The labels the page gives the band. */
const CHROME = buildSolutionPageChrome(STORY_T);

export default {
	plain: () => (
		<BandPage>
			<SolutionSteps
				steps={audiences.agencies!.steps}
				tone="plain"
				labels={{
					badge: CHROME.howItWorksBadge,
					title: CHROME.howItWorksTitle,
					description: CHROME.howItWorksDescription,
				}}
			/>
		</BandPage>
	),
	tinted: () => (
		<BandPage>
			<SolutionSteps
				steps={audiences.agencies!.steps}
				tone="tinted"
				labels={{
					badge: CHROME.howItWorksBadge,
					title: CHROME.howItWorksTitle,
					description: CHROME.howItWorksDescription,
				}}
			/>
		</BandPage>
	),
} satisfies Stories;
