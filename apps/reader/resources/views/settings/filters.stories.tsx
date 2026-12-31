/**
 * Stories of the section that counts a reader's filters and leads to them: none, one and many.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_INTL } from "~/app/test/stories";
import FiltersSection from "~/resources/views/settings/filters";

export default {
	none: () => <FiltersSection intl={STORY_INTL} filters={0} />,
	one: () => <FiltersSection intl={STORY_INTL} filters={1} />,
	many: () => <FiltersSection intl={STORY_INTL} filters={24} />,
} satisfies Stories;
