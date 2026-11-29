/**
 * Live preview for `FeatureBand`: a stage band that walks a rail of steps beside rendered
 * product UI, then a timeline band that tells one incident from the first failed probe to
 * the all-clear. A band is a page-width surface, so each meets the preview's edges.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { m, p } from "@sdxc/u/size";
import { when } from "@sdxc/u/state";
import { font, text, weight } from "@sdxc/u/typography";
import { Badge, HeadingScope } from "@sdxc/ui";
import { FeatureBand, LandingHeader, ProductFrame, StepList, TabbedStage } from "@sdxc/ui/landing";

/** One row a framed panel lists: a name, a mono detail line and a status badge. */
interface Row {
	name: string;
	detail: string;
	status: string;
	color: Badge.Color;
}

/** Monitors the first stage panel lists. */
const MONITORS: Row[] = [
	{
		name: "api.beacon.dev",
		detail: "6 regions · 142 ms p95",
		status: "Operational",
		color: "success",
	},
	{
		name: "checkout.beacon.dev",
		detail: "eu-west · 1.8 s p95",
		status: "Degraded",
		color: "warning",
	},
	{
		name: "status.beacon.dev",
		detail: "6 regions · 88 ms p95",
		status: "Operational",
		color: "success",
	},
];

/** Regions the second stage panel lists while a failure is being confirmed. */
const PROBES: Row[] = [
	{ name: "eu-west", detail: "503 · 1.8 s · 14:02:11", status: "Failing", color: "danger" },
	{ name: "us-east", detail: "503 · 2.1 s · 14:02:14", status: "Failing", color: "danger" },
	{ name: "ap-south", detail: "200 · 212 ms · 14:02:13", status: "Passing", color: "success" },
];

/** On-call steps the third stage panel lists for the page that went out. */
const ESCALATION: Row[] = [
	{ name: "Ana Ruiz", detail: "Primary · paged 14:02", status: "Acknowledged", color: "success" },
	{
		name: "Kenji Mori",
		detail: "Secondary · after 5 min",
		status: "Standing by",
		color: "neutral",
	},
	{
		name: "#payments-oncall",
		detail: "Slack · posted 14:02",
		status: "Notified",
		color: "neutral",
	},
];

/** The source the page shows, matching the markup below. */
const CODE = `<FeatureBand
	layout="stage"
	id="how-it-works"
	stageLabel="From a failed probe to the right phone"
>
	<LandingHeader>
		<LandingHeader.Eyebrow>How it works</LandingHeader.Eyebrow>
		<LandingHeader.Title>From a failed probe to the right phone</LandingHeader.Title>
		<LandingHeader.Description>
			Every alert is <strong>confirmed from two regions</strong> before it pages anyone.
		</LandingHeader.Description>
	</LandingHeader>
	<FeatureBand.Body>
	<TabbedStage.Item value="watch" defaultChecked>
		<TabbedStage.Tab>
			<TabbedStage.Label>Watch every endpoint</TabbedStage.Label>
			<TabbedStage.Description>
				Probes in six regions check each URL every thirty seconds.
			</TabbedStage.Description>
		</TabbedStage.Tab>
		<TabbedStage.Panel>
			<Panel title="Monitors" rows={MONITORS} />
		</TabbedStage.Panel>
	</TabbedStage.Item>
	<TabbedStage.Item value="confirm">…</TabbedStage.Item>
	<TabbedStage.Item value="page">…</TabbedStage.Item>
	</FeatureBand.Body>
</FeatureBand>

<FeatureBand layout="timeline" tone="tinted">
	<LandingHeader>
		<LandingHeader.Eyebrow>Incident timeline</LandingHeader.Eyebrow>
		<LandingHeader.Title>One incident, start to finish</LandingHeader.Title>
		<LandingHeader.Description>
			Seventeen minutes from the first 503 to the all-clear on the status page.
		</LandingHeader.Description>
	</LandingHeader>
	<FeatureBand.Body>
	<StepList.Item>
		<StepList.Meta>14:02 UTC</StepList.Meta>
		<StepList.Title>Checkout starts failing</StepList.Title>
		<StepList.Body>…</StepList.Body>
		<StepList.Media>
			<Panel title="checkout.beacon.dev" rows={PROBES} />
		</StepList.Media>
	</StepList.Item>
	…
	</FeatureBand.Body>
</FeatureBand>`;

/**
 * Props accepted by {@link Panel}.
 */
interface PanelProps {
	/** Window title in the frame's chrome bar. */
	title: string;
	/** Rows listed inside the frame. */
	rows: Row[];
}

/**
 * Framed product panel the stage reveals: a list of rows, each with a status badge.
 *
 * @param handle Runtime handle carrying the panel's title and rows.
 * @returns The render function producing the framed list.
 */
function Panel(handle: Handle<PanelProps>) {
	return () => (
		<ProductFrame>
			<ProductFrame.Chrome>
				<ProductFrame.Lights />
				<ProductFrame.Title>{handle.props.title}</ProductFrame.Title>
				<ProductFrame.Url>app.beacon.dev</ProductFrame.Url>
			</ProductFrame.Chrome>
			<ProductFrame.Body>
				<ul mix={[raw({ listStyle: "none" }), m(0), p(0)]}>
					{handle.props.rows.map((row) => (
						<li
							key={row.name}
							mix={[
								hstack({ gap: 3, align: "center", justify: "between" }),
								p(3.5, 5),
								when("& + &", raw({ borderBlockStart: "1px solid var(--ui-landing-hairline)" })),
							]}
						>
							<span mix={[vstack({ gap: 0.5, align: "start" })]}>
								<span mix={[text("sm"), weight("semibold"), fg("neutral.emphasis")]}>
									{row.name}
								</span>
								<span mix={[font("mono"), text("xs"), fg("neutral.muted")]}>{row.detail}</span>
							</span>
							<Badge color={row.color} variant="secondary">
								{row.status}
							</Badge>
						</li>
					))}
				</ul>
			</ProductFrame.Body>
		</ProductFrame>
	);
}

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	viewports: true,
	render: () => (
		<HeadingScope>
			<FeatureBand
				layout="stage"
				id="how-it-works"
				stageLabel="From a failed probe to the right phone"
			>
				<LandingHeader>
					<LandingHeader.Eyebrow>How it works</LandingHeader.Eyebrow>
					<LandingHeader.Title>From a failed probe to the right phone</LandingHeader.Title>
					<LandingHeader.Description>
						Every alert is <strong>confirmed from two regions</strong> before it pages anyone.
					</LandingHeader.Description>
				</LandingHeader>
				<FeatureBand.Body>
					<TabbedStage.Item value="watch" defaultChecked>
						<TabbedStage.Tab>
							<TabbedStage.Label>Watch every endpoint</TabbedStage.Label>
							<TabbedStage.Description>
								Probes in six regions check each URL every thirty seconds.
							</TabbedStage.Description>
						</TabbedStage.Tab>
						<TabbedStage.Panel>
							<Panel title="Monitors" rows={MONITORS} />
						</TabbedStage.Panel>
					</TabbedStage.Item>
					<TabbedStage.Item value="confirm">
						<TabbedStage.Tab>
							<TabbedStage.Label>Confirm before paging</TabbedStage.Label>
							<TabbedStage.Description>
								A failure pages someone only when <strong>two regions agree</strong>, so one flaky
								network stays quiet.
							</TabbedStage.Description>
						</TabbedStage.Tab>
						<TabbedStage.Panel>
							<Panel title="checkout.beacon.dev" rows={PROBES} />
						</TabbedStage.Panel>
					</TabbedStage.Item>
					<TabbedStage.Item value="page">
						<TabbedStage.Tab>
							<TabbedStage.Label>Page the right person</TabbedStage.Label>
							<TabbedStage.Description>
								Alerts follow the on-call rotation and escalate after five quiet minutes.
							</TabbedStage.Description>
						</TabbedStage.Tab>
						<TabbedStage.Panel>
							<Panel title="Incident #2114" rows={ESCALATION} />
						</TabbedStage.Panel>
					</TabbedStage.Item>
				</FeatureBand.Body>
			</FeatureBand>

			<FeatureBand layout="timeline" tone="tinted">
				<LandingHeader>
					<LandingHeader.Eyebrow>Incident timeline</LandingHeader.Eyebrow>
					<LandingHeader.Title>One incident, start to finish</LandingHeader.Title>
					<LandingHeader.Description>
						Seventeen minutes from the first 503 to the all-clear on the status page.
					</LandingHeader.Description>
				</LandingHeader>
				<FeatureBand.Body>
					<StepList.Item>
						<StepList.Meta>14:02 UTC</StepList.Meta>
						<StepList.Title>Checkout starts failing</StepList.Title>
						<StepList.Body>
							Probes in eu-west and us-east both see <strong>503s from checkout</strong>, so the
							failure is confirmed three seconds after the first one.
						</StepList.Body>
						<StepList.Media>
							<Panel title="checkout.beacon.dev" rows={PROBES} />
						</StepList.Media>
					</StepList.Item>
					<StepList.Item>
						<StepList.Meta>14:04 UTC</StepList.Meta>
						<StepList.Title>Ana acknowledges</StepList.Title>
						<StepList.Body>
							The page carries the failing regions, the response body and the deploy that went out
							at 13:58, so Ana starts with <strong>the likely cause</strong>.
						</StepList.Body>
						<StepList.Media>
							<Panel title="Incident #2114" rows={ESCALATION} />
						</StepList.Media>
					</StepList.Item>
					<StepList.Item>
						<StepList.Meta>14:11 UTC</StepList.Meta>
						<StepList.Title>Status page updated</StepList.Title>
						<StepList.Body>
							Customers on the status page see “Checkout is failing for some card payments” and can
							subscribe to updates.
						</StepList.Body>
					</StepList.Item>
					<StepList.Item>
						<StepList.Meta>14:19 UTC</StepList.Meta>
						<StepList.Title>Back to green</StepList.Title>
						<StepList.Body>
							The rollback lands, all six regions pass, and subscribers get the all-clear with the
							incident’s duration.
						</StepList.Body>
					</StepList.Item>
				</FeatureBand.Body>
			</FeatureBand>
		</HeadingScope>
	),
};
