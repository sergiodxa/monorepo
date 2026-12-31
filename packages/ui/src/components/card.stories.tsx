/**
 * A deployment summary with figures and actions beside a tinted incident, and the smallest card, with
 * only a header.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { GitBranchIcon, TriangleAlertIcon } from "@sdxc/icons";
import { fg } from "@sdxc/u/color";
import { flexWrap, hstack, vstack } from "@sdxc/u/layout";
import { is, m, maxIs } from "@sdxc/u/size";
import { text, weight } from "@sdxc/u/typography";

import { Badge } from "./badge.js";
import { Button } from "./button.js";
import { Card } from "./card.js";
import { Separator } from "./separator.js";

/** One figure of the deployment, under its name. */
function Metric(handle: Handle<{ name: string; value: string }>) {
	return () => (
		<div mix={vstack({ gap: 1, align: "start" })}>
			<dt mix={[text("xs"), fg("neutral.muted")]}>{handle.props.name}</dt>
			<dd mix={[text("lg"), weight("semibold"), m(0)]}>{handle.props.value}</dd>
		</div>
	);
}

export default {
	deploymentAndIncident: () => (
		<div mix={[hstack({ gap: 4, align: "stretch" }), flexWrap()]}>
			<Card mix={[is("22rem"), maxIs("100%")]}>
				<Card.Header>
					<Card.Title>acme-web</Card.Title>
					<Card.Description>Production · deployed 12 minutes ago</Card.Description>
				</Card.Header>
				<Card.Content mix={vstack({ gap: 3, align: "stretch" })}>
					<div mix={hstack({ gap: 2, align: "center" })}>
						<Badge color="success" variant="secondary">
							Healthy
						</Badge>
						<span mix={[hstack({ gap: 1, align: "center" }), text("sm"), fg("neutral")]}>
							<GitBranchIcon size={14} aria-hidden="true" />
							main@4f9c1ab
						</span>
					</div>
					<Separator />
					<dl mix={[hstack({ gap: 6, align: "start" }), m(0)]}>
						<Metric name="Requests" value="1.2M" />
						<Metric name="p95" value="84ms" />
						<Metric name="Errors" value="0.02%" />
					</dl>
				</Card.Content>
				<Card.Footer mix={hstack({ gap: 2, align: "center" })}>
					<Button size="sm">Open logs</Button>
					<Button size="sm" variant="outline" color="neutral">
						Roll back
					</Button>
				</Card.Footer>
			</Card>
			<Card color="danger" mix={[is("20rem"), maxIs("100%")]}>
				<Card.Header>
					<Card.Title mix={hstack({ gap: 2, align: "center" })}>
						<TriangleAlertIcon size={18} aria-hidden="true" />
						Checkout latency
					</Card.Title>
					<Card.Description>Incident INC-4821 · opened 06:14 UTC</Card.Description>
				</Card.Header>
				<Card.Content>
					p95 on /checkout has held above 2s for 18 minutes. The payments queue is draining at half
					its usual rate.
				</Card.Content>
				<Card.Footer>
					<Button size="sm" color="danger">
						Page on-call
					</Button>
				</Card.Footer>
			</Card>
		</div>
	),
	headerOnly: () => (
		<Card color="danger" mix={maxIs("26rem")}>
			<Card.Header>
				<Card.Title>Your last payment did not go through</Card.Title>
			</Card.Header>
		</Card>
	),
} satisfies Stories;
