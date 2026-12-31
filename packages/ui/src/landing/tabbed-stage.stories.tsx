/**
 * Tabs over a product view, which switch without script: a row of pills over a wide stage, and a
 * rail of described steps beside it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";
import { ActivityIcon, BellRingIcon } from "@sdxc/icons";
import { fg } from "@sdxc/u/color";
import { hstack, vstack } from "@sdxc/u/layout";
import { p } from "@sdxc/u/size";
import { font, text, weight } from "@sdxc/u/typography";

import { Badge } from "../components/badge.js";

import { CodeStage } from "./code-stage.js";
import { ProductFrame } from "./product-frame.js";
import { TabbedStage } from "./tabbed-stage.js";

/** The monitors the window lists, with the state their probes report. */
const MONITORS = [
	{ host: "api.beacon.dev", detail: "6 regions · 142 ms p95", status: "Operational" },
	{ host: "checkout.beacon.dev", detail: "eu-west · 1.8 s p95", status: "Degraded" },
	{ host: "status.beacon.dev", detail: "6 regions · 88 ms p95", status: "Operational" },
] as const;

/** What the probes wrote while they confirmed a failure. */
const PROBES_LOG = `14:02:11 eu-west   checkout.beacon.dev  503  1.8 s
14:02:14 us-east   checkout.beacon.dev  503  2.1 s
14:02:14 confirmed by 2 of 6 regions`;

/** What paging someone wrote. */
const ALERTS_LOG = `14:02:15 paged Ana Ruiz (primary, payments)
14:04:40 acknowledged by Ana Ruiz
14:07:02 escalation cancelled`;

/** Each monitor in a window, with its probe summary and state. */
function MonitorList() {
	return () => (
		<ProductFrame>
			<ProductFrame.Chrome>
				<ProductFrame.Lights />
				<ProductFrame.Title>Monitors</ProductFrame.Title>
				<ProductFrame.Url>app.beacon.dev</ProductFrame.Url>
			</ProductFrame.Chrome>
			<ProductFrame.Body>
				<ul mix={css({ listStyle: "none", margin: 0, padding: 0 })}>
					{MONITORS.map((monitor) => (
						<li
							key={monitor.host}
							mix={[
								hstack({ gap: 3, align: "center", justify: "between" }),
								p(3.5, 5),
								css({ "& + &": { borderBlockStart: "1px solid var(--ui-landing-hairline)" } }),
							]}
						>
							<span mix={vstack({ gap: 0.5, align: "start" })}>
								<span mix={[text("sm"), weight("semibold"), fg("neutral.emphasis")]}>
									{monitor.host}
								</span>
								<span mix={[font("mono"), text("xs"), fg("neutral.muted")]}>{monitor.detail}</span>
							</span>
							<Badge
								color={monitor.status === "Operational" ? "success" : "warning"}
								variant="secondary"
							>
								{monitor.status}
							</Badge>
						</li>
					))}
				</ul>
			</ProductFrame.Body>
		</ProductFrame>
	);
}

/** A log file on the dark terminal. */
function Log(handle: Handle<{ file: string; children: string }>) {
	return () => (
		<CodeStage variant="terminal">
			<CodeStage.Header>
				<CodeStage.Title>{handle.props.file}</CodeStage.Title>
			</CodeStage.Header>
			<CodeStage.Body>{handle.props.children}</CodeStage.Body>
		</CodeStage>
	);
}

export default {
	pills: () => (
		<TabbedStage name="views" aria-label="Product views">
			<TabbedStage.Item value="monitors" defaultChecked>
				<TabbedStage.Tab>
					<TabbedStage.Label>
						<ActivityIcon />
						Monitors
					</TabbedStage.Label>
				</TabbedStage.Tab>
				<TabbedStage.Panel>
					<MonitorList />
				</TabbedStage.Panel>
			</TabbedStage.Item>
			<TabbedStage.Item value="alerts">
				<TabbedStage.Tab>
					<TabbedStage.Label>
						<BellRingIcon />
						Alerts
					</TabbedStage.Label>
				</TabbedStage.Tab>
				<TabbedStage.Panel>
					<Log file="alerts.log">{ALERTS_LOG}</Log>
				</TabbedStage.Panel>
			</TabbedStage.Item>
		</TabbedStage>
	),
	rail: () => (
		<TabbedStage name="steps" orientation="vertical" aria-label="From probe to page">
			<TabbedStage.Item value="watch" defaultChecked>
				<TabbedStage.Tab>
					<TabbedStage.Label>Watch every endpoint</TabbedStage.Label>
					<TabbedStage.Description>
						Probes in six regions check each URL every thirty seconds.
					</TabbedStage.Description>
				</TabbedStage.Tab>
				<TabbedStage.Panel>
					<MonitorList />
				</TabbedStage.Panel>
			</TabbedStage.Item>
			<TabbedStage.Item value="confirm">
				<TabbedStage.Tab>
					<TabbedStage.Label>Confirm before paging</TabbedStage.Label>
					<TabbedStage.Description>
						A failure pages someone only when <strong>two regions agree</strong>.
					</TabbedStage.Description>
				</TabbedStage.Tab>
				<TabbedStage.Panel>
					<Log file="probes.log">{PROBES_LOG}</Log>
				</TabbedStage.Panel>
			</TabbedStage.Item>
			<TabbedStage.Item value="page">
				<TabbedStage.Tab>
					<TabbedStage.Label>Page the right person</TabbedStage.Label>
					<TabbedStage.Description>
						Alerts follow the rotation, and escalate after five quiet minutes.
					</TabbedStage.Description>
				</TabbedStage.Tab>
				<TabbedStage.Panel>
					<Log file="alerts.log">{ALERTS_LOG}</Log>
				</TabbedStage.Panel>
			</TabbedStage.Item>
		</TabbedStage>
	),
} satisfies Stories;
