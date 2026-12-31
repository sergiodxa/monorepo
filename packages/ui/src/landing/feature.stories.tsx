/**
 * Claims in every grid: raised cards, an icon list, cards of mixed spans, and one hairline box whose
 * cells link to more.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import {
	BellRingIcon,
	CalendarClockIcon,
	GaugeIcon,
	GlobeIcon,
	NewspaperIcon,
	UsersIcon,
} from "@sdxc/icons";

import { HeadingScope } from "../components/heading-scope.js";

import { Feature } from "./feature.js";

/** The claims the grids draw, as icon, title and body. */
const CLAIMS = [
	[GaugeIcon, "Probes from 12 regions", "A failure pages only once two regions agree."],
	[BellRingIcon, "On-call that escalates", "Unacknowledged alerts move to the next person."],
	[GlobeIcon, "Status on your domain", "Point status.yourcompany.com at Beacon."],
	[CalendarClockIcon, "Cron heartbeats", "Know when a scheduled job silently stops."],
	[UsersIcon, "Roles for every team", "Give support read-only access to incidents."],
	[NewspaperIcon, "Incident write-ups", "Draft the post-mortem from the timeline."],
] as const;

export default {
	cards: () => (
		<HeadingScope>
			<Feature.Grid columns={3}>
				<Feature>
					<Feature.Icon>
						<GlobeIcon />
					</Feature.Icon>
					<Feature.Title>Six probe regions</Feature.Title>
					<Feature.Description>
						<p>
							Every check runs from <strong>three continents at once</strong>, so a regional blip
							never pages you.
						</p>
					</Feature.Description>
				</Feature>
				<Feature>
					<Feature.Icon>
						<BellRingIcon />
					</Feature.Icon>
					<Feature.Title>Alerts that agree</Feature.Title>
					<Feature.Description>
						<p>
							An incident opens only when <strong>two regions see the outage</strong>, then routes
							to whoever is on call.
						</p>
					</Feature.Description>
				</Feature>
				<Feature>
					<Feature.Icon>
						<GaugeIcon />
					</Feature.Icon>
					<Feature.Title>Latency, not just status</Feature.Title>
					<Feature.Description>
						<p>
							Track <strong>response time per region</strong> and publish it on your status page.
						</p>
					</Feature.Description>
				</Feature>
			</Feature.Grid>
		</HeadingScope>
	),
	iconList: () => (
		<HeadingScope>
			<Feature.Grid variant="list" columns={3}>
				{CLAIMS.map(([Icon, title, body]) => (
					<Feature key={title}>
						<Feature.Icon>
							<Icon aria-hidden="true" />
						</Feature.Icon>
						<Feature.Title>{title}</Feature.Title>
						<Feature.Description>{body}</Feature.Description>
					</Feature>
				))}
			</Feature.Grid>
		</HeadingScope>
	),
	mixedSpans: () => (
		<HeadingScope>
			<Feature.Grid columns={3}>
				{CLAIMS.slice(0, 4).map(([Icon, title, body], index) => (
					<Feature key={title} span={index === 0 || index === 3 ? 2 : undefined}>
						<Feature.Icon>
							<Icon aria-hidden="true" />
						</Feature.Icon>
						<Feature.Title>{title}</Feature.Title>
						<Feature.Description>{body}</Feature.Description>
					</Feature>
				))}
			</Feature.Grid>
		</HeadingScope>
	),
	linkedMosaic: () => (
		<HeadingScope>
			<Feature.Grid columns={2} variant="mosaic">
				{CLAIMS.slice(0, 4).map(([Icon, title, body]) => (
					<Feature key={title}>
						<Feature.Icon tone="brand">
							<Icon aria-hidden="true" />
						</Feature.Icon>
						<Feature.Title>{title}</Feature.Title>
						<Feature.Description>{body}</Feature.Description>
						<Feature.Action>
							<Feature.Link href="/docs">Read more</Feature.Link>
						</Feature.Action>
					</Feature>
				))}
			</Feature.Grid>
		</HeadingScope>
	),
} satisfies Stories;
