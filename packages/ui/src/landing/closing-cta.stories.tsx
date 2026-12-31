/**
 * The last band of a landing: the inverse one from edge to edge, and a brand panel set in from
 * them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { Button } from "../components/button.js";
import { HeadingScope } from "../components/heading-scope.js";
import { LinkButton } from "../components/link-button.js";
import { landingCtaChrome } from "../styles/landing.js";
import { StoryPage } from "../test/story-page.js";

import { ClosingCta } from "./closing-cta.js";
import { LandingHeader } from "./landing-header.js";

export default {
	inverse: () => (
		<StoryPage>
			<HeadingScope>
				<ClosingCta>
					<LandingHeader layout="center">
						<LandingHeader.Title>Start watching your endpoints today</LandingHeader.Title>
						<LandingHeader.Description>
							Five monitors and a status page, <strong>free for as long as you need them</strong>.
						</LandingHeader.Description>
						<LandingHeader.Actions>
							<Button color="brand" mix={landingCtaChrome()}>
								Create an account
							</Button>
							<LinkButton href="/sales" variant="surface" mix={landingCtaChrome()}>
								Talk to us
							</LinkButton>
						</LandingHeader.Actions>
					</LandingHeader>
				</ClosingCta>
			</HeadingScope>
		</StoryPage>
	),
	brandPanel: () => (
		<StoryPage>
			<HeadingScope>
				<ClosingCta tone="brand" inset>
					<LandingHeader layout="center">
						<LandingHeader.Eyebrow>Ready when you are</LandingHeader.Eyebrow>
						<LandingHeader.Title>Your next outage is already scheduled</LandingHeader.Title>
						<LandingHeader.Description>
							Find out from a probe, not a customer. Setup takes <strong>under five minutes</strong>
							.
						</LandingHeader.Description>
						<LandingHeader.Actions>
							<Button color="neutral" mix={landingCtaChrome()}>
								Start monitoring
							</Button>
							<LinkButton href="/pricing" variant="surface" mix={landingCtaChrome()}>
								Compare plans
							</LinkButton>
						</LandingHeader.Actions>
					</LandingHeader>
				</ClosingCta>
			</HeadingScope>
		</StoryPage>
	),
} satisfies Stories;
