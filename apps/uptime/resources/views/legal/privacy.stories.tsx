/**
 * A story for the privacy policy, inside the site it belongs to.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { MarketingPage, STORY_T } from "~/app/test/stories-public";
import PrivacyView from "~/resources/views/legal/privacy";
export default {
	Privacy: () => (
		<MarketingPage>
			<PrivacyView t={STORY_T} />
		</MarketingPage>
	),
} satisfies Stories;
