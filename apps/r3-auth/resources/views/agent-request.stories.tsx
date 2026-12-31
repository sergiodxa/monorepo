/**
 * The page that asks whether an AI tool may use an app: looking only, making changes too, making
 * changes alone, and an app with a list of permissions of its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_CONTEXT, STORY_PICTURE, StoryPage } from "~/app/test/stories";
import { DEFAULT_APP_SCOPES } from "~/config/app-scopes";
import AgentRequestView from "~/resources/views/agent-request";
import routes from "~/routes/web";

const { t } = STORY_CONTEXT.intl;

/** What an app that lists no permissions of its own lets a tool do. */
const VIEW_SCOPE = {
	name: DEFAULT_APP_SCOPES.view,
	label: t("appScopes.view", { app: "Reader" }),
	description: null,
	makesChanges: false,
};

/** The permission such an app gives only when it is ticked. */
const CHANGE_SCOPE = {
	name: DEFAULT_APP_SCOPES.change,
	label: t("appScopes.change.label"),
	description: t("appScopes.change.help", { app: "Reader" }),
	makesChanges: true,
};

/** A tool on the web asking to look at one app. */
const PAGE = {
	app: { name: "Reader", logoUrl: null },
	account: { name: "Ada Lovelace", email: "ada@example.com", picture: STORY_PICTURE, letter: "A" },
	action: routes.agentAnswer.href(),
	requestId: "sample-request",
	otherAccountHref: routes.authorize.href(null, { searchParams: { prompt: "login" } }),
	title: t("agentRequest.title", { agent: "Assistant", app: "Reader" }),
	description: t("agentRequest.description", { agent: "Assistant", host: "assistant.example.com" }),
	scopes: [VIEW_SCOPE],
	warning: null,
	returnsTo: t("agentRequest.returnsTo", { host: "assistant.example.com" }),
	labels: {
		signedInAs: t("agentRequest.signedInAs"),
		given: t("agentRequest.given"),
		alsoChoose: t("agentRequest.alsoChoose"),
		choose: t("agentRequest.choose"),
		allow: t("agentRequest.allow"),
		deny: t("agentRequest.deny"),
		otherAccount: t("agentRequest.otherAccount"),
		later: t("agentRequest.later"),
	},
};

export default {
	viewOnly: () => (
		<StoryPage>
			<AgentRequestView {...PAGE} />
		</StoryPage>
	),
	programOnThisComputer: () => (
		<StoryPage>
			<AgentRequestView
				{...PAGE}
				scopes={[VIEW_SCOPE, CHANGE_SCOPE]}
				warning={t("agentRequest.local", { agent: "Assistant" })}
				returnsTo={null}
			/>
		</StoryPage>
	),
	changesOnly: () => (
		<StoryPage>
			<AgentRequestView {...PAGE} scopes={[CHANGE_SCOPE]} />
		</StoryPage>
	),
	manyPermissions: () => (
		<StoryPage>
			<AgentRequestView
				{...PAGE}
				app={{ name: "Reader", logoUrl: STORY_PICTURE }}
				scopes={[
					{
						name: "articles.read",
						label: "Read your saved articles",
						description: "Also the ones you archived, with your notes and highlights.",
						makesChanges: false,
					},
					{
						name: "feeds.read",
						label: "See the feeds you follow",
						description: null,
						makesChanges: false,
					},
					{
						name: "articles.write",
						label: "Save, archive and delete articles",
						description: "A deleted article cannot be brought back.",
						makesChanges: true,
					},
					{
						name: "feeds.write",
						label: "Follow and unfollow feeds",
						description: null,
						makesChanges: true,
					},
				]}
			/>
		</StoryPage>
	),
} satisfies Stories;
