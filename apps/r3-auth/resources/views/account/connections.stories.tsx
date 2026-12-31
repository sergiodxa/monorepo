/**
 * The services to sign in with: nothing connected, two accounts of one, and how connecting ends,
 * well or refused.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_CONTEXT } from "~/app/test/stories";
import { PROVIDERS } from "~/config/providers";
import ConnectionsView from "~/resources/views/account/connections";

/** Reads the texts the controller reads. */
const { t } = STORY_CONTEXT.intl;

/** The words every state shares. */
const PAGE = {
	notice: null,
	labels: {
		disconnect: {
			action: t("connections.disconnect.action"),
			title: t("connections.disconnect.title"),
			submit: t("connections.disconnect.submit"),
		},
		cancel: t("connections.cancel"),
	},
};

/** The service with no account connected. */
const NONE = {
	id: "github",
	name: PROVIDERS.github.name,
	help: t("connections.count", { count: 0 }),
	connect: t("connections.connect"),
	connections: [],
};

/** An account signed in with lately. */
const RECENT = {
	id: "0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e11",
	name: "ada-lovelace",
	details: `${t("connections.connectedOn", { date: "Mar 3, 2026" })}\u00a0· ${t("connections.lastUsedOn", { date: "Dec 9, 2026" })}`,
	disconnectDescription: t("connections.disconnect.description", { name: "ada-lovelace" }),
};

/** What an account connected before names were kept is called. */
const UNNAMED = t("connections.unnamed", { provider: NONE.name });

export default {
	empty: () => <ConnectionsView {...PAGE} providers={[NONE]} />,
	twoAccounts: () => (
		<ConnectionsView
			{...PAGE}
			providers={[
				{
					...NONE,
					help: t("connections.count", { count: 2 }),
					connect: t("connections.another"),
					connections: [
						RECENT,
						{
							id: "0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e12",
							name: UNNAMED,
							details: `${t("connections.connectedOn", { date: "Jan 20, 2026" })}\u00a0· ${t("connections.neverUsed")}`,
							disconnectDescription: t("connections.disconnect.description", { name: UNNAMED }),
						},
					],
				},
			]}
		/>
	),
	justConnected: () => (
		<ConnectionsView
			{...PAGE}
			notice={{
				color: "success",
				message: t("connections.results.connected", { provider: NONE.name }),
			}}
			providers={[
				{
					...NONE,
					help: t("connections.count", { count: 1 }),
					connect: t("connections.another"),
					connections: [RECENT],
				},
			]}
		/>
	),
	takenByAnother: () => (
		<ConnectionsView
			{...PAGE}
			notice={{ color: "danger", message: t("connections.results.taken", { provider: NONE.name }) }}
			providers={[NONE]}
		/>
	),
} satisfies Stories;
