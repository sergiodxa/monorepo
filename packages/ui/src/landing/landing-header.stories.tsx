/**
 * The words that open a band: under each eyebrow, centered at display size with actions, beside its
 * lead, as a two-tone statement, and in a row that ends in a link.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { ArrowRightIcon } from "@sdxc/icons";
import { vstack } from "@sdxc/u/layout";
import { maxIs, m } from "@sdxc/u/size";

import { Button } from "../components/button.js";
import { HeadingScope } from "../components/heading-scope.js";
import { LinkButton } from "../components/link-button.js";
import { landingCtaChrome } from "../styles/landing.js";
import { StoryPage } from "../test/story-page.js";

import { LandingHeader } from "./landing-header.js";
import { LandingSection } from "./landing-section.js";

export default {
	eyebrows: () => (
		<div mix={[maxIs("44rem"), vstack({ gap: 12, align: "stretch" })]}>
			<HeadingScope>
				<LandingHeader mix={m(0)}>
					<LandingHeader.Eyebrow>Monitoring</LandingHeader.Eyebrow>
					<LandingHeader.Title>Know it is down before your users do</LandingHeader.Title>
					<LandingHeader.Description>
						Checks run every thirty seconds from six regions, and an alert only fires when{" "}
						<strong>two of them agree</strong>.
					</LandingHeader.Description>
				</LandingHeader>
			</HeadingScope>
			<HeadingScope>
				<LandingHeader mix={m(0)}>
					<LandingHeader.Eyebrow variant="quiet" href="/changelog/custom-domains">
						Status pages now support custom domains
					</LandingHeader.Eyebrow>
					<LandingHeader.Title>Your status page, on your domain</LandingHeader.Title>
					<LandingHeader.Description>
						Point status.yourcompany.com at the page and we issue the certificate.
					</LandingHeader.Description>
				</LandingHeader>
			</HeadingScope>
			<HeadingScope>
				<LandingHeader mix={m(0)}>
					<LandingHeader.Eyebrow variant="soft">Alerting</LandingHeader.Eyebrow>
					<LandingHeader.Title>Page the right person, once</LandingHeader.Title>
					<LandingHeader.Description>
						Escalation policies follow the on-call rotation, so one failure pages one person.
					</LandingHeader.Description>
				</LandingHeader>
			</HeadingScope>
			<HeadingScope>
				<LandingHeader mix={m(0)}>
					<LandingHeader.Eyebrow variant="numbered" index="02">
						Incidents
					</LandingHeader.Eyebrow>
					<LandingHeader.Title>Every incident writes its own timeline</LandingHeader.Title>
					<LandingHeader.Description>
						Status changes, acknowledgements and fixes land on one record your postmortem starts
						from.
					</LandingHeader.Description>
				</LandingHeader>
			</HeadingScope>
		</div>
	),
	displayWithActions: () => (
		<HeadingScope level={1}>
			<LandingHeader size="display" layout="center" mix={m(0)}>
				<LandingHeader.Eyebrow variant="pill">New</LandingHeader.Eyebrow>
				<LandingHeader.Title>Multi-region checks on every plan</LandingHeader.Title>
				<LandingHeader.Description>
					Every monitor now checks from six regions, on the free plan too.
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
			</LandingHeader>
		</HeadingScope>
	),
	split: () => (
		<StoryPage>
			<LandingSection spacing="compact">
				<LandingHeader layout="split">
					<LandingHeader.Eyebrow>Observability</LandingHeader.Eyebrow>
					<LandingHeader.Title>Know what every function did, and why</LandingHeader.Title>
					<LandingHeader.Description>
						Traces, logs and metrics for every request, grouped by the deploy that served it.
					</LandingHeader.Description>
				</LandingHeader>
			</LandingSection>
		</StoryPage>
	),
	statement: () => (
		<StoryPage>
			<LandingSection spacing="compact">
				<LandingHeader>
					<LandingHeader.Title tone="statement">
						<strong>Status pages that load first.</strong> Even when your app is down.
						<LandingHeader.Subtitle>Every page in under a second.</LandingHeader.Subtitle>
					</LandingHeader.Title>
				</LandingHeader>
			</LandingSection>
		</StoryPage>
	),
	withTrailingLink: () => (
		<StoryPage>
			<LandingSection spacing="compact">
				<LandingHeader>
					<LandingHeader.Title>Flagship training</LandingHeader.Title>
					<LandingHeader.Action>
						<LinkButton href="#courses" variant="ghost" color="neutral">
							See all
							<ArrowRightIcon data-slot="icon" aria-hidden="true" />
						</LinkButton>
					</LandingHeader.Action>
				</LandingHeader>
			</LandingSection>
		</StoryPage>
	),
} satisfies Stories;
