/**
 * The current sponsors, drawn large and named: a few, a wall of them, and as the last thing on
 * the page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { FEW, MANY } from "~/app/test/story-sponsors";
import { CurrentSponsors } from "~/resources/views/sponsors/current";

export default {
	few: () => <CurrentSponsors sponsors={FEW} closing={false} />,
	many: () => <CurrentSponsors sponsors={MANY} closing={false} />,
	closing: () => <CurrentSponsors sponsors={FEW} closing />,
} satisfies Stories;
