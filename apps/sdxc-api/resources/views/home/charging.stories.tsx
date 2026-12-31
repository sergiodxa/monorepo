/**
 * The four steps of a payment, and what stays free.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { StorySection } from "~/app/test/stories";
import Charging from "~/resources/views/home/charging";

export default {
	usual: () => (
		<StorySection>
			<Charging />
		</StorySection>
	),
} satisfies Stories;
