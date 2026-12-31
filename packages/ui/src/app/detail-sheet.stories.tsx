/**
 * A list of monitors with one open in the sheet beside it, its properties and recent activity.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { CircleCheckIcon, CircleDotIcon, RocketIcon } from "@sdxc/icons";
import { bg, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { listStyle } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { is, m, minBs, p, pb, pi } from "@sdxc/u/size";
import { text, weight } from "@sdxc/u/typography";

import { Badge } from "../components/badge.js";
import { Button } from "../components/button.js";
import { PropertyList } from "../components/property-list.js";
import { Timeline } from "../components/timeline.js";
import { StoryPage } from "../test/story-page.js";

import { DetailSheet } from "./detail-sheet.js";

/** The monitors the list behind the sheet shows. */
const MONITORS = [
	{ id: 1, host: "app.example.com", status: "Up" },
	{ id: 2, host: "auth.example.com", status: "Up" },
	{ id: 3, host: "api.example.com", status: "Up" },
	{ id: 4, host: "cdn.example.com", status: "Degraded" },
	{ id: 5, host: "status.example.com", status: "Up" },
];

export default {
	monitorBesideList: () => (
		<StoryPage>
			<div mix={[minBs("100vh")]}>
				<ul mix={[m(0), p(3), listStyle("none"), vstack({ gap: 1 }), is("50%")]}>
					{MONITORS.map((monitor) => (
						<li key={monitor.id}>
							<a
								href={`#monitor-${monitor.id}`}
								aria-current={monitor.id === 3 ? "page" : undefined}
								mix={[
									hstack({ gap: 2, align: "center", justify: "between" }),
									pi(3),
									pb(2),
									rounded("md"),
									text("sm"),
									fg(),
									monitor.id === 3 ? bg("neutral.bg-tint-pressed") : null,
								]}
							>
								<span mix={[weight("medium")]}>{monitor.host}</span>
								<Badge color={monitor.status === "Up" ? "success" : "warning"} variant="secondary">
									{monitor.status}
								</Badge>
							</a>
						</li>
					))}
				</ul>
				<DetailSheet id="monitor">
					<DetailSheet.Header>
						<DetailSheet.Title>api.example.com</DetailSheet.Title>
						<DetailSheet.Description>HTTPS · every 30 seconds</DetailSheet.Description>
						<DetailSheet.Actions>
							<DetailSheet.Controls
								closeHref="#monitor-3"
								permalink="#monitor-3"
								position={{
									index: 3,
									total: 84,
									previousHref: "#monitor-2",
									nextHref: "#monitor-4",
								}}
								labels={{
									close: "Close",
									copyLink: "Copy link",
									linkCopied: "Link copied",
									previous: "Previous monitor",
									next: "Next monitor",
									position: "Monitor",
								}}
								keys="sheet"
							/>
						</DetailSheet.Actions>
					</DetailSheet.Header>
					<DetailSheet.Body>
						<PropertyList>
							<PropertyList.Item>
								<PropertyList.Label>Status</PropertyList.Label>
								<PropertyList.Value>
									<Badge color="success">Up for 12 days</Badge>
								</PropertyList.Value>
							</PropertyList.Item>
							<PropertyList.Item>
								<PropertyList.Label>Regions</PropertyList.Label>
								<PropertyList.Value>Frankfurt, São Paulo, Singapore</PropertyList.Value>
							</PropertyList.Item>
							<PropertyList.Item>
								<PropertyList.Label>Response</PropertyList.Label>
								<PropertyList.Value>212 ms median</PropertyList.Value>
							</PropertyList.Item>
							<PropertyList.Item>
								<PropertyList.Label>Escalation</PropertyList.Label>
								<PropertyList.Value>
									<PropertyList.Empty>No policy</PropertyList.Empty>
								</PropertyList.Value>
							</PropertyList.Item>
						</PropertyList>
						<Timeline aria-label="Recent activity">
							<Timeline.Event tone="danger">
								<Timeline.Icon>
									<CircleDotIcon />
								</Timeline.Icon>
								<Timeline.Line>
									<Timeline.Actor>Uptime</Timeline.Actor>
									<Timeline.Description>opened an incident from 3 regions</Timeline.Description>
									<Timeline.Time>2d ago</Timeline.Time>
								</Timeline.Line>
							</Timeline.Event>
							<Timeline.Event tone="brand">
								<Timeline.Icon>
									<RocketIcon />
								</Timeline.Icon>
								<Timeline.Line>
									<Timeline.Actor>deploy-bot</Timeline.Actor>
									<Timeline.Description>deployed v4.2.0</Timeline.Description>
									<Timeline.Time>2d ago</Timeline.Time>
								</Timeline.Line>
							</Timeline.Event>
							<Timeline.Event tone="success">
								<Timeline.Icon>
									<CircleCheckIcon />
								</Timeline.Icon>
								<Timeline.Line>
									<Timeline.Actor>Uptime</Timeline.Actor>
									<Timeline.Description>
										resolved the incident after 12 minutes
									</Timeline.Description>
									<Timeline.Time>2d ago</Timeline.Time>
								</Timeline.Line>
							</Timeline.Event>
						</Timeline>
					</DetailSheet.Body>
					<DetailSheet.Footer>
						<Button variant="outline">Pause monitor</Button>
					</DetailSheet.Footer>
				</DetailSheet>
			</div>
		</StoryPage>
	),
} satisfies Stories;
