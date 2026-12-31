/**
 * The whole dashboard of a team with a few monitors of most types, one of them down.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories, StoryFrames } from "@sdxc/stories";

import { STORY_INTL, STORY_LOCALE, STORY_NOW, STORY_TEAM } from "~/app/test/stories";
import { monitor } from "~/app/test/story-records";
import {
	CronJobCountCard,
	DnsCountCard,
	FlowCountCard,
	HttpCountCard,
	SlowestEndpointCard,
	TcpCountCard,
	UptimeCard,
	UsageCard,
} from "~/resources/views/dashboard/cards";
import DashboardOverview from "~/resources/views/dashboard/overview";
import DashboardPanel, { panelSrc } from "~/resources/views/dashboard/panel";
import routes from "~/routes/web";

const { cards } = routes.app.team.dashboard;

/** What every part of the page is shown with. */
const PART = { team: STORY_TEAM, intl: STORY_INTL, locale: STORY_LOCALE };

const team = STORY_TEAM.slug;

export const frames = {
	[cards.usage.href({ team })]: () => (
		<UsageCard {...PART} consumed={128_455} estimated={432_000} />
	),
	[cards.uptime.href({ team })]: () => <UptimeCard {...PART} percent={99} />,
	[cards.slowestEndpoint.href({ team })]: () => (
		<SlowestEndpointCard {...PART} name="Checkout" responseTimeMs={2310} />
	),
	[cards.count.href({ team, resource: "http" })]: () => (
		<HttpCountCard {...PART} counts={{ total: 12, up: 11, down: 1 }} />
	),
	[cards.count.href({ team, resource: "dns" })]: () => (
		<DnsCountCard {...PART} counts={{ total: 3, ok: 2, changed: 1, error: 0 }} />
	),
	[cards.count.href({ team, resource: "tcp" })]: () => (
		<TcpCountCard {...PART} counts={{ total: 2, up: 2, down: 0 }} />
	),
	[cards.count.href({ team, resource: "flow" })]: () => (
		<FlowCountCard {...PART} counts={{ total: 1, up: 1, down: 0, error: 0 }} />
	),
	[cards.count.href({ team, resource: "cron-jobs" })]: () => (
		<CronJobCountCard {...PART} counts={{ total: 0, healthy: 0, late: 0, missed: 0 }} />
	),
	[panelSrc(team, "http", 0)]: () => (
		<DashboardPanel
			{...PART}
			now={STORY_NOW}
			refresh={0}
			tab="http"
			httpRows={[
				{ monitor: monitor(), health: "up", sparklinePoints: [] },
				{
					monitor: monitor({ id: "monitor_down", name: "Checkout" }),
					health: "down",
					sparklinePoints: [],
				},
			]}
		/>
	),
} satisfies StoryFrames;

export default {
	loaded: () => <DashboardOverview {...PART} tab="http" refresh={0} />,
} satisfies Stories;
