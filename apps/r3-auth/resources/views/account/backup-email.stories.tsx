/**
 * A backup address in place: at rest, and while someone is getting in with it, before and after
 * the wait that gives its owner time to stop them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { formatMoment } from "~/app/http/view-models/two-step";
import { STORY_CONTEXT, STORY_NOW } from "~/app/test/stories";
import BackupEmailView from "~/resources/views/account/backup-email";

/** Reads the texts the controller reads. */
const { t } = STORY_CONTEXT.intl;

/** A day in milliseconds, for the dates around the moment of the story. */
const DAY_MS = 24 * 60 * 60 * 1000;

/** The address and the words every state shares. */
const BACKUP = {
	address: "ada.backup@example.org",
	labels: {
		help: t("backupEmail.set.help"),
		remove: t("backupEmail.set.remove"),
		removeName: t("backupEmail.set.removeName"),
		stop: t("backupEmail.recovering.stop"),
	},
};

export default {
	set: () => <BackupEmailView {...BACKUP} recovery={null} />,
	recoveryWaiting: () => (
		<BackupEmailView
			{...BACKUP}
			recovery={t("backupEmail.recovering.waiting", {
				date: formatMoment(STORY_NOW.getTime() + 2 * DAY_MS, "en"),
			})}
		/>
	),
	recoveryOpen: () => <BackupEmailView {...BACKUP} recovery={t("backupEmail.recovering.open")} />,
} satisfies Stories;
