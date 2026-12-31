/**
 * Stories for the home page's first screen, for a visitor and for a teammate.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_INTL } from "~/app/test/stories";
import { BandPage } from "~/app/test/stories-public";
import HomeHero from "~/resources/views/marketing/home/hero";

export default {
	Visitor: () => (
		<BandPage>
			<HomeHero isSignedIn={false} intl={STORY_INTL} />
		</BandPage>
	),
	"Signed in": () => (
		<BandPage>
			<HomeHero isSignedIn intl={STORY_INTL} />
		</BandPage>
	),
} satisfies Stories;
