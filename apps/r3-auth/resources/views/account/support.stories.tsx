/**
 * Requests from support to open an app as the person: none, one of each kind, and only those that
 * are over.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { formatMoment } from "~/app/http/view-models/two-step";
import { STORY_CONTEXT, STORY_NOW, STORY_PICTURE } from "~/app/test/stories";
import SupportView from "~/resources/views/account/support";

/** Reads the texts the controller reads. */
const { t } = STORY_CONTEXT.intl;

/** A day in milliseconds, for the dates around the moment of the story. */
const DAY_MS = 24 * 60 * 60 * 1000;

/** The words every state shares. */
const LABELS = {
	waiting: t("support.sections.waiting"),
	current: t("support.sections.current"),
	past: t("support.sections.past"),
	allow: t("support.actions.allow"),
	decline: t("support.actions.decline"),
	end: t("support.actions.end"),
	empty: { title: t("support.empty.title"), description: t("support.empty.description") },
};

/** The day and time some days from the moment of the story. */
function momentIn(days: number): string {
	return formatMoment(STORY_NOW.getTime() + days * DAY_MS, "en");
}

/** What every request to open one app shares. */
const READER = {
	adminId: "0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e70",
	app: "Reader",
	logoUrl: STORY_PICTURE,
	permissions: ["Read your library", "Save articles"],
	status: null,
};

/** A request that waits for an answer. */
const WAITING = {
	...READER,
	id: "0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e71",
	state: "waiting" as const,
	title: t("support.titles.waiting", { admin: "Grace Hopper", app: "Reader" }),
	reason: "You wrote that saved articles disappear after a while, and I want to see it happen.",
	facts: [t("support.facts.answerBy", { date: momentIn(1) })],
};

/** A request that gives access now. */
const ALLOWED = {
	...READER,
	id: "0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e72",
	state: "allowed" as const,
	app: "Uptime",
	logoUrl: null,
	title: t("support.titles.allowed", { admin: "Grace Hopper", app: "Uptime" }),
	reason: "To check why your monitor does not alert.",
	permissions: ["Read your monitors"],
	facts: [
		t("support.facts.openBy", { date: momentIn(0.5) }),
		t("support.facts.lastOpened", { date: momentIn(-0.1) }),
	],
};

/** Requests that are over, one for each way they end. */
const PAST = [
	{
		...READER,
		id: "0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e73",
		state: "ended" as const,
		title: t("support.titles.past", { admin: "Grace Hopper", app: "Reader" }),
		reason: "To move your library to the new importer.",
		facts: [t("support.facts.lastOpened", { date: momentIn(-30) })],
		status: { label: t("support.status.ended"), color: "neutral" as const },
	},
	{
		...READER,
		id: "0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e74",
		state: "declined" as const,
		title: t("support.titles.past", { admin: "Alan Turing", app: "Reader" }),
		reason: "To look at your reading statistics.",
		facts: [],
		status: { label: t("support.status.declined"), color: "neutral" as const },
	},
	{
		...READER,
		id: "0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e75",
		state: "expired" as const,
		title: t("support.titles.past", { admin: "Alan Turing", app: "Reader" }),
		reason: "To see the import that failed.",
		facts: [],
		status: { label: t("support.status.expired"), color: "neutral" as const },
	},
];

export default {
	empty: () => <SupportView labels={LABELS} requests={[]} />,
	everySection: () => <SupportView labels={LABELS} requests={[WAITING, ALLOWED, ...PAST]} />,
	onlyPast: () => <SupportView labels={LABELS} requests={PAST} />,
} satisfies Stories;
