/**
 * The document around every page: a short page, whose footer still reaches the foot of the window.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { LandingHeader, LandingSection } from "@sdxc/ui/landing";

import { StoryBookPage } from "~/app/test/stories";

export default {
	shortPage: () => (
		<StoryBookPage>
			<main>
				<LandingSection id="page" level={1}>
					<LandingHeader>
						<LandingHeader.Title>A page of one line</LandingHeader.Title>
					</LandingHeader>
				</LandingSection>
			</main>
		</StoryBookPage>
	),
} satisfies Stories;
