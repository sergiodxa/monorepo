/**
 * Stories of the band every public page ends with.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_T, STORY_T_ES, StoryBand } from "~/app/test/stories";
import ClosingSection from "~/resources/components/marketing/closing-section";

export default {
	closing: () => (
		<StoryBand>
			<ClosingSection
				t={STORY_T}
				title={STORY_T("landing.closing.title")}
				action={STORY_T("landing.hero.cta")}
			/>
		</StoryBand>
	),
	longTitle: () => (
		<StoryBand spanish>
			<ClosingSection
				t={STORY_T_ES}
				title={STORY_T_ES("landing.useCases.pages.developers.meta.title")}
				action={STORY_T_ES("landing.hero.cta")}
			/>
		</StoryBand>
	),
	signedIn: () => (
		<StoryBand>
			<ClosingSection
				t={STORY_T}
				title={STORY_T("landing.closing.title")}
				action={STORY_T("landing.hero.cta")}
				isSignedIn
			/>
		</StoryBand>
	),
} satisfies Stories;
