/**
 * Stories of what a support visit sees at a page the reader did not open to it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_INTL, STORY_INTL_ES, STORY_LOCALE_ES, StoryPage } from "~/app/test/stories";
import VisitRefused from "~/resources/views/visit-refused";

export default {
	refused: () => (
		<StoryPage>
			<VisitRefused intl={STORY_INTL} person="ada@reader.example.com" />
		</StoryPage>
	),
	longAddress: () => (
		<StoryPage locale={STORY_LOCALE_ES}>
			<VisitRefused
				intl={STORY_INTL_ES}
				person="a-very-long-mailbox-name-nobody-would-type-twice@subscriptions.reader.example.com"
			/>
		</StoryPage>
	),
} satisfies Stories;
