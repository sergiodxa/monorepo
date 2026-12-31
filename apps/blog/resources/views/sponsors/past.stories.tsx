/**
 * The past sponsors, a wall of small faces with the ways to join them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { FEW, MANY } from "~/app/test/story-sponsors";
import { PastSponsors } from "~/resources/views/sponsors/past";

export default {
	few: () => <PastSponsors sponsors={FEW} />,
	many: () => <PastSponsors sponsors={MANY} />,
} satisfies Stories;
