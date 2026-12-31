/**
 * An audience page and a use-case page whole.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_T, MarketingPage } from "~/app/test/stories-public";
import ProductMockup from "~/resources/components/marketing/product-mockups";
import { audiences, useCases } from "~/resources/content/marketing";
import SolutionPageView, { buildSolutionPageChrome } from "~/resources/views/marketing/solution";

/** The labels the page gives the band. */
const CHROME = buildSolutionPageChrome(STORY_T);

export default {
	Agencies: () => (
		<MarketingPage>
			<SolutionPageView
				content={audiences.agencies!}
				isSignedIn={false}
				chrome={CHROME}
				media={<ProductMockup area="status-page" t={STORY_T} />}
			/>
		</MarketingPage>
	),
	"Cron jobs, signed in": () => (
		<MarketingPage signedIn>
			<SolutionPageView
				content={useCases["cron-jobs"]!}
				isSignedIn
				chrome={CHROME}
				media={<ProductMockup area="cron" t={STORY_T} />}
			/>
		</MarketingPage>
	),
} satisfies Stories;
