/**
 * One band of a landing: with a header and its actions, in every fill, as panels set in from the page
 * edges, and between framed rails.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { Button } from "../components/button.js";
import { CtaGroup } from "../components/cta-group.js";
import { HeadingScope } from "../components/heading-scope.js";
import { LinkButton } from "../components/link-button.js";
import { landingCtaChrome } from "../styles/landing.js";
import { StoryPage } from "../test/story-page.js";

import { LandingHeader } from "./landing-header.js";
import { LandingSection } from "./landing-section.js";

/** Every fill a band takes, with what it is for. */
const TONES = [
	["plain", "Plain", "The page itself, for most bands."],
	["tinted", "Tinted", "A quiet step away from its neighbors."],
	["grid", "Grid", "A faded grid behind a hero."],
	["inverse", "Inverse", "A solid block that closes a page."],
	["brand", "Brand", "The one band that must be seen."],
	["gradient", "Gradient", "Colors the page brings."],
] as const;

export default {
	withActions: () => (
		<StoryPage>
			<HeadingScope>
				<LandingSection>
					<LandingHeader>
						<LandingHeader.Eyebrow>Status pages</LandingHeader.Eyebrow>
						<LandingHeader.Title>Tell customers before they ask</LandingHeader.Title>
						<LandingHeader.Description>
							Publish incidents and maintenance from{" "}
							<strong>the dashboard your team already watches</strong>.
						</LandingHeader.Description>
					</LandingHeader>
					<CtaGroup>
						<Button color="brand" mix={landingCtaChrome()}>
							Create a status page
						</Button>
						<LinkButton href="/status" variant="surface" mix={landingCtaChrome()}>
							See an example
						</LinkButton>
					</CtaGroup>
				</LandingSection>
			</HeadingScope>
		</StoryPage>
	),
	tones: () => (
		<StoryPage>
			<HeadingScope>
				<div
					mix={css({
						"--ui-landing-band-gradient":
							"linear-gradient(120deg, light-dark(#dbeafe, #1e3a5f), light-dark(#fde7d7, #4a2a1c))",
					})}
				>
					{TONES.map(([tone, title, body]) => (
						<LandingSection key={tone} tone={tone} spacing="compact">
							<LandingHeader>
								<LandingHeader.Title>{title}</LandingHeader.Title>
								<LandingHeader.Description>{body}</LandingHeader.Description>
							</LandingHeader>
						</LandingSection>
					))}
				</div>
			</HeadingScope>
		</StoryPage>
	),
	insetPanels: () => (
		<StoryPage>
			<HeadingScope>
				<LandingSection tone="tinted" spacing="compact" inset>
					<LandingHeader>
						<LandingHeader.Eyebrow>Integrations</LandingHeader.Eyebrow>
						<LandingHeader.Title>Alerts where your team already talks</LandingHeader.Title>
						<LandingHeader.Description>
							Slack, PagerDuty, Opsgenie and plain webhooks, wired in a minute each.
						</LandingHeader.Description>
					</LandingHeader>
				</LandingSection>
				<LandingSection tone="brand" spacing="cta" align="center" inset>
					<LandingHeader layout="center">
						<LandingHeader.Title>Five monitors free, forever</LandingHeader.Title>
						<LandingHeader.Description>
							Six regions, thirty-second checks and a public status page, before you pay anything.
						</LandingHeader.Description>
					</LandingHeader>
					<CtaGroup>
						<Button color="neutral" mix={landingCtaChrome()}>
							Start monitoring
						</Button>
						<LinkButton href="/pricing" variant="surface" mix={landingCtaChrome()}>
							Compare plans
						</LinkButton>
					</CtaGroup>
				</LandingSection>
			</HeadingScope>
		</StoryPage>
	),
	framed: () => (
		<StoryPage>
			<HeadingScope>
				<LandingSection variant="frame">
					<LandingHeader>
						<LandingHeader.Eyebrow>Status pages</LandingHeader.Eyebrow>
						<LandingHeader.Title>Tell customers before they ask</LandingHeader.Title>
						<LandingHeader.Description>
							Publish incidents and maintenance from{" "}
							<strong>the dashboard your team already watches</strong>.
						</LandingHeader.Description>
					</LandingHeader>
				</LandingSection>
				<LandingSection variant="frame" ruled spacing="compact">
					<LandingHeader>
						<LandingHeader.Eyebrow>Integrations</LandingHeader.Eyebrow>
						<LandingHeader.Title>Alerts where your team already talks</LandingHeader.Title>
						<LandingHeader.Description>
							Slack, PagerDuty, Opsgenie and plain webhooks, wired in a minute each.
						</LandingHeader.Description>
					</LandingHeader>
				</LandingSection>
			</HeadingScope>
		</StoryPage>
	),
} satisfies Stories;
