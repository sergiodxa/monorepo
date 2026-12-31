/**
 * Stories for the band every landing ends on, for a visitor, a teammate and with a second way
 * in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { LinkButton } from "@sdxc/ui";

import { BandPage, STORY_T } from "~/app/test/stories-public";
import ClosingBand from "~/resources/components/marketing/closing-band";

const COPY = {
	title: STORY_T("landing.marketingPage.finalCtaTitle"),
	description: STORY_T("landing.finalCta.body"),
	startLabel: STORY_T("landing.header.nav.cta.out"),
	dashboardLabel: STORY_T("landing.header.nav.cta.in"),
};

export default {
	visitor: () => (
		<BandPage>
			<ClosingBand isSignedIn={false} {...COPY} />
		</BandPage>
	),
	signedIn: () => (
		<BandPage>
			<ClosingBand isSignedIn {...COPY} />
		</BandPage>
	),
	secondAction: () => (
		<BandPage>
			<ClosingBand
				isSignedIn={false}
				{...COPY}
				secondary={
					<LinkButton href="/try" color="neutral" variant="ghost" size="lg">
						{STORY_T("landing.hero.cta.try", { days: 7 })}
					</LinkButton>
				}
			/>
		</BandPage>
	),
	titleAlone: () => (
		<BandPage>
			<ClosingBand isSignedIn={false} {...COPY} description={undefined} />
		</BandPage>
	),
} satisfies Stories;
