/**
 * A story for the terms of service, inside the site they belong to.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { MarketingPage, STORY_T } from "~/app/test/stories-public";
import TermsView from "~/resources/views/legal/terms";
export default {
	Terms: () => (
		<MarketingPage>
			<TermsView t={STORY_T} />
		</MarketingPage>
	),
} satisfies Stories;
