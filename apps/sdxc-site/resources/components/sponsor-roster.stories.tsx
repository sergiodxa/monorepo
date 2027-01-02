/**
 * The two lists on the sponsors page: who funds the work now, with nobody, one and many of them,
 * and who funded it before.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import type { SponsorRoster } from "~/app/services/sponsors";

import { storySponsors } from "~/app/test/stories";
import {
	CurrentSponsors,
	CurrentSponsorsFallback,
	PastSponsors,
	PastSponsorsFallback,
} from "~/resources/components/sponsor-roster";

/** The window beside the pitch, as the page's Markdown places it. */
function currentSponsors(roster: SponsorRoster) {
	return <CurrentSponsors roster={roster} />;
}

export default {
	currentFallback: () => <CurrentSponsorsFallback />,
	pastFallback: () => <PastSponsorsFallback />,
	nobodyNow: () => currentSponsors({ current: [], past: [] }),
	oneNow: () => currentSponsors({ current: storySponsors(1), past: storySponsors(1) }),
	manyNow: () => currentSponsors({ current: storySponsors(9), past: storySponsors(40) }),
	onePast: () => <PastSponsors sponsors={storySponsors(1)} />,
	manyPast: () => <PastSponsors sponsors={storySponsors(40)} />,
} satisfies Stories;
