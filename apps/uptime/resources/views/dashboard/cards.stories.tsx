/**
 * Every figure at the top of the dashboard: as usual, before there is anything to count, and when
 * what it counts could not be read.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";
import type { Handle, RemixNode } from "remix/component";

import { StatCard } from "@sdxc/ui/app";

import { STORY_INTL, STORY_LOCALE, STORY_TEAM } from "~/app/test/stories";
import { LONG_NAME } from "~/app/test/story-records";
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

/** What every card that counts monitors is shown with. */
const COUNTED = { team: STORY_TEAM, intl: STORY_INTL };

/** What every figure is shown with. */
const FIGURE = { intl: STORY_INTL, locale: STORY_LOCALE };

/** A row of cards, as wide as the dashboard makes it. */
function Row(handle: Handle<{ columns: number; children: RemixNode }>) {
	return () => (
		<StatCard.Group columns={handle.props.columns}>{handle.props.children}</StatCard.Group>
	);
}

export default {
	figures: () => (
		<Row columns={3}>
			<UsageCard {...FIGURE} consumed={128_455} estimated={432_000} />
			<UptimeCard {...FIGURE} percent={99} />
			<SlowestEndpointCard {...FIGURE} name={LONG_NAME} responseTimeMs={4312} />
		</Row>
	),
	noFigures: () => (
		<Row columns={3}>
			<UsageCard {...FIGURE} consumed={0} estimated={null} />
			<UptimeCard {...FIGURE} percent={null} />
			<SlowestEndpointCard {...FIGURE} name={null} responseTimeMs={null} />
		</Row>
	),
	unavailable: () => (
		<Row columns={3}>
			<UsageCard {...FIGURE} consumed={null} estimated={null} />
			<UptimeCard {...FIGURE} percent={null} failed />
			<SlowestEndpointCard {...FIGURE} name={null} responseTimeMs={null} failed />
		</Row>
	),
	counts: () => (
		<Row columns={5}>
			<HttpCountCard {...COUNTED} counts={{ total: 128, up: 124, down: 4 }} />
			<DnsCountCard {...COUNTED} counts={{ total: 12, ok: 9, changed: 2, error: 1 }} />
			<TcpCountCard {...COUNTED} counts={{ total: 6, up: 6, down: 0 }} />
			<FlowCountCard {...COUNTED} counts={{ total: 5, up: 3, down: 1, error: 1 }} />
			<CronJobCountCard {...COUNTED} counts={{ total: 31, healthy: 28, late: 2, missed: 1 }} />
		</Row>
	),
	noMonitors: () => (
		<Row columns={5}>
			<HttpCountCard {...COUNTED} counts={{ total: 0, up: 0, down: 0 }} />
			<DnsCountCard {...COUNTED} counts={{ total: 0, ok: 0, changed: 0, error: 0 }} />
			<TcpCountCard {...COUNTED} counts={{ total: 0, up: 0, down: 0 }} />
			<FlowCountCard {...COUNTED} counts={{ total: 0, up: 0, down: 0, error: 0 }} />
			<CronJobCountCard {...COUNTED} counts={{ total: 0, healthy: 0, late: 0, missed: 0 }} />
		</Row>
	),
} satisfies Stories;
