/**
 * A story for the free check on the home page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { BandPage, STORY_T, STORY_HONEYPOT } from "~/app/test/stories-public";
import HomeTry from "~/resources/views/marketing/home/try";

export default {
	Band: () => (
		<BandPage>
			<HomeTry honeypot={STORY_HONEYPOT} turnstileSiteKey={null} t={STORY_T} />
		</BandPage>
	),
} satisfies Stories;
