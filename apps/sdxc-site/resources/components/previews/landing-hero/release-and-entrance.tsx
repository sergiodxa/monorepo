/**
 * Live example for a centered `LandingHero` with a release pin under its actions and the
 * load entrance turned on, the way a framework announces its latest version.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Button, LinkButton } from "@sdxc/ui";
import { LandingHeader, LandingHero } from "@sdxc/ui/landing";
import { landingCtaChrome } from "@sdxc/ui/styles";

/** The source the page shows, matching the markup below. */
const CODE = `<LandingHero entrance>
	<LandingHero.Header>
		<LandingHeader.Title>Build the whole app in one framework</LandingHeader.Title>
		<LandingHeader.Description>
			Routing, data, sessions and jobs, with nothing to wire together.
		</LandingHeader.Description>
		<LandingHeader.Actions>
			<Button color="brand" mix={[landingCtaChrome()]}>Get started</Button>
			<LinkButton href="/docs" variant="surface" mix={[landingCtaChrome()]}>Read the docs</LinkButton>
		</LandingHeader.Actions>
		<LandingHeader.Release>
			<a href="/changelog/8-1">v8.1 — released Oct 28, 2026 →</a>
		</LandingHeader.Release>
	</LandingHero.Header>
</LandingHero>`;

/** What the preview registry reads: the title, the source to show, and the hero to draw. */
export default {
	title: "With a release pin and the entrance",
	code: CODE,
	viewports: true,
	render: () => (
		<LandingHero entrance>
			<LandingHero.Header>
				<LandingHeader.Title>Build the whole app in one framework</LandingHeader.Title>
				<LandingHeader.Description>
					Routing, data, sessions and jobs, with nothing to wire together.
				</LandingHeader.Description>
				<LandingHeader.Actions>
					<Button color="brand" mix={[landingCtaChrome()]}>
						Get started
					</Button>
					<LinkButton href="#docs" variant="surface" mix={[landingCtaChrome()]}>
						Read the docs
					</LinkButton>
				</LandingHeader.Actions>
				<LandingHeader.Release>
					<a href="#changelog">v8.1 — released Oct 28, 2026 →</a>
				</LandingHeader.Release>
			</LandingHero.Header>
		</LandingHero>
	),
};
