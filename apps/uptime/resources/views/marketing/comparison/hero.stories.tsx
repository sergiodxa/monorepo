/**
 * Stories for a comparison's first screen, for a visitor and for a teammate.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { BandPage, STORY_T } from "~/app/test/stories-public";
import { comparisons } from "~/resources/content/marketing";
import ComparisonHero from "~/resources/views/marketing/comparison/hero";

export default {
	Visitor: () => (
		<BandPage>
			<ComparisonHero
				isSignedIn={false}
				slug="uptimerobot"
				content={comparisons.uptimerobot!}
				t={STORY_T}
			/>
		</BandPage>
	),
	"Signed in": () => (
		<BandPage>
			<ComparisonHero
				isSignedIn
				slug="uptimerobot"
				content={comparisons.uptimerobot!}
				t={STORY_T}
			/>
		</BandPage>
	),
} satisfies Stories;
