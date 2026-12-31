/**
 * The authorized apps: none yet, a few with an AI tool and past support requests, and one while a
 * support request waits for an answer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { formatMoment } from "~/app/http/view-models/two-step";
import { STORY_CONTEXT, STORY_NOW, STORY_PICTURE } from "~/app/test/stories";
import GrantsView from "~/resources/views/account/grants";

/** Reads the texts the controller reads. */
const { t } = STORY_CONTEXT.intl;

/** A day in milliseconds, for the dates around the moment of the story. */
const DAY_MS = 24 * 60 * 60 * 1000;

/** The page of a person who authorized no app, connected no tool and was asked nothing. */
const PAGE = {
	empty: { title: t("grants.empty.title"), description: t("grants.empty.description") },
	labels: { revoke: t("grants.actions.revoke") },
	confirm: {
		title: t("grants.confirm.revoke.title"),
		confirm: t("grants.confirm.revoke.confirm"),
		cancel: t("grants.confirm.cancel"),
	},
	grants: [],
	agents: {
		title: t("grants.agents.title"),
		description: t("grants.agents.description"),
		disconnect: t("grants.agents.disconnect"),
		cancel: t("grants.confirm.cancel"),
		rows: [],
	},
	support: null,
	waiting: null,
};

/** An app with everything registered. */
const READER = {
	clientId: "0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e31",
	clientName: "Reader",
	clientDescription: "Keeps the articles you want to read later.",
	clientLogoUrl: STORY_PICTURE,
	clientWebsiteUrl: "https://reader.example.com",
	authorizedOn: t("grants.authorizedOn", { date: "Dec 2, 2026" }),
	confirmDescription: t("grants.confirm.revoke.description", { client: "Reader" }),
};

/** An app that registered only its name. */
const UPTIME = {
	clientId: "0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e32",
	clientName: "Uptime",
	clientDescription: null,
	clientLogoUrl: null,
	clientWebsiteUrl: null,
	authorizedOn: t("grants.authorizedOn", { date: "Aug 14, 2026" }),
	confirmDescription: t("grants.confirm.revoke.description", { client: "Uptime" }),
};

export default {
	empty: () => <GrantsView {...PAGE} />,
	appsAndTools: () => (
		<GrantsView
			{...PAGE}
			grants={[UPTIME, READER]}
			support={{
				title: t("support.title"),
				description: t("support.description"),
				action: t("grants.actions.support"),
			}}
			agents={{
				...PAGE.agents,
				rows: [
					{
						id: "0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e33",
						name: "Desk Assistant",
						facts: ["assistant.example.com", t("grants.agents.uses", { app: "Reader" })],
						permissions: ["Read your library", "Save articles"],
						connectedOn: t("grants.agents.connectedOn", { date: "Dec 5, 2026" }),
						confirmation: {
							title: t("grants.agents.confirm.title", { agent: "Desk Assistant" }),
							description: t("grants.agents.confirm.description", { app: "Reader" }),
						},
					},
				],
			}}
		/>
	),
	supportWaiting: () => (
		<GrantsView
			{...PAGE}
			grants={[READER]}
			waiting={{
				title: t("support.titles.waiting", { admin: "Grace Hopper", app: "Reader" }),
				description: t("support.waiting.description", {
					date: formatMoment(STORY_NOW.getTime() + DAY_MS, "en"),
				}),
				action: t("support.waiting.action"),
			}}
		/>
	),
} satisfies Stories;
