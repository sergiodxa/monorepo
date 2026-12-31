/**
 * The section of connected AI tools: two of them, and one with a long name allowed to do a lot.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_CONTEXT } from "~/app/test/stories";
import AgentList from "~/resources/views/account/agent-list";

/** Reads the texts the controller reads. */
const { t } = STORY_CONTEXT.intl;

/** The words every state shares. */
const SECTION = {
	title: t("grants.agents.title"),
	description: t("grants.agents.description"),
	disconnect: t("grants.agents.disconnect"),
	cancel: t("grants.confirm.cancel"),
};

export default {
	connected: () => (
		<AgentList
			{...SECTION}
			rows={[
				{
					id: "0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e01",
					name: "Desk Assistant",
					facts: ["assistant.example.com", t("grants.agents.uses", { app: "Reader" })],
					permissions: ["Read your library", "Save articles"],
					connectedOn: t("grants.agents.connectedOn", { date: "Dec 2, 2026" }),
					confirmation: {
						title: t("grants.agents.confirm.title", { agent: "Desk Assistant" }),
						description: t("grants.agents.confirm.description", { app: "Reader" }),
					},
				},
				{
					id: "0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e02",
					name: "tool.example.org",
					facts: [t("grants.agents.uses", { app: "Uptime" })],
					permissions: ["Read your monitors"],
					connectedOn: t("grants.agents.connectedOn", { date: "Aug 14, 2026" }),
					confirmation: {
						title: t("grants.agents.confirm.title", { agent: "tool.example.org" }),
						description: t("grants.agents.confirm.description", { app: "Uptime" }),
					},
				},
			]}
		/>
	),
	manyPermissions: () => (
		<AgentList
			{...SECTION}
			rows={[
				{
					id: "0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e03",
					name: "The Very Thorough Research and Reading Companion",
					facts: [
						"research-companion.assistants.example.com",
						t("grants.agents.uses", { app: "Reader" }),
					],
					permissions: [
						"Read your library",
						"Save articles",
						"Delete articles",
						"Read your highlights and the notes you wrote beside them",
						"Create and rename collections",
						"Subscribe to feeds and newsletters",
					],
					connectedOn: t("grants.agents.connectedOn", { date: "Dec 9, 2026" }),
					confirmation: {
						title: t("grants.agents.confirm.title", {
							agent: "The Very Thorough Research and Reading Companion",
						}),
						description: t("grants.agents.confirm.description", { app: "Reader" }),
					},
				},
			]}
		/>
	),
} satisfies Stories;
