/**
 * Stories of the section that brings feeds in from a file and takes them out: as it opens, and
 * after an import that worked, half worked and could not be read.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_INTL } from "~/app/test/stories";
import TransferSection from "~/resources/views/settings/transfer";

export default {
	transfer: () => <TransferSection intl={STORY_INTL} note={null} />,
	imported: () => (
		<TransferSection
			intl={STORY_INTL}
			note={{
				message: [
					STORY_INTL.t("feeds.transfer.import.alreadyFollowing", { count: 4 }),
					STORY_INTL.t("feeds.transfer.import.failed", { count: 2 }),
					STORY_INTL.t("feeds.transfer.import.overLimit", { count: 31 }),
				].join(" "),
				color: "warning",
			}}
		/>
	),
	unreadable: () => (
		<TransferSection
			intl={STORY_INTL}
			note={{ message: STORY_INTL.t("feeds.transfer.import.unreadable"), color: "danger" }}
		/>
	),
} satisfies Stories;
