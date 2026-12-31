/**
 * Asking to open a user's app: the first request, with earlier ones in several statuses, a refused
 * form, and a user nobody can ask.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_CONTEXT } from "~/app/test/stories";
import { SubjectSupportView } from "~/resources/views/admin/subject-support";
import { SUPPORT_APPS, SUPPORT_LABELS } from "~/resources/views/admin/support-fields.stories";

const { t } = STORY_CONTEXT.intl;

/** What the requests about Reader have in common. */
const REQUEST = {
	adminId: "0198c1f2-11aa-7c3a-9a44-1f0d2c9b7e02",
	app: "Reader",
	title: "Reader",
	logoUrl: null,
	reason: "You wrote that an article is missing, and we want to see why.",
	permissions: ["See your saved articles"],
	openHref: null,
};

/** Who asked. */
const ASKED_BY = t("support.facts.askedBy", { admin: "Grace Hopper" });

/** One request waiting for an answer, one allowed, and two that are over. */
const REQUESTS: SubjectSupportView.Request[] = [
	{
		...REQUEST,
		id: "0198c1f2-55dd-7c3a-9a44-1f0d2c9b7e50",
		app: "Uptime",
		title: "Uptime",
		reason: "You wrote that your monitor shows as down, and we want to see why.",
		permissions: [t("appScopes.view", { app: "Uptime" }), t("appScopes.change.label")],
		state: "waiting",
		facts: [ASKED_BY, t("support.facts.answerBy", { date: "December 13 at 2:10 PM UTC" })],
		status: { label: t("support.status.waiting"), color: "brand" },
	},
	{
		...REQUEST,
		id: "0198c1f2-55dd-7c3a-9a44-1f0d2c9b7e51",
		openHref: "/admin/support/0198c1f2-55dd-7c3a-9a44-1f0d2c9b7e51",
		state: "allowed",
		facts: [
			ASKED_BY,
			t("support.facts.openBy", { date: "December 11 at 9:00 AM UTC" }),
			t("support.facts.neverOpened"),
		],
		status: { label: t("support.status.allowed"), color: "success" },
	},
	{
		...REQUEST,
		id: "0198c1f2-55dd-7c3a-9a44-1f0d2c9b7e52",
		state: "ended",
		facts: [ASKED_BY, t("support.facts.lastOpened", { date: "November 20 at 4:45 PM UTC" })],
		status: { label: t("support.status.ended"), color: "neutral" },
	},
	{
		...REQUEST,
		id: "0198c1f2-55dd-7c3a-9a44-1f0d2c9b7e53",
		state: "declined",
		facts: [ASKED_BY],
		status: { label: t("support.status.declined"), color: "neutral" },
	},
];

/** The props every state of the page shares. */
const PAGE = {
	apps: SUPPORT_APPS,
	requests: [],
	cancelHref: "/admin/subjects/0198c1f2-11aa-7c3a-9a44-1f0d2c9b7e01",
	labels: {
		...SUPPORT_LABELS,
		ask: t("admin.support.form.title"),
		form: {
			submit: t("admin.support.form.submit"),
			cancel: t("admin.cancel"),
			invalid: t("admin.support.form.invalid"),
		},
		unavailable: {
			title: t("admin.support.unavailable.noApps.title"),
			description: t("admin.support.unavailable.noApps.description"),
		},
		requests: t("admin.support.requests"),
		open: t("admin.support.actions.open"),
		end: t("admin.support.actions.end"),
		cancelRequest: t("admin.support.actions.cancel"),
	},
};

export default {
	firstRequest: () => <SubjectSupportView {...PAGE} />,
	withRequests: () => <SubjectSupportView {...PAGE} requests={REQUESTS} />,
	refused: () => (
		<SubjectSupportView
			{...PAGE}
			values={{ clientId: "0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e55", reason: "", scopes: [] }}
			issues={[{ message: t("admin.support.form.errors.reason"), path: ["reason"] }]}
		/>
	),
	noApps: () => <SubjectSupportView {...PAGE} apps={[]} requests={REQUESTS.slice(2)} />,
	admin: () => (
		<SubjectSupportView
			{...PAGE}
			apps={[]}
			labels={{
				...PAGE.labels,
				unavailable: {
					title: t("admin.support.unavailable.admin.title"),
					description: t("admin.support.unavailable.admin.description"),
				},
			}}
		/>
	),
} satisfies Stories;
