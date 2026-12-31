/**
 * Stories for the browser flows page's first screen, for a visitor and for a teammate.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { BandPage, STORY_T } from "~/app/test/stories-public";
import BrowserFlowsHero from "~/resources/views/marketing/browser-flows/hero";

export default {
	Visitor: () => (
		<BandPage>
			<BrowserFlowsHero isSignedIn={false} t={STORY_T} />
		</BandPage>
	),
	"Signed in": () => (
		<BandPage>
			<BrowserFlowsHero isSignedIn t={STORY_T} />
		</BandPage>
	),
} satisfies Stories;
