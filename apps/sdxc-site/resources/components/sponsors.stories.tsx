/**
 * The people who fund the work, as the landing thanks them: a few of them, and enough to fill
 * several rows.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { storySponsors } from "~/app/test/stories";
import Sponsors, { SponsorsFallback } from "~/resources/components/sponsors";

export default {
	fallback: () => <SponsorsFallback />,
	few: () => <Sponsors sponsors={storySponsors(4)} />,
	many: () => <Sponsors sponsors={storySponsors(30)} />,
} satisfies Stories;
