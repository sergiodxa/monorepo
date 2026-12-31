/**
 * The strip above every page of a support visit, with an email address and with only a name.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { minutesAgo, STORY_INTL, STORY_LOCALE } from "~/app/test/stories";
import SupportVisitBanner from "~/resources/components/support-visit-banner";

const PERSON = { id: "user_ana", name: "Ana Torres", email: "ana@acme.example.com", avatar: "" };

const PAGE = {
	intl: STORY_INTL,
	locale: STORY_LOCALE,
	visit: {
		id: "visit_1",
		actor: { id: "user_support", name: "Lucía Pérez" },
		permissions: [],
		endsAt: new Date(minutesAgo(-45)),
	},
};

export default {
	usual: () => <SupportVisitBanner {...PAGE} viewer={PERSON} />,
	withoutEmail: () => <SupportVisitBanner {...PAGE} viewer={{ ...PERSON, email: "" }} />,
} satisfies Stories;
