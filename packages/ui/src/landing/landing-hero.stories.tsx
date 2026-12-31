/**
 * The first screen of a landing: over a staged product at the start or centered, beside it
 * with rings turning behind, centered and rising part by part with a release pin, and over a
 * faded picture.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { fg, bg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { is, p } from "@sdxc/u/size";
import { font, text, truncate, weight } from "@sdxc/u/typography";

import { Badge } from "../components/badge.js";
import { Button } from "../components/button.js";
import { LinkButton } from "../components/link-button.js";
import { landingCtaChrome, landingSlowSpin } from "../styles/landing.js";
import { StoryPage, storyPhoto } from "../test/story-page.js";
import { Wordmark, WORDMARKS } from "../test/wordmark.js";

import { LandingHeader } from "./landing-header.js";
import { LandingHero } from "./landing-hero.js";
import { LogoCloud } from "./logo-cloud.js";
import { ProductFrame } from "./product-frame.js";

/** How many days of history each uptime bar row draws. */
const DAYS = 45;

/** The monitors the board lists: name, uptime and the days that were not clean. */
const MONITORS = [
	{ name: "api.example.com", uptime: "99.98%", degraded: [12, 31], down: [] },
	{ name: "app.example.com", uptime: "100%", degraded: [], down: [] },
	{ name: "Webhooks", uptime: "99.71%", degraded: [40], down: [44] },
	{ name: "Billing", uptime: "99.99%", degraded: [7], down: [] },
] as const;

/** The tabs the board's header shows, the first one current. */
const TABS = ["Monitors", "Incidents", "Maintenance"] as const;

/** The color a day's bar takes from how that day went. */
function dayColor(day: number, monitor: (typeof MONITORS)[number]): string {
	if ((monitor.down as readonly number[]).includes(day)) return "var(--ui-danger-bg-solid)";
	if ((monitor.degraded as readonly number[]).includes(day)) return "var(--ui-warning-bg-solid)";
	return "var(--ui-success-bg-solid)";
}

/** A status page as a customer sees it, sized by the frame around it. */
function StatusBoard() {
	return () => (
		<div mix={[vstack({ gap: 0, align: "stretch" }), text("sm")]}>
			<div
				mix={[
					hstack({ gap: 3, align: "center" }),
					p(3, 5),
					bg("warning.tint"),
					fg("warning.emphasis"),
					raw({ borderBlockEnd: "1px solid var(--ui-landing-hairline)" }),
				]}
			>
				<Badge color="warning">Monitoring</Badge>
				<span mix={truncate()}>Elevated latency in eu-west · fix deployed 14:12 UTC</span>
			</div>
			<div
				mix={[
					hstack({ gap: 5, align: "center" }),
					p(0, 5),
					raw({ borderBlockEnd: "1px solid var(--ui-landing-hairline)" }),
				]}
			>
				{TABS.map((tab, index) => (
					<span
						key={tab}
						mix={[
							p(3, 0),
							weight("medium"),
							index === 0 ? fg("neutral.emphasis") : fg("neutral"),
							raw({
								boxShadow: index === 0 ? "inset 0 -2px 0 var(--ui-neutral-fg-emphasis)" : "none",
							}),
						]}
					>
						{tab}
					</span>
				))}
			</div>
			{MONITORS.map((monitor) => (
				<div
					key={monitor.name}
					mix={[
						vstack({ gap: 2, align: "stretch" }),
						p(4, 5),
						raw({ borderBlockEnd: "1px solid var(--ui-landing-hairline)" }),
					]}
				>
					<span mix={hstack({ gap: 3, align: "center", justify: "between" })}>
						<span mix={[weight("medium"), fg("neutral.emphasis"), truncate()]}>{monitor.name}</span>
						<span mix={[font("mono"), text("xs"), fg("neutral")]}>{monitor.uptime}</span>
					</span>
					<span
						aria-label={`${monitor.uptime} uptime over ${DAYS} days`}
						role="img"
						mix={[
							raw({
								display: "grid",
								gridTemplateColumns: `repeat(${DAYS}, minmax(0, 1fr))`,
								gap: "2px",
								blockSize: "1.75rem",
							}),
						]}
					>
						{Array.from({ length: DAYS }, (_, day) => (
							<span
								key={day}
								mix={raw({ borderRadius: "2px", backgroundColor: dayColor(day, monitor) })}
							/>
						))}
					</span>
				</div>
			))}
			<span mix={[p(3, 5), text("xs"), fg("neutral.muted")]}>
				Checked from 6 regions every 30 seconds
			</span>
		</div>
	);
}

/** The status board in a browser window, the product every hero stages. */
function Product() {
	return () => (
		<ProductFrame stage="panel">
			<ProductFrame.Chrome>
				<ProductFrame.Lights />
				<ProductFrame.Title>Status</ProductFrame.Title>
				<ProductFrame.Url>status.example.com</ProductFrame.Url>
			</ProductFrame.Chrome>
			<ProductFrame.Body>
				<StatusBoard />
			</ProductFrame.Body>
		</ProductFrame>
	);
}
/** Radii of the rings the product-led hero turns behind its media, in a 100-unit box. */
const RINGS = [20, 30, 40, 49] as const;

/** Hairline rings that turn slowly behind the product. */
function Rings() {
	return () => (
		<svg
			viewBox="0 0 100 100"
			fill="none"
			stroke="currentColor"
			stroke-width="0.15"
			mix={[is("full"), fg("neutral.muted"), landingSlowSpin()]}
		>
			{RINGS.map((radius) => (
				<circle key={radius} cx="50" cy="50" r={radius} stroke-dasharray="0.6 1.2" />
			))}
		</svg>
	);
}

export default {
	stacked: () => (
		<StoryPage>
			<LandingHero>
				<LandingHero.Header>
					<LandingHeader.Eyebrow href="/changelog/status-pages">
						Status pages are here
					</LandingHeader.Eyebrow>
					<LandingHeader.Title>Know it is down before your users do</LandingHeader.Title>
					<LandingHeader.Description>
						Checks from six regions, alerts that only fire when <strong>two regions agree</strong>,
						and a status page your customers trust.
					</LandingHeader.Description>
					<LandingHeader.Actions>
						<Button color="brand" mix={landingCtaChrome()}>
							Start free
						</Button>
						<LinkButton href="/pricing" variant="surface" mix={landingCtaChrome()}>
							See pricing
						</LinkButton>
					</LandingHeader.Actions>
					<LandingHeader.Note>Five monitors free, no card required.</LandingHeader.Note>
					<LandingHeader.Proof>
						<LogoCloud muted>
							<LogoCloud.Marks>
								{WORDMARKS.slice(0, 4).map((mark) => (
									<Wordmark key={mark.name} {...mark} />
								))}
							</LogoCloud.Marks>
						</LogoCloud>
					</LandingHeader.Proof>
				</LandingHero.Header>
				<LandingHero.Media>
					<Product />
				</LandingHero.Media>
			</LandingHero>
		</StoryPage>
	),
	centered: () => (
		<StoryPage>
			<LandingHero>
				<LandingHero.Header layout="center">
					<LandingHeader.Title>Know it is down before your users do</LandingHeader.Title>
					<LandingHeader.Description>
						Checks from six regions, and a status page your customers trust.
					</LandingHeader.Description>
					<LandingHeader.Actions>
						<Button color="brand" mix={landingCtaChrome()}>
							Start free
						</Button>
					</LandingHeader.Actions>
					<LandingHeader.Proof>
						<LogoCloud muted>
							<LogoCloud.Label>Trusted by on-call teams at</LogoCloud.Label>
							<LogoCloud.Marks>
								{WORDMARKS.slice(0, 4).map((mark) => (
									<Wordmark key={mark.name} {...mark} />
								))}
							</LogoCloud.Marks>
						</LogoCloud>
					</LandingHeader.Proof>
				</LandingHero.Header>
				<LandingHero.Media>
					<Product />
				</LandingHero.Media>
			</LandingHero>
		</StoryPage>
	),
	split: () => (
		<StoryPage>
			<LandingHero layout="split" tone="plain">
				<LandingHero.Header>
					<LandingHeader.Eyebrow variant="pill">New</LandingHeader.Eyebrow>
					<LandingHeader.Title>Every outage, explained in one page</LandingHeader.Title>
					<LandingHeader.Description>
						Incidents post themselves from the monitors that caught them, so customers read{" "}
						<strong>what broke and when it is fixed</strong> without opening a ticket.
					</LandingHeader.Description>
					<LandingHeader.Actions>
						<Button color="brand" mix={landingCtaChrome()}>
							Publish a status page
						</Button>
						<LinkButton href="/status" variant="surface" mix={landingCtaChrome()}>
							See a live one
						</LinkButton>
					</LandingHeader.Actions>
				</LandingHero.Header>
				<LandingHero.Media>
					<LandingHero.Backdrop>
						<Rings />
					</LandingHero.Backdrop>
					<Product />
				</LandingHero.Media>
			</LandingHero>
		</StoryPage>
	),
	entranceWithRelease: () => (
		<StoryPage>
			<LandingHero entrance>
				<LandingHero.Header layout="center">
					<LandingHeader.Title>Build the whole app in one framework</LandingHeader.Title>
					<LandingHeader.Description>
						Routing, data, sessions and jobs, with nothing to wire together.
					</LandingHeader.Description>
					<LandingHeader.Actions>
						<Button color="brand" mix={landingCtaChrome()}>
							Get started
						</Button>
						<LinkButton href="#docs" variant="surface" mix={landingCtaChrome()}>
							Read the docs
						</LinkButton>
					</LandingHeader.Actions>
					<LandingHeader.Release>
						<a href="#changelog">v8.1 — released Oct 28, 2026 →</a>
					</LandingHeader.Release>
				</LandingHero.Header>
			</LandingHero>
		</StoryPage>
	),
	backgroundPicture: () => (
		<StoryPage>
			<LandingHero tone="plain">
				<LandingHero.Media variant="background">
					<img src={storyPhoto(210, 1600, 900)} alt="" />
				</LandingHero.Media>
				<LandingHero.Header layout="center">
					<LandingHeader.Title>Watch every region at once</LandingHeader.Title>
					<LandingHeader.Description>
						Six probe regions, one page that says what is up.
					</LandingHeader.Description>
					<LandingHeader.Actions>
						<Button color="brand" mix={landingCtaChrome()}>
							Start free
						</Button>
					</LandingHeader.Actions>
				</LandingHero.Header>
			</LandingHero>
		</StoryPage>
	),
} satisfies Stories;
