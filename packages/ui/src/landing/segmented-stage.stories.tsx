/**
 * Three views of a product behind a pill control, which switches them without script: as the
 * media of a hero, and alone at the start edge.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";
import { bg, fg } from "@sdxc/u/color";
import { hstack, vstack } from "@sdxc/u/layout";
import { p } from "@sdxc/u/size";
import { font, text, weight } from "@sdxc/u/typography";

import { Badge } from "../components/badge.js";
import { Button } from "../components/button.js";
import { HeadingScope } from "../components/heading-scope.js";
import { LinkButton } from "../components/link-button.js";
import { landingCtaChrome } from "../styles/landing.js";
import { StoryPage } from "../test/story-page.js";

import { CodeStage } from "./code-stage.js";
import { LandingHeader } from "./landing-header.js";
import { LandingHero } from "./landing-hero.js";
import { ProductFrame } from "./product-frame.js";
import { SegmentedStage } from "./segmented-stage.js";

/** How many days of history each monitor's bar draws. */
const DAYS = 45;

/** The monitors the status page lists, with the days that had trouble. */
const MONITORS: readonly { name: string; uptime: string; degraded: number[]; down: number[] }[] = [
	{ name: "api.example.com", uptime: "99.98%", degraded: [12, 31], down: [] },
	{ name: "app.example.com", uptime: "100%", degraded: [], down: [] },
	{ name: "Webhooks", uptime: "99.71%", degraded: [40], down: [44] },
	{ name: "Billing", uptime: "99.99%", degraded: [7], down: [] },
];

/** The incident's updates, newest first. */
const UPDATES = [
	{ time: "14:31", state: "Resolved", body: "Latency back under 200ms in every region." },
	{ time: "14:12", state: "Monitoring", body: "Fix deployed to the eu-west pool." },
	{ time: "14:02", state: "Investigating", body: "p95 latency above 1.2s from eu-west." },
] as const;

/** The request the API view shows. */
const SNIPPET = `let response = await fetch("https://api.beacon.dev/v1/monitors", {
	method: "POST",
	headers: { authorization: \`Bearer \${token}\` },
	body: JSON.stringify({ url: "https://api.example.com/health", every: "30s" }),
});`;

/** The status token one day of a monitor's bar paints. */
function dayStatus(day: number, monitor: (typeof MONITORS)[number]): string {
	if (monitor.down.includes(day)) return "danger";
	return monitor.degraded.includes(day) ? "warning" : "success";
}

/** A status page in a window: an incident banner, then every monitor with a bar per day. */
function StatusPage() {
	return () => (
		<ProductFrame>
			<ProductFrame.Chrome>
				<ProductFrame.Lights />
				<ProductFrame.Title>Status</ProductFrame.Title>
				<ProductFrame.Url>status.example.com</ProductFrame.Url>
			</ProductFrame.Chrome>
			<ProductFrame.Body>
				<div mix={[vstack({ gap: 0, align: "stretch" }), text("sm")]}>
					<div
						mix={[
							hstack({ gap: 3, align: "center" }),
							p(3, 5),
							bg("warning.tint"),
							fg("warning.emphasis"),
						]}
					>
						<Badge color="warning">Monitoring</Badge>
						Elevated latency in eu-west
					</div>
					{MONITORS.map((monitor) => (
						<div
							key={monitor.name}
							mix={[
								vstack({ gap: 2, align: "stretch" }),
								p(4, 5),
								css({ borderBlockStart: "1px solid var(--ui-landing-hairline)" }),
							]}
						>
							<span mix={hstack({ gap: 3, align: "center", justify: "between" })}>
								<span mix={[weight("medium"), fg("neutral.emphasis")]}>{monitor.name}</span>
								<span mix={[font("mono"), text("xs"), fg("neutral")]}>{monitor.uptime}</span>
							</span>
							<span
								role="img"
								aria-label={`${monitor.uptime} uptime over ${DAYS} days`}
								mix={css({
									display: "grid",
									gridTemplateColumns: `repeat(${DAYS}, minmax(0, 1fr))`,
									gap: "2px",
									blockSize: "1.75rem",
								})}
							>
								{Array.from({ length: DAYS }, (_, day) => (
									<span
										key={day}
										mix={css({
											borderRadius: "2px",
											backgroundColor: `var(--ui-${dayStatus(day, monitor)}-bg-solid)`,
										})}
									/>
								))}
							</span>
						</div>
					))}
				</div>
			</ProductFrame.Body>
		</ProductFrame>
	);
}

/** One incident in a window, told as its updates. */
function Incident() {
	return () => (
		<ProductFrame>
			<ProductFrame.Chrome>
				<ProductFrame.Lights />
				<ProductFrame.Title>Incident</ProductFrame.Title>
				<ProductFrame.Url>app.beacon.dev</ProductFrame.Url>
			</ProductFrame.Chrome>
			<ProductFrame.Body>
				<div mix={[vstack({ gap: 4, align: "stretch" }), p(6), text("sm")]}>
					<span mix={hstack({ gap: 3, align: "center", justify: "between" })}>
						<span mix={[text("base"), weight("semibold"), fg("neutral.emphasis")]}>
							Elevated API latency in eu-west
						</span>
						<Badge color="success" variant="secondary">
							Resolved
						</Badge>
					</span>
					<ol
						mix={[
							vstack({ gap: 3, align: "stretch" }),
							css({ listStyle: "none", margin: 0, padding: 0 }),
						]}
					>
						{UPDATES.map((update) => (
							<li
								key={update.time}
								mix={css({
									display: "grid",
									gridTemplateColumns: "3.5rem minmax(0, 1fr)",
									gap: "0.75rem",
								})}
							>
								<span mix={[font("mono"), text("xs"), fg("neutral.muted")]}>{update.time}</span>
								<span mix={vstack({ gap: 0.5, align: "stretch" })}>
									<span mix={[weight("medium"), fg("neutral.emphasis")]}>{update.state}</span>
									<span mix={fg("neutral")}>{update.body}</span>
								</span>
							</li>
						))}
					</ol>
				</div>
			</ProductFrame.Body>
		</ProductFrame>
	);
}

export default {
	heroMedia: () => (
		<StoryPage>
			<HeadingScope>
				<LandingHero>
					<LandingHero.Header>
						<LandingHeader.Title>Know it is down before your users do</LandingHeader.Title>
						<LandingHeader.Description>
							Checks from six regions, alerts that only fire when <strong>two regions agree</strong>
							, and a status page your customers trust.
						</LandingHeader.Description>
						<LandingHeader.Actions>
							<Button color="brand" mix={landingCtaChrome()}>
								Start free
							</Button>
							<LinkButton href="/pricing" variant="surface" mix={landingCtaChrome()}>
								See pricing
							</LinkButton>
						</LandingHeader.Actions>
					</LandingHero.Header>
					<LandingHero.Media>
						<SegmentedStage name="hero-views" aria-label="Product views">
							<SegmentedStage.Item value="status" defaultChecked>
								<SegmentedStage.Label>Status page</SegmentedStage.Label>
								<SegmentedStage.Panel>
									<StatusPage />
								</SegmentedStage.Panel>
							</SegmentedStage.Item>
							<SegmentedStage.Item value="incident">
								<SegmentedStage.Label>Incidents</SegmentedStage.Label>
								<SegmentedStage.Panel>
									<Incident />
								</SegmentedStage.Panel>
							</SegmentedStage.Item>
							<SegmentedStage.Item value="api">
								<SegmentedStage.Label>API</SegmentedStage.Label>
								<SegmentedStage.Panel>
									<CodeStage variant="slab" language="ts">
										<CodeStage.Header>
											<CodeStage.Title>create-monitor.ts</CodeStage.Title>
										</CodeStage.Header>
										<CodeStage.Body>{SNIPPET}</CodeStage.Body>
									</CodeStage>
								</SegmentedStage.Panel>
							</SegmentedStage.Item>
						</SegmentedStage>
					</LandingHero.Media>
				</LandingHero>
			</HeadingScope>
		</StoryPage>
	),
	startAligned: () => (
		<SegmentedStage name="views" align="start" aria-label="Product views">
			<SegmentedStage.Item value="incident" defaultChecked>
				<SegmentedStage.Label>Incidents</SegmentedStage.Label>
				<SegmentedStage.Panel>
					<Incident />
				</SegmentedStage.Panel>
			</SegmentedStage.Item>
			<SegmentedStage.Item value="status">
				<SegmentedStage.Label>Status page</SegmentedStage.Label>
				<SegmentedStage.Panel>
					<StatusPage />
				</SegmentedStage.Panel>
			</SegmentedStage.Item>
		</SegmentedStage>
	),
} satisfies Stories;
