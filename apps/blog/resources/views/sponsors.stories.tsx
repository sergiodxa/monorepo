/**
 * The sponsors page before anybody could be read, with a few sponsors, and with a wall of current
 * and past ones whose names run long.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { NO_SPONSORS } from "~/app/services/sponsors";
import { renderPage } from "~/app/test/stories";
import { FEW, MANY } from "~/app/test/story-sponsors";
import { SponsorsView } from "~/resources/views/sponsors";

export default {
	nobodyRead: () => renderPage(SponsorsView, NO_SPONSORS),
	fewSponsors: () => renderPage(SponsorsView, { current: FEW, past: [] }),
	manySponsors: () => renderPage(SponsorsView, { current: MANY, past: MANY.slice(3) }),
	onlyPast: () => renderPage(SponsorsView, { current: [], past: FEW }),
} satisfies Stories;
