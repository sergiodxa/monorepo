/**
 * A story for the home page's use cases and audiences.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { BandPage, STORY_T } from "~/app/test/stories-public";
import HomeUseCases from "~/resources/views/marketing/home/use-cases";

export default {
	Band: () => (
		<BandPage>
			<HomeUseCases t={STORY_T} />
		</BandPage>
	),
} satisfies Stories;
