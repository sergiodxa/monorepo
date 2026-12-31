/**
 * Stories of the section saying how often feeds are checked, before the first check and after.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_INTL } from "~/app/test/stories";
import CadenceSection from "~/resources/views/settings/cadence";

export default {
	refreshed: () => (
		<CadenceSection
			intl={STORY_INTL}
			lastRefreshed={{
				short: STORY_INTL.t("settings.lastRefreshed", { date: "12 minutes ago" }),
				exact: STORY_INTL.t("settings.lastRefreshed", { date: "December 10, 2026" }),
			}}
		/>
	),
	neverRefreshed: () => (
		<CadenceSection
			intl={STORY_INTL}
			lastRefreshed={{ short: STORY_INTL.t("settings.neverRefreshed") }}
		/>
	),
} satisfies Stories;
