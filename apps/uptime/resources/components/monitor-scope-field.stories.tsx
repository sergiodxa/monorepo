/**
 * What a rule applies to: the whole team, one kind of monitor, one monitor, a team with none, and
 * a scope the form refused.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { refused, STORY_INTL } from "~/app/test/stories";
import { LONG_NAME } from "~/app/test/story-records";
import MonitorScopeField from "~/resources/components/monitor-scope-field";

const FIELD = {
	intl: STORY_INTL,
	description: "Which monitors this alert listens to.",
	selected: { monitorType: null, monitorId: null },
	groups: [
		{
			monitorType: "http" as const,
			monitors: [
				{ id: "http_home", name: "Home page" },
				{ id: "http_exports", name: LONG_NAME },
			],
		},
		{ monitorType: "tcp" as const, monitors: [{ id: "tcp_db", name: "Primary database" }] },
	],
};

export default {
	wholeTeam: () => <MonitorScopeField {...FIELD} />,
	oneKind: () => (
		<MonitorScopeField {...FIELD} selected={{ monitorType: "http", monitorId: null }} />
	),
	oneMonitor: () => (
		<MonitorScopeField {...FIELD} selected={{ monitorType: "http", monitorId: "http_exports" }} />
	),
	noMonitors: () => <MonitorScopeField {...FIELD} groups={[]} />,
	refused: () => (
		<MonitorScopeField
			{...FIELD}
			submission={refused(
				{ scope: "http:gone" },
				{ scope: "That monitor no longer exists. Pick another one." },
			)}
		/>
	),
} satisfies Stories;
