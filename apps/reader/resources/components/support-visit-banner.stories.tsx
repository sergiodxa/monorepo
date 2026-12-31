/**
 * Stories of the strip over every page during a support visit.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import {
	STORY_INTL,
	STORY_INTL_ES,
	STORY_LOCALE,
	STORY_LOCALE_ES,
	STORY_VIEWER,
} from "~/app/test/stories";
import { STORY_NOW } from "~/app/test/story-clock";
import SupportVisitBanner from "~/resources/components/support-visit-banner";

/** A visit that ends half an hour after the stories' clock. */
const VISIT = {
	id: "visit_story",
	actor: { id: "actor_story", name: "Grace from support" },
	permissions: ["feeds:read" as const],
	endsAt: new Date(STORY_NOW + 30 * 60_000),
};

export default {
	visit: () => (
		<SupportVisitBanner
			intl={STORY_INTL}
			locale={STORY_LOCALE}
			viewer={{ ...STORY_VIEWER, id: "reader_story" }}
			visit={VISIT}
		/>
	),
	longAddress: () => (
		<SupportVisitBanner
			intl={STORY_INTL_ES}
			locale={STORY_LOCALE_ES}
			viewer={{
				...STORY_VIEWER,
				id: "reader_story",
				email: "a-very-long-mailbox-name-nobody-would-type-twice@subscriptions.reader.example.com",
			}}
			visit={VISIT}
		/>
	),
} satisfies Stories;
