/**
 * Stories for the hero feature, audience and use-case pages share, for a visitor and for a
 * teammate, with short and long promises.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { BandPage, STORY_T } from "~/app/test/stories-public";
import PageHero from "~/resources/components/marketing/page-hero";
import ProductMockup from "~/resources/components/marketing/product-mockups";
import { audiences, features } from "~/resources/content/marketing";

const LABELS = {
	start: STORY_T("landing.hero.cta.out"),
	dashboard: STORY_T("landing.hero.cta.in"),
	pricing: STORY_T("landing.hero.cta.pricing"),
	try: STORY_T("landing.hero.cta.try", { days: 7 }),
};

export default {
	Visitor: () => (
		<BandPage>
			<PageHero
				content={features.monitors!}
				isSignedIn={false}
				labels={LABELS}
				media={<ProductMockup area="monitor" t={STORY_T} />}
			/>
		</BandPage>
	),
	"Signed in": () => (
		<BandPage>
			<PageHero
				content={features.monitors!}
				isSignedIn
				labels={LABELS}
				media={<ProductMockup area="monitor" t={STORY_T} />}
			/>
		</BandPage>
	),
	Audience: () => (
		<BandPage>
			<PageHero
				content={audiences.agencies!}
				isSignedIn={false}
				labels={LABELS}
				media={<ProductMockup area="status-page" t={STORY_T} />}
			/>
		</BandPage>
	),
} satisfies Stories;
