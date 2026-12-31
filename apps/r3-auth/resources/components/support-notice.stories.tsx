/**
 * Support waiting for an answer: one request, named after who asks, and several at once.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { formatMoment } from "~/app/http/view-models/two-step";
import { STORY_CONTEXT, STORY_NOW } from "~/app/test/stories";
import { SupportNotice } from "~/resources/components/support-notice";

/** The app's own words. */
const { t } = STORY_CONTEXT.intl;

/** When the first request closes. */
const CLOSES_ON = formatMoment(STORY_NOW.getTime() + 36 * 60 * 60 * 1000, "en");

export default {
	one: () => (
		<SupportNotice
			title={t("support.titles.waiting", { admin: "Grace Hopper", app: "Reader" })}
			description={t("support.waiting.description", { date: CLOSES_ON })}
			action={t("support.waiting.action")}
		/>
	),
	several: () => (
		<SupportNotice
			title={t("support.waiting.many", { count: 3 })}
			description={t("support.waiting.manyDescription", { date: CLOSES_ON })}
			action={t("support.waiting.action")}
		/>
	),
} satisfies Stories;
